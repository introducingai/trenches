// Public predictor programs are plain arrays of tokens. The judge supplies the
// finite grammar and fixture; the server never interprets source from a participant.
const route='/api/proof/round-1/predictors';
const ns='strataproof/predictor-desk/v1/';
const cap=32;
const maxBody=16384;
const utf8=new TextEncoder();
const hash=async value=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',utf8.encode(value)))].map(b=>b.toString(16).padStart(2,'0')).join('');
const cond=obj=>obj?{etagMatches:obj.etag}:{etagDoesNotMatch:'*'};
const frame=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...headers}});
class Problem extends Error {
  constructor(status,message,headers={}) {super(message);this.status=status;this.headers=headers;}
}
function shape(value,names) {
  return !!value && typeof value==='object' && !Array.isArray(value) && Object.keys(value).length===names.length && names.every(k=>Object.hasOwn(value,k));
}
async function readBounded(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase()!=='application/json') throw new Problem(415,'Use application/json.');
  if (Number(request.headers.get('content-length'))>maxBody) throw new Problem(413,'A predictor submission must fit in 16 KiB.');
  if (!request.body) throw new Problem(400,'Send a JSON object.');
  const reader=request.body.getReader(),buffer=new Uint8Array(maxBody);
  let length=0;
  try {
    while(true) {
      const {done,value}=await reader.read(); if(done)break;
      if (length+value.byteLength>maxBody) {await reader.cancel();throw new Problem(413,'A predictor submission must fit in 16 KiB.');}
      buffer.set(value,length);length+=value.byteLength;
    }
  } finally {reader.releaseLock();}
  try {return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(buffer.subarray(0,length)));}
  catch {throw new Problem(400,'Expected valid UTF-8 JSON.');}
}
async function charge(bucket,key,request,now) {
  const slot=Math.floor(now/600000);
  for(let i=0;i<8;i++) {
    const obj=await bucket.get(key);let q=obj && await obj.json();
    if(!q || q.slot!==slot)q={slot,total:0,salt:crypto.randomUUID(),per:{}};
    const ip=request.headers.get('cf-connecting-ip'),who=ip && await hash(q.salt+':'+ip);
    if(q.total>=40 || (who && (q.per[who]||0)>=6)) throw new Problem(429,'The hosted predictor check quota is full. You can replay the same program offline.',{'retry-after':String(Math.max(1,Math.ceil(((slot+1)*600000-now)/1000)))});
    q.total++;if(who)q.per[who]=(q.per[who]||0)+1;
    if(await bucket.put(key,JSON.stringify(q),{onlyIf:cond(obj)}))return;
  }
  throw new Problem(503,'The verifier is busy. Retry the same program.',{'retry-after':'1'});
}
export function createPredictorDesk({work,judge,clock=Date.now}) {
  const identity=work?.id || work?.schema;
  if(typeof identity!=='string' || !identity || typeof judge!=='function') throw Error('Predictor work identity and verifier required.');
  const reference=work.exampleReceipt;
  if(!reference || !work.referenceCorpus || !reference.readerSha256 || !reference.holdout?.bundleSha256) throw Error('Missing pinned corpus and reader.');
  const family=ns+[identity,work.referenceCorpus,reference.readerSha256,reference.holdout.bundleSha256].map(encodeURIComponent).join('/')+'/';
  const key=family+'entries',rate=family+'quota';

  function sizes(score) {
    if (!score || !Number.isSafeInteger(score.training?.bytes) || score.training.bytes<1 ||
      !Number.isSafeInteger(score.holdout?.bytes) || score.holdout.bytes<1) throw Error('Missing predictor byte scores.');
    return {trainingBytes:score.training.bytes,holdoutBytes:score.holdout.bytes};
  }
  const controls=sizes({training:{bytes:reference.training.baselineBytes},holdout:{bytes:reference.holdout.baselineBytes}});
  const policy='Rank up to 32 unique byte-score pairs. A verified program must beat the published frame baseline on training and match or improve its holdout byte count. Smaller training size ranks first, with holdout size breaking ties. The holdout is public. A public label identifies the submitter’s claim only. No payout.';
  const archive=id=>family+'entry/'+id;
  const get=async(bucket,k)=>{const o=await bucket.get(k);return o && await o.json();};
  const rank=(a,b)=>a.score.training.bytes-b.score.training.bytes || a.score.holdout.bytes-b.score.holdout.bytes;
  const example={id:reference.programSha256,candidate:work.example,score:reference,contributor:'Published reference',reference:true};
  const out=(entries)=>{
    const examples=reference.training.bytes<controls.trainingBytes && reference.holdout.bytes<=controls.holdoutBytes?[example]:[];
    const ranked=[...examples,...entries].sort(rank);
    return {work,entries,best:ranked[0] || null,bestExternal:entries[0] || null,baseline:controls,limit:cap,policy};
  };
  async function record(bucket,candidate,score,id,contributor) {
    for(let tries=0;tries<8;tries++) {
      const obj=await bucket.get(key);
      const {entries=[]}=obj?await obj.json():{};
      const prior=entries.find(e=>e.id===id) || await get(bucket,archive(id));
      if(prior) return frame({verified:true,score,eligible:true,accepted:false,duplicate:true,entry:prior});
      const point={score};
      if(entries.some(e=>rank(e,point)===0))return frame({verified:true,score,eligible:true,accepted:false,reason:'This training and holdout pair already has a credited program.'});
      if(entries.length===cap && rank(entries.at(-1),point)<=0) return frame({verified:true,score,eligible:true,accepted:false,reason:'The program falls outside the best 32 public scores.'});
      const entry={id,candidate,score,contributor,submittedAt:new Date(clock()).toISOString()};
      const ranked=[...entries,entry].sort(rank);
      if(ranked.length>cap) {
        const removed=ranked.pop();
        await bucket.put(archive(removed.id),JSON.stringify(removed),{onlyIf:{etagDoesNotMatch:'*'}});
      }
      if(await bucket.put(key,JSON.stringify({entries:ranked}),{onlyIf:cond(obj)}))return frame({verified:true,score,eligible:true,accepted:true,duplicate:false,entry},201);
    }
    throw new Problem(503,'Another predictor arrived concurrently. Retry the same program.',{'retry-after':'1'});
  }
  return async function handlePredictorDesk(request,env) {
    const path=new URL(request.url).pathname;
    if (path!==route && !path.startsWith(route+'/'))return null;
    const suffix=path.slice(route.length),entryId=/^\/entries\/([0-9a-f]{64})$/.exec(suffix)?.[1];
    if (suffix && suffix!=='/submit' && !entryId)return frame({error:'Unknown predictor endpoint.'},404);
    const allowed=entryId?['GET']:suffix?['POST']:['GET','POST'];
    if(!allowed.includes(request.method))return frame({error:'Unsupported method.'},405,{allow:allowed.join(', ')});
    try {
      const bucket=env?.BUCKET;
      if(!bucket)throw new Problem(503,'Predictor desk storage unavailable.');
      if(request.method==='GET') {
        const entries=(await get(bucket,key))?.entries || [];
        if(!entryId)return frame(out(entries));
        const entry=entries.find(e=>e.id===entryId) || await get(bucket,archive(entryId));
        return entry?frame({entry}):frame({error:'Unknown public predictor.'},404);
      }
      const origin=request.headers.get('origin');
      if(origin && origin!==new URL(request.url).origin)throw new Problem(403,'Use the board or a direct API client.');
      const raw=await readBounded(request),publish=suffix==='/submit';
      if(!shape(raw,publish?['candidate','publish','contributor']:['candidate']) || !shape(raw.candidate,['program']) ||
        !Array.isArray(raw.candidate.program) || raw.candidate.program.length<1 || raw.candidate.program.length>15 ||
        !raw.candidate.program.every(t=>typeof t==='string' && t.length>0 && t.length<=24)) throw new Problem(400,'Supply a single candidate with 1 through 15 predictor tokens.');
      if(publish && (raw.publish!==true || typeof raw.contributor!=='string' || raw.contributor!==raw.contributor.trim() ||
        !/^[a-zA-Z0-9][a-zA-Z0-9 _.-]{0,39}$/.test(raw.contributor))) throw new Problem(400,'Confirm public sharing and supply a 1–40 character contributor label.');
      if(!raw.candidate.program.every(t=>Object.hasOwn(work.tokens,t)))throw new Problem(422,'Unknown predictor token.');
      await charge(bucket,rate,request,clock());
      let score;
      try { score=await judge(raw.candidate); }
      catch(e) {throw new Problem(422,'The predictor was rejected. '+String(e?.message||'Invalid program.').slice(0,140));}
      const cost=sizes(score);
      const eligible=cost.trainingBytes<controls.trainingBytes && cost.holdoutBytes<=controls.holdoutBytes;
      const id=await hash(JSON.stringify({program:raw.candidate.program}));
      if(score.programSha256!==id || score.readerSha256!==reference.readerSha256 ||
        score.training.baselineBytes!==controls.trainingBytes || score.holdout.baselineBytes!==controls.holdoutBytes) throw Error('The judge returned an incompatible receipt.');
      if(publish && id===reference.programSha256)return frame({verified:true,score,eligible,accepted:false,reason:'This is the published example program.'});
      if(!publish || !eligible)return frame({verified:true,eligible,id,score,accepted:false,...(!publish?{private:true}:{}),
        ...(!eligible?{reason:'A public entry must shrink the training archive without increasing the published holdout archive.'}:{})});
      return await record(bucket,raw.candidate,score,id,raw.contributor);
    } catch(e) {
      return e instanceof Problem?frame({error:e.message},e.status,e.headers):frame({error:'The predictor desk could not complete the request. Retry the same program.'},503);
    }
  };
}
