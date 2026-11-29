import recording from '../fixtures/cutroom-replay.json' with {type:'json'};
// The original game freezes this ordered object before adding its derived result fields.
// See Meme Surgery v41, lib/game/ranking.ts, resultPayload and shared-game.ts, lockRoundResult.
const committedFields = ['schemaVersion','outcome','battleId','sessionId','roundId','roundNumber','roomCode','kitId','prompt','finishedAt','ranking','disqualified','votes','lockedAt'];
const wallId = /^[A-Za-z0-9_-]{1,128}$/;
const sourceOrigin = 'https://meme-surgery-workflow.z3c4.chatgpt.site';
const maxImage = 5_000_000; // Original per-entry limit.
const pieceSize = 192 * 1024; // Fits under D1's row limit, including representation overhead.
const columns = 'id, record';
const accepted = value => typeof value === 'string' && wallId.test(value);

function fault(status, message) {
  return Object.assign(new Error(message), { wallStatus:status });
}
async function digest(bytes) {
  const sum = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(sum),v=>v.toString(16).padStart(2,'0')).join('');
}
function jsonReply(data, status=200) {
  return Response.json(data,{status,headers:{'cache-control':'no-store'}});
}
function asWork(row) {
  if (!row) return null;
  const work = JSON.parse(row.record);
  work.id = row.id;
  for (const entry of work.entries) {
    if(entry.recipeSha256)entry.recipeUrl='/api/wall/'+row.id+'/recipe/'+encodeURIComponent(entry.id);
    if (entry.selected && entry.recipeSha256 && entry.imageSha256) {
      entry.evidence = 'witnessed';
      entry.exhibitionOnly = true;
    }
    entry.imageUrl = entry.imageSha256 ? '/api/wall/'+row.id+'/art/'+encodeURIComponent(entry.id) : null;
  }
  work.imageUrls = work.entries.filter(entry=>entry.selected).map(entry=>entry.imageUrl);
  work.imageUrl = work.imageUrls[0];
  return work;
}
// History is contiguous by round number; closed intervals are not contiguous when
// the roster sleeps. Use the actual time interval, including at its left boundary.
const findFieldRound = `WITH RECURSIVE
  at(t) AS (VALUES (?)),
  current_round AS (
    SELECT json_extract(state,'$.round') AS n FROM field_checkpoint, at
    WHERE id=1 AND json_extract(state,'$.startedAt')<=t AND t<json_extract(state,'$.closesAt')
  ),
  search(lo,hi,found,step) AS (
    SELECT 1, COALESCE((SELECT MAX(round) FROM field_round),0), NULL, 0
    WHERE NOT EXISTS (SELECT 1 FROM current_round)
    UNION ALL
    SELECT CASE WHEN json_extract(f.record,'$.closesAt')<=t THEN f.round+1 ELSE s.lo END,
           CASE WHEN json_extract(f.record,'$.startedAt')>t THEN f.round-1 ELSE s.hi END,
           CASE WHEN json_extract(f.record,'$.startedAt')<=t AND t<json_extract(f.record,'$.closesAt')
                THEN f.round END, step+1
    FROM search s CROSS JOIN field_round f ON f.round=s.lo+(s.hi-s.lo)/2 CROSS JOIN at
    WHERE s.lo<=s.hi AND s.found IS NULL AND step<54
  )
  SELECT n AS round FROM current_round UNION ALL SELECT found FROM search WHERE found IS NOT NULL LIMIT 1`;

