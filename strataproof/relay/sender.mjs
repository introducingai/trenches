import { createHash, createPrivateKey, createPublicKey, generateKeyPairSync, randomUUID, sign } from 'node:crypto';
import { mkdir, open, readFile, link, unlink, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { signatureMessage } from './handler.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const hex = /^[0-9a-f]{64}$/;
const fmt = data => Buffer.from(JSON.stringify(data)+'\n');
const check = (v,reason) => {if(!v)throw Error(reason);};

async function readBounded(file,limit){
  const h=await open(file,'r');
  try {
    const st=await h.stat();check(st.isFile() && st.size<=limit,'Unexpected file type or size');
    // Limit reads even if the file grows after stat.
    const buf=Buffer.alloc(limit+1);let size=0;
    while(size<=limit){const {bytesRead}=await h.read(buf,size,buf.length-size,null);if(!bytesRead)break;size+=bytesRead;}
    check(size<=limit,'File exceeds publication limit');return buf.subarray(0,size);
  }finally{await h.close();}
}
async function exists(file) {try {return (await stat(file)).isFile();}catch(error){if(error.code==='ENOENT')return false;throw error;}}
async function publisherKey(dir,ticketFile) {
  await mkdir(dir,{recursive:true,mode:0o700});
  const name=join(dir,'publisher.pk8');
  if(!await exists(name)) {
    check(ticketFile && await exists(ticketFile),'Enrollment ticket required to initialize this publisher');
    const {privateKey}=generateKeyPairSync('ed25519');
    const temp=join(dir,'.'+randomUUID()+'.key');
    const h=await open(temp,'wx',0o600);
    try {await h.writeFile(privateKey.export({type:'pkcs8',format:'der'}));await h.sync();} finally {await h.close();}
    try{await link(temp,name);}catch(error){if(error.code!=='EEXIST')throw error;}finally{await unlink(temp);}
    const parent=await open(dir,'r');try{await parent.sync();}finally{await parent.close();}
  }
  const privateKey=createPrivateKey({key:await readBounded(name,128),type:'pkcs8',format:'der'});
  check(privateKey.asymmetricKeyType==='ed25519','Unexpected publisher key type');
  const spki=createPublicKey(privateKey).export({type:'spki',format:'der'});
  return {privateKey,spki,hash:sha(spki)};
}
function endpoint(base) {
  const url=new URL(base);
  check(url.protocol==='https:' && url.pathname==='/' && !url.search && !url.hash && !url.username && !url.password,
    'STRATAPROOF_SITE must be an HTTPS origin');
  return url.origin;
}
export async function publishOnce({site,board,publisherDir,ticketFile,transport=fetch}) {
  const origin=endpoint(site);
  const keys=await publisherKey(publisherDir,ticketFile);
  async function call(path,options={}) {
    const res=await transport(origin+path,{...options,redirect:'error',signal:AbortSignal.timeout(15000)});
    check(res.ok,'Relay '+path+' returned HTTP '+res.status);return res.json();
  }
  let head=await call('/api/relay/status');
  function checkHead(h) {
    check(h && hex.test(h.engine) && Number.isInteger(h.completedRounds) && h.completedRounds>=0 && h.completedRounds<=64 &&
      Array.isArray(h.last) && h.last.every(x=>hex.test(x)),'Unexpected relay head');
  }
  checkHead(head);
  if(head.publisher!==keys.hash) {
    check(!head.publisher,'Relay already enrolled to another key');
    check(ticketFile,'Missing publisher enrollment ticket');
    const ticket=(await readBounded(ticketFile,100)).toString('ascii').trim();
    check(hex.test(ticket),'Invalid publisher enrollment ticket format');
    const out=await call('/api/relay/enroll',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({ticket,publicKey:keys.spki.toString('base64')})});
    check(out.enrolled && out.publisher===keys.hash,'Publisher enrollment mismatch');
  }
  const feedFile=join(board,'results.json');
  if(!await exists(feedFile))return {completedRounds:head.completedRounds,appended:0};
  const feed=JSON.parse(await readBounded(feedFile,768*1024));
  check(feed.schema==='strata.proof.fleet/1' && feed.engine===head.engine && Array.isArray(feed.rounds) &&
    feed.rounds.length<=64 && Number.isInteger(feed.targetRounds) && feed.targetRounds<=64,'Local release differs from hosted release');
  if(feed.rounds.length>=head.completedRounds && head.completedRounds>0){
    const r=feed.rounds[head.completedRounds-1];
    if(r?.status!=='sealed')return {completedRounds:head.completedRounds,appended:0};
    check(JSON.stringify(r.jobs.map(j=>j.receipt.sha256))===JSON.stringify(head.last),'Local and published histories diverged');
  }
  async function send(kind,bytes) {
    const digest=sha(bytes);
    const auth=sign(null,signatureMessage(origin,kind,digest),keys.privateKey).toString('base64');
    const ack=await call('/api/relay/sync',{method:'POST',headers:{'Content-Type':'application/json',
      'X-Strata-Kind':kind,'X-Strata-Digest':digest,'X-Strata-Signature':auth},body:bytes});
    check(ack.accepted && ack.digest===digest,'Publication acknowledgement mismatch');
  }
  let appended=0;
  for(const r of feed.rounds.slice(head.completedRounds)) {
    if(r.status!=='sealed')break;
    check(r.number===head.completedRounds+1,'Local round numbering mismatch');
    for(const j of r.jobs){
      const h=j.receipt?.sha256;check(hex.test(h),'Malformed local receipt reference');
      const bytes=await readBounded(join(board,'receipts',h+'.json'),64*1024);
      check(sha(bytes)===h,'Local receipt differs from its filename');
      await send('receipt',bytes);
    }
    await send('round',fmt({campaign:feed.campaign,engine:feed.engine,targetRounds:feed.targetRounds,updatedAt:feed.updatedAt,round:r}));
    head={...head,completedRounds:r.number};appended++;
  }
  return {completedRounds:head.completedRounds,appended};
}
async function main() {
  const mode=process.argv[2];
  check(['watch','once'].includes(mode),'Usage: node relay/sender.mjs watch|once');
  const options={site:process.env.STRATAPROOF_SITE||process.env.STRATAPROOF_EDGE_URL,board:process.env.STRATAPROOF_BOARD||'/board',
    publisherDir:process.env.STRATAPROOF_PUBLISHER||'/publisher',ticketFile:process.env.STRATAPROOF_ENROLL_FILE};
  endpoint(options.site);
  const controller=new AbortController();
  for(const signal of ['SIGINT','SIGTERM'])process.once(signal,()=>controller.abort());
  while(!controller.signal.aborted){
    try{const result=await publishOnce(options);if(result.appended || mode==='once')console.log(JSON.stringify(result));}
    catch(error){if(mode==='once')throw error;console.error('Publisher retry pending:',error.message);}
    if(mode==='once')break;
    try{await sleep(60000,undefined,{signal:controller.signal});}catch(error){if(!controller.signal.aborted)throw error;}
  }
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  main().catch(error=>{console.error(error.message);process.exitCode=1;});
}
