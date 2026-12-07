// The relay authenticates a bounded publication stream. The downloadable fleet
// replays scientific verdicts. Ed25519 here authenticates the publisher only.
const utf8 = new TextEncoder();
const hex64 = /^[a-f0-9]{64}$/;
const prefix = 'strataproof-relay/v1/';
const HEAD = prefix+'feed', KEY = prefix+'publisher';
const receiptKey = h => prefix+'receipt/'+h;
const slotKey = (n,id) => prefix+'slot/'+n+'/'+id;
const encode = x => JSON.stringify(x)+'\n';
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const hashes = round => round?.jobs?.map(j => j.receipt.sha256) || [];
const noMatch = () => ({onlyIf:new Headers({'If-None-Match':'*'})});
const hex = bytes => [...new Uint8Array(bytes)].map(b=>b.toString(16).padStart(2,'0')).join('');
const sha = async bytes => hex(await crypto.subtle.digest('SHA-256',bytes));
const flag = (v,message,status=422) => { if (!v) throw Object.assign(new Error(message),{http:status}); };
const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const fields = (v,names) => isObject(v) && Object.keys(v).length===names.length && names.every(k=>Object.hasOwn(v,k));
const integer = (n,min,max) => Number.isSafeInteger(n) && n>=min && n<=max;
const stamp = v => typeof v==='string' && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(v) && Number.isFinite(Date.parse(v));
const msg = (status,body) => new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const from64 = s => Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const noBody = new Set(['GET','HEAD']);
const maxRound = 64;
const contentKeys = new Set(('job round seed fixtureSha256 cases id accepted variants field offset inputSha256 pressFixtureSha256 releaseSignatures digest alteredDigestRejected cap branches states transitions statesByIssued stateSetSha256 receiptSha256 challengeSha256 cryptoFixtureSha256 modelStateSetSha256 historical chainId block signedOperations totalGas medianGas transactionHashes model allowances editionCap maxPrintsPerSignedBatch batchesByHolder minimumIssueAuthorizations commissionHash entries solver schedule positive negative publishedPressSignatures altered fixture scope historicalGas optimum unbatched impressions delegations calls optimalSolvers certificate').split(' '));
const candidateFields = {
  'mldsa-conformance':['fixtureSha256','cases','variants','pressFixtureSha256','releaseSignatures'],
  'edition-conservation':['cap','branches','states','transitions','statesByIssued','stateSetSha256'],
  'settlement-baseline':['receiptSha256','challengeSha256','cryptoFixtureSha256','modelStateSetSha256','historical','model'],
  'batch-scheduling':['commissionHash','entries']
};
function publicTree(v,depth=0) {
  flag(depth<=8,'Receipt nested too deeply');
  if (typeof v==='string') return flag(v.length<=1024 && !/[\u0000-\u001f]/.test(v),'Invalid public string');
  if (typeof v==='boolean' || Number.isSafeInteger(v)) return;
  if (Array.isArray(v)) {flag(v.length<=128,'Too many values'); for(const x of v) publicTree(x,depth+1); return;}
  flag(isObject(v),'Invalid public value');
  for(const [k,x] of Object.entries(v)) {flag(contentKeys.has(k),'Unknown public field');publicTree(x,depth+1);}
}
async function limitedBody(req,limit) {
  flag(!req.headers.has('Content-Length') || integer(Number(req.headers.get('Content-Length')),1,limit),'Body exceeds limit',413);
  flag(req.body,'Body required',400);
  const reader=req.body.getReader(),chunks=[]; let size=0;
  for (;;) {const {done,value}=await reader.read();if(done)break;size+=value.byteLength;
    if(size>limit){await reader.cancel();flag(false,'Body exceeds limit',413);}chunks.push(value);}
  const bytes=new Uint8Array(size);let offset=0;
  for(const c of chunks){bytes.set(c,offset);offset+=c.length;}
  return bytes;
}
function json(bytes) {try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));}catch{flag(false,'Invalid JSON',400);}}
async function getFeed(bucket,bootstrap) {
  const obj=await bucket.get(HEAD);
  const feed=obj?await obj.json():bootstrap;
  flag(feed?.schema==='strata.proof.fleet/1' && feed.campaign==='press-rights-pilot-v1' && hex64.test(feed.engine) &&
    Array.isArray(feed.jobs) && feed.jobs.length===4 && feed.jobs.every(j=>Object.hasOwn(candidateFields,j.id)) &&
    Array.isArray(feed.rounds) && feed.rounds.length===feed.completedRounds &&
    feed.rounds.every(r=>r.status==='sealed' && r.jobs.every(j=>j.receipt && hex64.test(j.receipt.sha256))),
    'Relay baseline unavailable',503);
  flag(feed.engine===bootstrap?.engine,'Stored campaign differs from deployed engine',503);
  return {feed,etag:obj?.etag};
}
export function signatureMessage(origin,kind,digest) {
  return utf8.encode(JSON.stringify(['strataproof.publish/1',origin,kind,digest]));
}
async function enroll(req,bucket,enrollmentHash) {
  const body=json(await limitedBody(req,640));
  flag(fields(body,['ticket','publicKey']) && typeof body.ticket==='string' && hex64.test(body.ticket) &&
    typeof body.publicKey==='string' && /^[A-Za-z0-9+/]{59}=$/.test(body.publicKey) && hex64.test(enrollmentHash),'Invalid enrollment',401);
  const bytes = Uint8Array.from(body.ticket.match(/../g), x=>parseInt(x,16));
  flag(await sha(bytes)===enrollmentHash,'Invalid enrollment',401);
  const der = from64(body.publicKey);
  try { await crypto.subtle.importKey('spki',der,'Ed25519',false,['verify']); } catch { flag(false,'Expected Ed25519 public key',400);}
  const created=await bucket.put(KEY,body.publicKey,noMatch());
  if(!created){ const old=await bucket.get(KEY);flag(old && await old.text()===body.publicKey,'Another publisher already enrolled',409);}
  return msg(200,{enrolled:true,publisher:await sha(der)});
}
async function authenticate(req,bucket,origin,kind) {
  const digest=req.headers.get('X-Strata-Digest'), sig=req.headers.get('X-Strata-Signature');
  flag(['round','receipt'].includes(kind) && typeof digest==='string' && hex64.test(digest) && typeof sig==='string' &&
    /^[A-Za-z0-9+/]{86}==$/.test(sig),'Invalid publisher headers',401);
  const key=await bucket.get(KEY);flag(key,'Publisher has not enrolled',401);
  const pub=await crypto.subtle.importKey('spki',from64(await key.text()),'Ed25519',false,['verify']);
  flag(await crypto.subtle.verify('Ed25519',pub,from64(sig),signatureMessage(origin,kind,digest)),'Invalid publisher signature',401);
  const bytes=await limitedBody(req,kind==='receipt'?64*1024:24*1024);
  flag(await sha(bytes)===digest,'Payload digest mismatch',400);
  return {digest,bytes,data:json(bytes)};
}
async function roundSeed(feed,num) {
  return sha(utf8.encode(encode(['strata.proof.seed/1',feed.campaign,feed.engine,num,hashes(feed.rounds.at(-1))])));
}
async function stageReceipt(bucket,feed,{digest,bytes,data:r}) {
  flag(fields(r,['schema','campaign','engine','round','previous','seed','job','proposer','reviewer','dependencies','candidate','verdict']),'Unknown receipt fields');
  const job=feed.jobs.find(j=>j.id===r.job);
  flag(r.schema==='strata.proof.receipt/1' && r.campaign===feed.campaign && r.engine===feed.engine &&
    job && r.proposer===job.proposer && r.reviewer===job.reviewer && integer(r.round,1,maxRound),'Wrong receipt identity');
  if(r.round<=feed.completedRounds){
    const old=feed.rounds[r.round-1]?.jobs.find(j=>j.id===r.job);
    flag(old?.receipt?.sha256===digest,'Sealed receipt conflict',409);
    await bucket.put(receiptKey(digest),bytes,noMatch());return;
  }
  flag(r.round===feed.completedRounds+1 && same(r.previous,hashes(feed.rounds.at(-1))) &&
    r.seed===await roundSeed(feed,r.round),'Receipt does not follow current head',409);
  flag(fields(r.candidate,['job','round','seed',...candidateFields[job.id]]) && r.candidate.job===r.job &&
    r.candidate.round===r.round && r.candidate.seed===r.seed,'Candidate context mismatch');
  flag(fields(r.verdict,['ok','summary','evidence']) && r.verdict.ok===true && typeof r.verdict.summary==='string' &&
    r.verdict.summary.length<=1000 && !/[\u0000-\u001f]/.test(r.verdict.summary),'Invalid verdict');
  publicTree(r.candidate);publicTree(r.verdict.evidence);
  flag(fields(r.dependencies,job.dependsOn),'Wrong dependency list');
  for(const id of job.dependsOn){const slot=await bucket.get(slotKey(r.round,id));
    flag(slot && await slot.text()===r.dependencies[id],'Dependency receipt has not arrived',409);}
  const key=slotKey(r.round,job.id);
  if(!await bucket.put(key,digest,noMatch())){
    const slot=await bucket.get(key);
    flag(slot && await slot.text()===digest,'Conflicting receipt for this job',409);
  }
  await bucket.put(receiptKey(digest),bytes,noMatch());
}
async function appendRound(bucket,baseline,{feed,etag},data) {
  flag(fields(data,['campaign','engine','targetRounds','updatedAt','round']) && data.campaign===feed.campaign &&
    data.engine===feed.engine && integer(data.targetRounds,feed.targetRounds,maxRound) && stamp(data.updatedAt),'Invalid round envelope');
  const r=data.round;
  flag(fields(r,['number','seed','status','jobs']) && r.status==='sealed' && integer(r.number,1,maxRound) &&
    r.number<=data.targetRounds && Array.isArray(r.jobs) && r.jobs.length===feed.jobs.length,'Invalid round');
  if(r.number<=feed.completedRounds) {
    flag(r.number===feed.completedRounds && same(r,feed.rounds.at(-1)) && data.targetRounds===feed.targetRounds,
      'Round rollback or replacement',409);return;
  }
  flag(r.number===feed.completedRounds+1 && r.seed===await roundSeed(feed,r.number),'Round does not extend current head',409);
  for(let i=0;i<r.jobs.length;i++){
    const j=r.jobs[i],d=baseline.jobs[i];
    flag(fields(j,['id','title','status','proposer','reviewer','attempts','summary','receipt','sealedAt']) &&
      ['id','title','proposer','reviewer'].every(k=>j[k]===d[k]) && j.status==='sealed' &&
      integer(j.attempts,1,3) && fields(j.receipt,['sha256','path']) && hex64.test(j.receipt.sha256) &&
      j.receipt.path==='receipts/'+j.receipt.sha256+'.json' && stamp(j.sealedAt) && j.sealedAt<=data.updatedAt,'Invalid public job');
    const object=await bucket.get(receiptKey(j.receipt.sha256));
    flag(object,'Missing staged receipt',409);
    const evidence=await object.json();
    flag(evidence.job===j.id && evidence.round===r.number && evidence.seed===r.seed &&
      evidence.verdict.summary===j.summary,'Job and staged receipt differ',409);
  }
  const next={...feed,status:r.number===data.targetRounds?'complete':'running',targetRounds:data.targetRounds,
    completedRounds:r.number,updatedAt:data.updatedAt,rounds:[...feed.rounds,r]};
  const stored=await bucket.put(HEAD,encode(next),etag?{onlyIf:{etagMatches:etag}}:noMatch());
  flag(stored,'Competing append; refresh head',409);
}
export async function handleRelay(req,env,config={}) {
  const url=new URL(req.url),route=url.pathname,bucket=env.BUCKET;
  if(!/^\/api\/(?:relay|fleet)(?:\/|$)/.test(route))return null;
  try {
    flag(bucket,'Relay store unavailable',503);
    if(route==='/api/relay/enroll' && req.method==='POST')return await enroll(req,bucket,config.enrollmentHash);
    if(route==='/api/relay/sync' && req.method==='POST'){
      const kind=req.headers.get('X-Strata-Kind');
      const payload=await authenticate(req,bucket,url.origin,kind);
      const current=await getFeed(bucket,config.bootstrapFeed);
      if(kind==='receipt')await stageReceipt(bucket,current.feed,payload);
      else await appendRound(bucket,config.bootstrapFeed,current,payload.data);
      return msg(200,{accepted:true,digest:payload.digest});
    }
    if(route==='/api/relay/status' && req.method==='GET'){
      const {feed}=await getFeed(bucket,config.bootstrapFeed),key=await bucket.get(KEY);
      return msg(200,{engine:feed.engine,completedRounds:feed.completedRounds,last:hashes(feed.rounds.at(-1)),
        publisher:key?await sha(from64(await key.text())):null});
    }
    const receipt=/^\/api\/fleet\/receipts\/([0-9a-f]{64})\.json$/.exec(route);
    if(noBody.has(req.method) && (receipt || route==='/api/fleet/results.json')){
      const obj=await bucket.get(receipt?receiptKey(receipt[1]):HEAD);
      if(!obj)return msg(404,{error:'No relay publication at this path'});
      return new Response(req.method==='HEAD'?null:obj.body,{headers:{'Content-Type':'application/json',
        'Cache-Control':receipt?'public, max-age=31536000, immutable':'no-store','X-Content-Type-Options':'nosniff'}});
    }
    return msg(404,{error:'Unknown relay route'});
  }catch(error){return msg(error.http||500,{error:error.http?error.message:'Relay storage error'});}
}
