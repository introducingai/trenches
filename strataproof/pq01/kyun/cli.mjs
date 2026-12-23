import assert from 'node:assert/strict';
import {createHash,createPrivateKey,createPublicKey,generateKeyPairSync,sign,verify} from 'node:crypto';
import {link,mkdir,mkdtemp,open,readFile,rm} from 'node:fs/promises';
import {homedir} from 'node:os';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const defaultSite = 'https://strataproof.z3c4.chatgpt.site';
const base = '/api/proof/pq01';
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const isHash = s => typeof s==='string' && /^[a-f0-9]{64}$/.test(s);
export async function getPrivateKey(path,allowCreate) {
  async function load() {
    const key = createPrivateKey({key:await readFile(path),type:'pkcs8',format:'der'});
    assert.equal(key.asymmetricKeyType,'ed25519');
    return key;
  }
  try {return await load();} catch(error) {if(error.code!=='ENOENT' || !allowCreate) throw error;}
  const dir = dirname(path);
  await mkdir(dir,{recursive:true,mode:0o700});
  const staging = await mkdtemp(join(dir,'.new-'));
  try {
    const name = join(staging,'private.der');
    const h = await open(name,'wx',0o600);
    try {await h.writeFile(generateKeyPairSync('ed25519').privateKey.export({type:'pkcs8',format:'der'})); await h.sync();}
    finally {await h.close();}
    // Atomic link preserves an earlier identity under concurrent retries.
    try {await link(name,path);} catch(e) {if (e.code!=='EEXIST') throw e;}
    const parent = await open(dir,'r'); try {await parent.sync();} finally {await parent.close();}
  } finally {await rm(staging,{recursive:true,force:true});}
  return load();
}
export async function run({mode,site=defaultSite,keyPath,ticket,transport=fetch,replayer}) {
  assert.ok(['replay','attest','enroll'].includes(mode),'Choose replay, attest, or enroll');
  const url = new URL(site);
  assert.ok(url.protocol==='https:' && !url.username && !url.password && !url.search && !url.hash && url.pathname==='/', 'Supply an HTTPS origin');
  const origin=url.origin;
  async function call(path,init) {
    const resp = await transport(origin+path,{...init,redirect:'error',signal:AbortSignal.timeout(45000)});
    if (!resp.ok) throw Error(path+' returned HTTP '+resp.status);
    return resp.json();
  }
  const post = obj => ({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)});
  const head = await call(base);
  const hash = head.latest?.receiptSha256;
  assert.ok(head.state==='complete' && isHash(hash),'Wait for a completed hosted match');
  const record = await call(base+'/receipts/'+hash+'.json');
  const verifyReceipt = replayer || (await import('./reproduce.mjs')).reproduce;
  const verdict = await verifyReceipt(record,hash);
  assert.equal(verdict.verified,true,'The local verifier rejected the hosted match');
  if (mode==='replay') return {mode,receiptSha256:hash,verdict};
  const status = await call(base+'/kyun/legacy');
  const key = await getPrivateKey(keyPath,mode==='enroll' && !status.enrolledPublisher && isHash(ticket));
  const spki = createPublicKey(key).export({type:'spki',format:'der'});
  const identity = sha(spki);
  if (!status.enrolledPublisher) {
    assert.ok(mode==='enroll' && isHash(ticket),'A fresh owner enrollment requires the private ticket on stdin');
    const ack = await call('/api/relay/enroll',post({ticket,publicKey:spki.toString('base64')}));
    assert.ok(ack.enrolled && ack.publisher===identity,'Mismatch in enrollment acknowledgement');
  } else {
    assert.equal(status.enrolledPublisher,identity,'Use the private key belonging to the already-enrolled publisher');
  }
  // Publication signs only the reference to the independently verified receipt.
  const message = JSON.stringify(['strata.pq01.kyun-replay/1',origin,hash,'regenerated-and-verified']);
  const signature = sign(null,Buffer.from(message),key).toString('base64');
  await call(base+'/kyun/legacy',post({receiptSha256:hash,signature}));
  const after = await call(base+'/kyun/legacy');
  assert.equal(after.latestReceiptSha256,hash);
  assert.equal(after.enrolledPublisher,identity);
  const a = after.attestation;
  assert.ok(a && a.message===message && a.signature===signature && a.publisherSpki===spki.toString('base64') && a.publisherSha256===identity);
  assert.ok(verify(null,Buffer.from(a.message),createPublicKey(key),Buffer.from(a.signature,'base64')));
  return {mode,receiptSha256:hash,verdict,confirmedAttestation:a};
}
if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const mode=process.argv[2] || 'replay';
  let ticket;
  if(mode==='enroll'){
    const chunks=[]; let size=0;
    for await(const chunk of process.stdin){size+=chunk.length;assert.ok(size<=128,'Unexpected enrollment ticket length');chunks.push(chunk);}
    ticket=Buffer.concat(chunks).toString('utf8').trim();
  }
  run({mode,ticket,keyPath:process.env.STRATA_KYUN_KEY || join(homedir(),'.local/state/strataproof-pq01/publisher.pk8')})
    .then(v=>console.log(JSON.stringify(v,null,2))).catch(e=>{console.error(e.message);process.exitCode=1;});
}