function wallStore(driver) {
  async function resolveHanging(row) {
    const work=asWork(row);
    if (!work || work.fieldRoundAtMount!=null) return work;
    const ms=Date.parse(work.publishedAt);
    if (!Number.isFinite(ms)) return work;
    const match=await driver.first(findFieldRound,[ms]);
    if (match) {
      // The receipt and every archived image stay byte-for-byte identical. Other
      // readers racing this backfill will derive the same immutable interval.
      await driver.run(`UPDATE chamber_wall_work SET record=json_set(record,'$.fieldRoundAtMount',?)
        WHERE id=? AND json_extract(record,'$.fieldRoundAtMount') IS NULL`,[match.round,work.id]);
      work.fieldRoundAtMount=match.round;
    }
    return work;
  }
  return {
    async commission(battle,round,record) {
      // Older installations create this small registry on first commissioned play.
      if(record) await driver.run('CREATE TABLE IF NOT EXISTS field_commission (battle TEXT NOT NULL, round TEXT NOT NULL, record TEXT NOT NULL, PRIMARY KEY(battle,round))',[]);
      if(record) await driver.run('INSERT INTO field_commission VALUES(?,?,?) ON CONFLICT DO NOTHING',[battle,round,JSON.stringify(record)]);
      try {
        const row=await driver.first('SELECT record FROM field_commission WHERE battle=? AND round=?',[battle,round]);
        return row ? JSON.parse(row.record) : null;
      } catch(error) {
        if(!record && /no such table: (?:main\.)?field_commission/i.test(error.message))return null;
        throw error;
      }
    },
    async work(id) {
      return resolveHanging(await driver.first('SELECT '+columns+' FROM chamber_wall_work WHERE id=?',[id]));
    },
    async existing(room, round) {
      return resolveHanging(await driver.first('SELECT '+columns+' FROM chamber_wall_work WHERE round_id=? AND (battle_id=? OR room_code=?)',[round,room,room.toUpperCase()]));
    },
    async list(before,limit,edition=null) {
      const filter=edition===null?'':" AND EXISTS (SELECT 1 FROM json_each(record,'$.entries') e WHERE json_extract(e.value,'$.editionId')=?)";
      const rows=await driver.all('SELECT '+columns+' FROM chamber_wall_work WHERE id<?'+filter+' ORDER BY id DESC LIMIT ?',edition===null?[before,limit]:[before,edition,limit]);
      const works=[];
      for (const row of rows) works.push(await resolveHanging(row));
      return works;
    },
    async stageImage(hash,bytes,now) {
      // Content-addressed chunks let a retry resume without changing already-published art.
      // A work becomes visible only after every selected file has been stored.
      for (let start=0, part=0; start<bytes.byteLength; start+=pieceSize, part++) {
        const chunk = bytes.slice(start,start+pieceSize);
        await driver.run(
          'INSERT INTO chamber_wall_piece(digest,part,staged_at,bytes) VALUES(?,?,?,?) ON CONFLICT(digest,part) DO UPDATE SET staged_at=excluded.staged_at WHERE chamber_wall_piece.staged_at IS NOT NULL',
          [hash,part,now,chunk]);
      }
    },
    async mount(room,record) {
      const encoded=JSON.stringify(record);
      const inserted=await driver.mount([
        [`INSERT INTO chamber_wall_work(battle_id,room_code,round_id,record)
         VALUES(?,?,?,?)
         ON CONFLICT(battle_id,round_id) DO NOTHING`,[record.battleId,room,record.roundId,encoded]],
        [`UPDATE chamber_wall_piece SET staged_at=NULL WHERE digest IN (
          SELECT json_extract(e.value,'$.imageSha256') FROM chamber_wall_work w,json_each(w.record,'$.entries') e
          WHERE w.battle_id=? AND w.round_id=?
          UNION SELECT json_extract(e.value,'$.recipeSha256') FROM chamber_wall_work w,json_each(w.record,'$.entries') e
          WHERE w.battle_id=? AND w.round_id=?) AND staged_at IS NOT NULL`,[record.battleId,record.roundId,record.battleId,record.roundId]]
      ]);
      return {work:await this.existing(record.battleId,record.roundId), inserted};
    },
    async cleanup(now) {
      // NULL marks a published piece. Only abandoned one-day-old staging rows are candidates.
      await driver.run('DELETE FROM chamber_wall_piece WHERE rowid IN (SELECT rowid FROM chamber_wall_piece WHERE staged_at<? LIMIT 32)',[now-86400000]);
    },
    async imagePiece(hash,index) {
      const row=await driver.first('SELECT bytes FROM chamber_wall_piece WHERE digest=? AND part=?',[hash,index]);
      if (!row) throw new Error('Stored chamber image is incomplete.');
      return new Uint8Array(row.bytes);
    }
  };
}
export function localWallStore(db) {
  return wallStore({
    first:(sql,args)=>db.prepare(sql).get(...args),
    all:(sql,args)=>db.prepare(sql).all(...args),
    run:(sql,args)=>db.prepare(sql).run(...args).changes,
    mount(statements) {
      db.exec('BEGIN IMMEDIATE');
      try {
        const [first]=statements.map(([sql,args])=>db.prepare(sql).run(...args));
        db.exec('COMMIT');
        return first.changes===1;
      } catch (error) { db.exec('ROLLBACK'); throw error; }
    }
  });
}
export function d1WallStore(binding) {
  const db=binding.withSession?.('first-primary') ?? binding;
  function statement(sql,args) {
    // D1 accepts ArrayBuffer bindings. A typed view's offset must never leak other bytes.
    const bindings=args.map(value=>value instanceof Uint8Array ? value.buffer.slice(value.byteOffset,value.byteOffset+value.byteLength) : value);
    return db.prepare(sql).bind(...bindings);
  }
  return wallStore({
    first:(sql,args)=>statement(sql,args).first(),
    all:async (sql,args)=>(await statement(sql,args).all()).results,
    run:async (sql,args)=>(await statement(sql,args).run()).meta.changes,
    async mount(statements) {
      const [first]=await db.batch(statements.map(([sql,args])=>statement(sql,args)));
      return first.meta.changes===1;
    }
  });
}

