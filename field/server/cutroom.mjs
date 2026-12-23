import {sceneDiff} from './scene-diff.mjs';
import {worldOrigin} from './world.mjs';
import recording from '../fixtures/cutroom-replay.json' with {type:'json'};

// Only an authenticated runner submits snapshots. Public readers receive an explicit
// projection. Original scenes contain private filenames, ids and layer captions.
export const broadcastPath='/api/wall/commission';
export const maxBroadcastBody=30_000_000;
const pngPrefix='data:image/png;base64,';
const limitImage=5_000_000;
const chunkSize=96*1024; // Base64 characters, divisible by four.
const phases=['opening','revision','vote','reveal'];
const keyPattern=/^[A-Za-z0-9_-]{1,128}$/;
const sqlSheet='CREATE TABLE IF NOT EXISTS cutroom_sheet (id TEXT PRIMARY KEY, started INTEGER NOT NULL, opening TEXT NOT NULL, revision TEXT, vote TEXT, reveal TEXT)';
const sqlMedia='CREATE TABLE IF NOT EXISTS cutroom_media (sha TEXT, part INTEGER, data TEXT NOT NULL, PRIMARY KEY(sha,part))';
const json=(value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store'}});
const problem=(status,message)=>Object.assign(new Error(message),{status});
function requireValue(condition,message='Invalid commission snapshot.',status=400) {
  if(!condition) throw problem(status,message);
}
const time=value=>Number.isSafeInteger(value)&&value>0;
const short=(value,max)=>typeof value==='string' && value.trim().length>0 && value.length<=max;
const encode=value=>new TextEncoder().encode(value);
async function sha(bytes) {
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
function decode64(value) {
  return Uint8Array.from(atob(value),c=>c.charCodeAt(0));
}
async function readMessage(request) {
  requireValue(request.body && Number(request.headers.get('content-length'))<=maxBroadcastBody,'Snapshot is too large.',413);
  const reader=request.body.getReader(), decoder=new TextDecoder(),parts=[];
  let total=0;
  while(true){
    const {done,value}=await reader.read();
    if(done)break;
    total+=value.byteLength;
    if(total>maxBroadcastBody){await reader.cancel();throw problem(413,'Snapshot is too large.');}
    parts.push(decoder.decode(value,{stream:true}));
  }
  try{return JSON.parse(parts.join('')+decoder.decode());}catch{throw problem(400,'Invalid JSON snapshot.');}
}
async function savePicture(db,input) {
  requireValue(typeof input==='string'&&input.startsWith(pngPrefix),'An original PNG is required.');
  const data=input.slice(pngPrefix.length);
  requireValue(data.length>12&&data.length<=Math.ceil(limitImage/3)*4 && /^[A-Za-z0-9+/]+={0,2}$/.test(data) && data.length%4===0,'Invalid PNG encoding.');
  const bytes=decode64(data);
  requireValue(bytes.length<=limitImage&&[137,80,78,71,13,10,26,10].every((b,i)=>bytes[i]===b),'Invalid PNG.');
  const digest=await sha(bytes);
  for(let start=0;start<data.length;start+=chunkSize){
    await db.run('INSERT OR IGNORE INTO cutroom_media(sha,part,data) VALUES(?,?,?)',digest,start/chunkSize,data.slice(start,start+chunkSize));
  }
  return {sha256:digest,size:bytes.length};
}
const orderedPapers=papers=>[...papers].sort((a,b)=>a.paper.localeCompare(b.paper));
function checkPapers(papers,count) {
  requireValue(Array.isArray(papers)&&papers.length>=2&&papers.length<=4&&papers.length===count,'Incomplete set of papers.');
  requireValue(orderedPapers(papers).every((p,i)=>p?.paper==='ABCD'[i]),'Paper labels must be unique.');
}
function checkScene(scene) {
  requireValue(scene && Number.isFinite(scene.width) && scene.width>0 && Number.isFinite(scene.height) && scene.height>0 &&
    Array.isArray(scene.nodes) && scene.nodes.length<=128 && Array.isArray(scene.strokes) &&
    scene.nodes.length+scene.strokes.length<=256 && JSON.stringify(scene).length<180000,'Invalid canvas scene.');
}
function decision(value) {
  requireValue(value && ['A','B'].includes(value.layout) && short(value.action,100) &&
    Array.isArray(value.scores)&&value.scores.length===2&&value.scores.every(Number.isFinite),'Invalid revision decision.');
  return {layout:value.layout,action:value.action,scores:value.scores};
}
async function handleWrite(request,db,wall,key) {
  requireValue(key&&request.method==='POST'&&request.headers.get('authorization')==='Bearer '+key,'Runner authorization required.',403);
  const data=await readMessage(request);
  requireValue(typeof data?.battle==='string' && typeof data.round==='string' && keyPattern.test(data.battle) && keyPattern.test(data.round) && phases.includes(data.phase));
  const commission=await wall.commission(data.battle,data.round);
  requireValue(commission,'Register the commission before publishing.',409);
  const id=await sha(encode(JSON.stringify([data.battle,data.round])));
  await db.run(sqlSheet);await db.run(sqlMedia);
  const read=()=>db.first('SELECT * FROM cutroom_sheet WHERE id=?',id);
  let row=await read();
  const stage=data.phase;
  const opening=row&&JSON.parse(row.opening);
  if(stage!=='opening')requireValue(opening,'Opening snapshots are missing.',409);
  let value;
  if(stage==='opening'){
    requireValue(time(data.startsAt)&&time(data.halfwayAt)&&time(data.endsAt)&&data.startsAt<=data.halfwayAt&&data.halfwayAt<=data.endsAt&&short(data.brief,500));
    checkPapers(data.papers,commission.seats.length);
    requireValue(new Set(data.papers.map(p=>p.creator)).size===data.papers.length &&
      data.papers.every(p=>commission.seats.some(s=>s.creator===p.creator)),'Papers do not match the registered seats.');
    const papers=[];
    for(const p of orderedPapers(data.papers)){
      checkScene(p.scene);
      papers.push({paper:p.paper,creator:p.creator,scene:p.scene,image:await savePicture(db,p.image)});
    }
    value={startsAt:data.startsAt,halfwayAt:data.halfwayAt,endsAt:data.endsAt,brief:data.brief,papers};
    if(time(data.nextAt)&&data.nextAt>data.startsAt)value.nextAt=data.nextAt;
  }else if(stage==='revision'){
    requireValue(short(data.rule,300),'Missing halfway rule.');
    checkPapers(data.papers,opening.papers.length);
    const papers=[];
    for(const [i,p] of orderedPapers(data.papers).entries()){
      checkScene(p.scene);
      papers.push({paper:p.paper,image:await savePicture(db,p.image),diff:sceneDiff(opening.papers[i].scene,p.scene)});
    }
    value={rule:data.rule,papers};
  }else if(stage==='vote'){
    requireValue(row.revision,'Halfway snapshots are missing.',409);
    requireValue(time(data.voteEndsAt),'Missing game voting deadline.');
    value={voteEndsAt:data.voteEndsAt};
  }else{
    requireValue(row.revision,'Halfway snapshots are missing.',409);
    requireValue(Number.isSafeInteger(data.wallId)&&data.wallId>0&&short(data.commitment,100),'Missing wall record.');
    const work=await wall.work(data.wallId);
    requireValue(work&&work.battleId===data.battle&&work.roundId===data.round&&work.commitment===data.commitment,'Wall receipt does not match.',409);
    checkPapers(data.papers,opening.papers.length);
    requireValue(new Set(data.papers.map(p=>p.entryId)).size===data.papers.length,'Duplicate wall entry.');
    const revised=JSON.parse(row.revision);
    const wallPath='/field#chamber-wall/'+work.id;
    const papers=orderedPapers(data.papers).map((p,i)=>{
      const entry=work.entries.find(e=>e.id===p.entryId),seat=commission.seats.find(s=>s.creator===opening.papers[i].creator);
      requireValue(entry&&entry.imageSha256===revised.papers[i].image.sha256&&seat.resident===entry.resident,'Final paper does not match its verified wall entry.',409);
      return {paper:p.paper,credit:entry.artist,selected:entry.selected,decision:decision(p.decision),wallPath};
    });
    value={wallPath,commitment:work.commitment,papers};
  }
  const stored=JSON.stringify(value);
  if(stage==='opening') await db.run('INSERT OR IGNORE INTO cutroom_sheet(id,started,opening) VALUES(?,?,?)',id,data.startsAt,stored);
  else await db.run('UPDATE cutroom_sheet SET '+stage+'=? WHERE id=? AND '+stage+' IS NULL',stored,id);
  row=await read();
  requireValue(row[stage]===stored,'This commission already has a different snapshot.',409);
  return json({accepted:true,phase:stage});
}

function projection(row,now) {
  const opening=JSON.parse(row.opening),revision=row.revision&&JSON.parse(row.revision);
  const reveal=row.reveal&&JSON.parse(row.reveal),vote=row.vote&&JSON.parse(row.vote);
  const phase=reveal?'reveal':vote?'vote':revision?'revision':'opening';
  const observedThrough=vote?.voteEndsAt??opening.endsAt;
  const mode=reveal?'replay':now<=observedThrough?'live':'interrupted';
  const media=(paper,stage,image)=>({url:'/api/cutroom/art/'+row.id+'/'+paper+'/'+stage,sha256:image.sha256});
  const papers=opening.papers.map((p,i)=>({
    paper:p.paper,opening:media(p.paper,'opening',p.image),
    ...(revision&&{revision:media(p.paper,'revision',revision.papers[i].image),diff:revision.papers[i].diff}),
    ...(reveal&&reveal.papers[i])
  }));
  return {id:row.id,mode,phase,brief:opening.brief,startsAt:opening.startsAt,halfwayAt:opening.halfwayAt,
    endsAt:opening.endsAt,voteEndsAt:vote?.voteEndsAt??null,observedAt:now,papers,
    ...(opening.nextAt>now&&{nextAt:opening.nextAt}),...(revision&&{rule:revision.rule}),
    ...(reveal&&{wallPath:reveal.wallPath,commitment:reveal.commitment})};
}
async function maybeRow(db,sql,...args) {
  try{return await db.first(sql,...args);}catch(e){if(/no such table: (?:main\.)?cutroom_sheet/i.test(e.message))return null;throw e;}
}
async function getLatest(db,now) {
  // An unfinished newer room can go offline. Prefer a playing room, then a
  // finished round, then the pilot recording over a stranded clock.
  const live=await maybeRow(db,`SELECT * FROM cutroom_sheet WHERE reveal IS NULL AND
    COALESCE(json_extract(vote,'$.voteEndsAt'),json_extract(opening,'$.endsAt'))>=? ORDER BY started DESC,id LIMIT 1`,now);
  const settled=live??await maybeRow(db,'SELECT * FROM cutroom_sheet WHERE reveal IS NOT NULL ORDER BY started DESC,id LIMIT 1');
  if(settled)return projection(settled,now);
  if(recording.sheet)return {...recording.sheet,observedAt:now};
  const last=await maybeRow(db,'SELECT * FROM cutroom_sheet ORDER BY started DESC,id LIMIT 1');
  return last?projection(last,now):null;
}
async function readArt(request,db,id,paper,stage) {
  const row=await maybeRow(db,'SELECT '+stage+' AS record FROM cutroom_sheet WHERE id=?',id);
  const image=row?.record&&JSON.parse(row.record).papers.find(p=>p.paper===paper)?.image;
  requireValue(image,'Unknown paper.',404);
  const tag='"'+image.sha256+'"';
  const headers={'content-type':'image/png','content-length':String(image.size),'etag':tag,
    'cache-control':'public,max-age=31536000,immutable','x-content-type-options':'nosniff'};
  if(request.headers.get('if-none-match')===tag)return new Response(null,{status:304,headers});
  let part=0,remaining=image.size;
  const body=request.method==='HEAD'?null:new ReadableStream({async pull(controller){
    const row=await db.first('SELECT data FROM cutroom_media WHERE sha=? AND part=?',image.sha256,part++);
    if(!row)throw Error('Incomplete stored picture.');
    const bytes=decode64(row.data);
    if(!bytes.length||bytes.length>remaining)throw Error('Invalid stored picture.');
    controller.enqueue(bytes);remaining-=bytes.length;
    if(!remaining)controller.close();
  }});
  return new Response(body,{headers});
}
export function isBroadcastRequest(url) {
  return url.pathname.startsWith('/api/cutroom/')||
    (url.pathname===broadcastPath&&url.searchParams.get('broadcast')==='1')||
    (recording.work&&url.pathname==='/api/wall/'+recording.work.id);
}
export async function broadcastRequest(request,db,wall,key,now=Date.now()) {
  const url=new URL(request.url);
  try {
    if(url.pathname===broadcastPath)return await handleWrite(request,db,wall,key);
    if(!['GET','HEAD'].includes(request.method))return json({error:'Read-only endpoint.'},405);
    let result;
    if(url.pathname==='/api/cutroom/latest')result=json({sheet:await getLatest(db,now)});
    else if(recording.work&&url.pathname==='/api/wall/'+recording.work.id) result=json({work:recording.work});
    else{
      const match=/^\/api\/cutroom\/art\/([a-f0-9]{64})\/([A-D])\/(opening|revision)$/.exec(url.pathname);
      if(!match)return json({error:'Unknown broadcast route.'},404);
      result=await readArt(request,db,...match.slice(1));
    }
    if(worldOrigin&&request.headers.get('origin')===worldOrigin)result.headers.set('access-control-allow-origin',worldOrigin);
    result.headers.append('vary','Origin');
    return request.method==='HEAD'?new Response(null,{status:result.status,headers:result.headers}):result;
  }catch(e){
    if(!e.status)console.error('Cut Room broadcast:',e.message);
    return json({error:e.status?e.message:'The broadcast is temporarily unavailable.'},e.status??503);
  }
}