async function verifyRound(bundle, room, requestedRound) {
  const battle=bundle?.battle, result=battle?.resultPayload;
  if (!battle) throw fault(404,'This Meme Surgery room could not be found.');
  if (room!==battle.id && room.toUpperCase()!==battle.roomCode) throw fault(409,'The original game returned a different room.');
  if (requestedRound && requestedRound!==(battle.roundId ?? battle.id)) throw fault(409,'The room has moved to a different round.');
  if (!['reveal','finished'].includes(battle.status) || !result?.lockedAt) throw fault(409,'The original room is still playing. Finish blind voting to hang its result.');
  if (result.resultType==='insufficient') throw fault(409,'This round closed without a scored result.');
  const incomplete=()=>fault(422,'The original game did not provide a verifiable frozen result.');
  if (!['winner','tie'].includes(result.resultType) || result.outcome!=='scored' ||
      result.commitmentAlgorithm!=='sha256' || !/^[a-f0-9]{64}$/.test(result.commitment) ||
      committedFields.some(key=>!Object.hasOwn(result,key)) ||
      !accepted(battle.id) || !accepted(result.roundId) || result.battleId!==battle.id ||
      result.roundId!==(battle.roundId ?? battle.id) || result.roomCode!==battle.roomCode ||
      !Number.isSafeInteger(result.roundNumber) || result.roundNumber<1 ||
      !Array.isArray(result.ranking) || result.ranking.length<2 || result.ranking.length>8 ||
      !Array.isArray(result.winnerSubmissionIds) || !Array.isArray(bundle.players)) throw incomplete();
  const base=Object.fromEntries(committedFields.map(key=>[key,result[key]]));
  if (await digest(new TextEncoder().encode(JSON.stringify(base)))!==result.commitment) throw incomplete();
  const ids=new Set(result.ranking.map(e=>e.submissionId));
  if (ids.size!==result.ranking.length || !result.ranking.every(e=>accepted(e.submissionId) && accepted(e.creatorId) && e.medals && Number.isFinite(e.points))) throw incomplete();
  const leading=result.ranking[0];
  const leaders=battle.isWager ? [leading] : result.ranking.filter(e=>e.points===leading.points && ['gold','silver','bronze'].every(m=>e.medals[m]===leading.medals[m]));
  if (leaders.length!==result.winnerSubmissionIds.length ||
      !leaders.every((e,i)=>e.submissionId===result.winnerSubmissionIds[i]) ||
      (leaders.length>1)!==(result.resultType==='tie')) throw incomplete();
  return result;
}
function checkedImagePath(entry,result) {
  if (typeof entry.imageUrl!=='string') throw fault(422,'The original round is missing its entry image.');
  let url;
  try { url=new URL(entry.imageUrl,sourceOrigin); } catch { throw fault(422,'The original image reference is invalid.'); }
  if (url.origin!==sourceOrigin || url.pathname!=='/api/game/submissions/'+entry.submissionId+'/image' ||
      url.searchParams.get('battleId')!==result.battleId || url.searchParams.get('roundId')!==result.roundId) {
    throw fault(422,'The original image does not belong to this round.');
  }
  return url.pathname+url.search;
}
function rasterType(b) {
  const tag=(i,s)=>Array.from(s).every((c,k)=>b[i+k]===c.charCodeAt(0));
  if (b.length>=33 && b[0]===137 && tag(1,'PNG\r\n\x1a\n') && tag(12,'IHDR')) return 'image/png';
  if (b.length>=4 && b[0]===255 && b[1]===216 && b[2]===255) return 'image/jpeg';
  if (b.length>=16 && tag(0,'RIFF') && tag(8,'WEBP')) return 'image/webp';
  return null;
}
async function archiveEntry(entry,result,players,source,store,now,commission) {
  const imageRef=checkedImagePath(entry,result);
  const response=await source.readGameImage(imageRef);
  if (!response?.ok || Number(response.headers.get('content-length'))>maxImage) throw fault(503,'An original entry image is unavailable. Try mounting this round again.');
  const bytes=new Uint8Array(await response.arrayBuffer());
  const type=rasterType(bytes);
  // v41 labels deadline-promoted R2 drafts PNG even when the saved draft was JPEG or WebP.
  // Check the bytes and serve their actual raster type.
  const declared=response.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (!type || !['image/png','image/jpeg','image/webp'].includes(declared) || bytes.byteLength>maxImage) {
    throw fault(422,'The original round returned an unsupported entry image.');
  }
  const hash=await digest(bytes);
  await store.stageImage(hash,bytes,now);
  const resident=players.find(p=>p.userId===entry.creatorId)?.resident ?? null;
  const scene=entry.scene;
  let recipe=null;
  if(scene && typeof scene==='object') {
    const raw=new TextEncoder().encode(JSON.stringify({schema:'trenches/classic-record/1',kitId:result.kitId,scene}));
    const recipeSha256=await digest(raw);
    await store.stageImage(recipeSha256,raw,now);
    recipe={recipeSha256,recipeBytes:raw.byteLength};
  }
  const seat=commission?.seats.find(s=>s.creator===entry.creatorId);
  return {
    ...(seat?.edition ? {editionId:seat.edition,fieldCommission:commission.fieldRound,attribution:'commission',inherited:commission.inherited,
      parent:seat.parent ?? null,layers:(scene?.nodes??[]).slice(0,24).map(n=>({
      kind:n.type,label:String(n.type==='asset'?n.name:n.text).slice(0,120),x:n.x,y:n.y,width:n.width,height:n.height,
      asset:n.type==='asset'?String(n.assetUrl).split('/').at(-1):undefined,size:n.fontSize,ink:n.fill,font:n.fontFamily
    })),brushCount:scene?.strokes?.length??0,paper:scene?.background} : {}),
    mediaMode:'recorded-raster',...recipe,
    id:entry.submissionId,
    resident:seat ? seat.resident : resident,
    artist:seat ? (seat.resident ? seat.resident.split('-')[0].replace(/^./,ch=>ch.toUpperCase())+' · field agent' : 'House printer') : players.find(p=>p.userId===entry.creatorId)?.displayName || 'Uncredited participant',
    selected:result.winnerSubmissionIds.includes(entry.submissionId),
    position:entry.position, points:entry.points,
    medals:entry.medals, imageSha256:hash, imageType:type, imageBytes:bytes.byteLength
  };
}
async function mountRequest(request,store,source,clock,refreshField) {
  const origin=request.headers.get('origin');
  if (request.headers.get('sec-fetch-site')==='cross-site' || (origin && origin!==new URL(request.url).origin)) throw fault(403,'Open the chamber wall to hang a result.');
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') throw fault(415,'A JSON room reference is required.');
  const raw=await request.text();
  if (raw.length>2048) throw fault(413,'The room reference is too long.');
  let input;
  try {input=JSON.parse(raw);} catch {throw fault(400,'Unreadable room reference.');}
  if (!input || typeof input!=='object' || Array.isArray(input) || Object.keys(input).some(k=>!['roomCode','roundId','character','fit'].includes(k))) throw fault(400,'Send a room reference and a character study.');
  const {roundId,character}=input, fit=input.fit ?? 'native';
  const roomCode=typeof input.roomCode==='string' ? input.roomCode.trim().toUpperCase() : '';
  if (!/^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/.test(roomCode) || (roundId!=null && !accepted(roundId)) ||
      !( ['vandal','captionist'].includes(character) || (['billposter','splicer'].includes(character) && fit === 'native')) || !['native','jersey','tailored'].includes(fit)) throw fault(400,'Choose a valid room, character and fit.');
  if (roundId) {
    const prior=await store.existing(roomCode,roundId);
    if (prior) return jsonReply({work:prior});
  }
  const bundle=await source.readGameRound(roomCode);
  const result=await verifyRound(bundle,roomCode,roundId);
  const existing=await store.existing(result.battleId,result.roundId);
  if (existing) return jsonReply({work:existing});
  const now=clock();
  await store.cleanup(now);
  const commission=await store.commission(result.battleId,result.roundId);
  const entries=[];
  // At most one image buffer is live at once, including an eight-seat room with full-size art.
  for (const entry of result.ranking) entries.push(await archiveEntry(entry,result,bundle.players,source,store,now,commission));
  const mountedAt=clock();
  const publishedAt=new Date(mountedAt).toISOString();
  // Pin the observation before advancing the field. If the clock crosses a
  // boundary while refreshing, the just-settled archive contains that interval.
  if (refreshField) {
    try { await refreshField(mountedAt); }
    catch (error) { console.warn('Chamber field clock:',error.message); }
  }
  const record={
    fieldRoundAtMount:null,character,fit,battleId:result.battleId,roundId:result.roundId,roundNumber:result.roundNumber,
    settledAt:result.lockedAt,publishedAt,commitment:result.commitment,
    resultType:result.resultType,prompt:result.prompt,kitId:result.kitId,entries,
    ...(typeof bundle.battle.mutationRule==="string" ? {mutationRule:bundle.battle.mutationRule.slice(0,180)} : {})
  };
  const saved=await store.mount(result.roomCode,record);
  return jsonReply({work:saved.work},saved.inserted ? 201 : 200);
}
function serveAsset(request,work,id,kind,store) {
  const entry=work.entries.find(e=>e.id===id);
  if (!entry) throw fault(404,'This entry is not on the wall.');
  const isRecipe=kind==='recipe';
  const hash=isRecipe?entry.recipeSha256:entry.imageSha256;
  const size=isRecipe?entry.recipeBytes:entry.imageBytes;
  if(!hash)throw fault(404,'No archived recipe for this entry.');
  const tag='"'+hash+'"';
  const headers={'content-type':isRecipe?'application/json':entry.imageType,'content-length':String(size),
    'cache-control':'private, max-age=31536000, immutable','etag':tag,'x-content-type-options':'nosniff'};
  if (request.headers.get('if-none-match')===tag) return new Response(null,{status:304,headers:{etag:tag,'cache-control':headers['cache-control']}});
  if (request.method==='HEAD') return new Response(null,{headers});
  let index=0,remaining=size;
  const body=new ReadableStream({async pull(controller) {
    const bytes=await store.imagePiece(hash,index++);
    if (!bytes.byteLength || bytes.byteLength>remaining) throw new Error('Invalid chamber image data.');
    controller.enqueue(bytes); remaining-=bytes.byteLength;
    if (remaining===0) controller.close();
  }});
  return new Response(body,{headers});
}
async function registerCommission(request,store,key) {
  if (!key || request.method!=='POST' || request.headers.get('authorization')!=='Bearer '+key)
    throw fault(403,'Only the residency runner can register a commission.');
  const raw=await request.text();
  if (raw.length>2048) throw fault(413,'Commission is too large.');
  let c;try{c=JSON.parse(raw);}catch{throw fault(400,'Invalid commission.');}
  const validParent=p=>p==null || ((p.work==null || (Number.isSafeInteger(p.work)&&p.work>0)) && accepted(p.entry) && /^[a-f0-9]{64}$/.test(p.receipt));
  const families=['vandal-native','splicer-native','billposter-native','captionist-jersey'];
  if (!accepted(c?.battle) || !accepted(c.round) || !Number.isSafeInteger(c.fieldRound) || c.fieldRound<1 ||
      !Array.isArray(c.seats) || c.seats.length>4 ||
      !c.seats.every(s=>s && accepted(s.creator) && (s.resident===null || families.includes(s.resident)) &&
        (s.edition==null || (Number.isInteger(s.edition) && s.edition>=1 && s.edition<=4000 && families[(s.edition-1)%4]===s.resident)) && validParent(s.parent)) ||
      new Set(c.seats.map(s=>s.creator)).size!==c.seats.length || new Set(c.seats.filter(s=>s.edition).map(s=>s.edition)).size!==c.seats.filter(s=>s.edition).length ||
      (c.inherited!=null && !['bowl','chair','radio','banner'].includes(c.inherited)))
    throw fault(400,'Invalid commission seats.');
  const record={fieldRound:c.fieldRound,inherited:c.inherited??null,seats:c.seats.map(s=>({
    creator:s.creator,edition:s.edition,resident:s.resident,parent:s.parent ? {work:s.parent.work??null,entry:s.parent.entry,receipt:s.parent.receipt}:null
  }))};
  const saved=await store.commission(c.battle,c.round,record);
  if (JSON.stringify(saved)!==JSON.stringify(record)) throw fault(409,'This room already has its commission.');
  return jsonReply({registered:true});
}
export async function wallRequest(request,store,source,clock=Date.now,refreshField,commissionKey) {
  try {
    const url=new URL(request.url);
    if (url.pathname==='/api/wall/commission') return await registerCommission(request,store,commissionKey);
    const route=url.pathname.match(/^\/api\/wall(?:\/([1-9]\d*)(?:\/(art|recipe)\/([a-zA-Z0-9_-]+))?)?$/);
    if (!route) throw fault(404,'Unknown chamber wall route.');
    if (request.method==='POST' && !route[1]) return await mountRequest(request,store,source,clock,refreshField);
    if (request.method!=='GET' && !(request.method==='HEAD' && route[2])) throw fault(405,'Unsupported wall method.');
    if (!route[1]) {
      const before=Number(url.searchParams.get('before')??Number.MAX_SAFE_INTEGER);
      if (!Number.isSafeInteger(before) || before<1) throw fault(400,'Invalid wall history cursor.');
      const edition=url.searchParams.has('edition')?Number(url.searchParams.get('edition')):null;
      if(edition!==null && (!Number.isInteger(edition)||edition<1||edition>4000))throw fault(400,'Invalid edition.');
      const limit=12, works=await store.list(before,limit+1,edition);
      const page=works.slice(0,limit);
      const pilot=recording.work;
      if(url.searchParams.get('include')==='pilot' && works.length<=limit && pilot && (edition===null || pilot.entries.some(e=>e.editionId===edition)) &&
         !(await store.existing(pilot.battleId,pilot.roundId))) page.push(pilot);
      return jsonReply({works:page,more:works.length>limit});
    }
    const id=Number(route[1]);
    const work=Number.isSafeInteger(id) && await store.work(id);
    if (!work) throw fault(404,'This work is not on the wall.');
    return route[2] ? serveAsset(request,work,route[3],route[2],store) : jsonReply({work});
  } catch (error) {
    if (!error.wallStatus) console.warn('Chamber wall:',error.message);
    return jsonReply({error:error.wallStatus ? error.message : 'The chamber records could not be reached. Try again shortly.'},error.wallStatus??503);
  }
}
