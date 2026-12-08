import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createMeter} from './benchmark/meter.mjs';
import {createPQ03Engine} from './engine.mjs';
import {createPQ03Match} from './match.mjs';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const expectedCorpusSha256='d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5';
export async function buildPQ03Match(options={}){
  const manifest=options.studio??JSON.parse(await read('studio.json'));
  if(!Array.isArray(manifest)||manifest.length!==2)throw Error('Expected two studio descriptors');
  const studio=manifest.map(entry=>{
    if(!['baseline','contender'].includes(entry.role)||typeof entry.name!=='string'||!entry.name||
        !/^0x[0-9a-f]{40}$/i.test(entry.address)||!/^[0-9a-f]{64}$/.test(entry.runtimeSha256)||
        !/^[0-9a-f]{40}$/.test(entry.sourceCommit))throw Error('Incomplete studio registration');
    const url=new URL(entry.sourceRepository);
    if(url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw Error('Expected canonical source repository');
    if(entry.keyMode&&entry.keyMode!=='stateless')throw Error('Studio v2 fixtures must use their published stateless ABI');
    return {name:entry.name,role:entry.role,address:entry.address.toLowerCase(),runtimeSha256:entry.runtimeSha256,
      sourceCommit:entry.sourceCommit,sourceRepository:url.href,keyMode:'stateless'};
  });
  for(const key of ['role','address','runtimeSha256'])if(new Set(studio.map(e=>e[key])).size!==2)throw Error('Duplicate studio descriptor');
  const baseline=studio.find(e=>e.role==='baseline');
  const [rawCorpus,vendor]=await Promise.all([read('corpus/vectors.json'),read('../pq01/host/crypto/vendor.mjs')]);
  const corpus=JSON.parse(rawCorpus),corpusSha256=sha(rawCorpus);
  if(corpus.schema!=='strata.pq03.corpus/1'||corpusSha256!==expectedCorpusSha256||corpus.cases.length!==21)throw Error('Unexpected PQ-03 corpus');
  const ids=Array.from({length:15},(_,i)=>'nist-'+(31+i)).concat(Array.from({length:6},(_,i)=>'captionist-'+(i+1)));
  if(corpus.cases.some((v,i)=>v.id!==ids[i]))throw Error('Case order changed');
  const files={};
  for(const name of ['match.mjs','engine.mjs','match-pack.mjs','benchmark/meter.mjs','../pq01/host/crypto/vendor.mjs']){
    files[name]=sha(await read(name));
  }
  const rules={schema:'strata.pq03.match-rules/2',problem:'PQ-03',campaign:'strata.pq03.verifier-gas.2',
    chainId:46630,rpc:'https://rpc.testnet.chain.robinhood.com',earliestFreezeAt:'2026-12-10T12:00:00.000Z',maximumSolvers:24,
    corpus:'/proof/pq-03/corpus.json',corpusSha256,publicCaseIds:ids,files,
    baseline,studio,usesPerKey:16,
    gasMethod:'Read-only eth_simulateV1 at the same frozen Robinhood parent block, individual simulated transaction gasUsed (intrinsic, calldata and wrapper included). Setup executes once from clean snapshot; verification executes in a different transaction with cold access lists. Inner STATICCALL gas is diagnostic. Common contract deployment is outside rank; deployment or writes in per-key setup are charged.',
    registration:'Submit deployed address, runtime SHA-256, full source commit, keyMode (stateless by default, or prepared), and optional HTTPS source repository. Studio attribution comes exclusively from the published address, runtime and source manifest.',
    freeze:'At or after the earliest freeze, anyone may commit all enrolled deployed runtimes to one Robinhood block. Registration stays open until a nonempty roster commits. The block hash fixes all verifier code, dependencies and state. A reorganization at that block halts scoring.',
    draw:'A separate request after the roster commits draws 32 Web Crypto random bytes. Frozen roster SHA-256 and draw seed determine three disposable research keypairs, three distinct digest messages and a one-bit negative control for each. The coordinator supplies the randomness.',
    lanes:{nist:'verifyRaw(bytes publicKey,bytes message,bytes context,bytes signature) returns (bool)',
      stateless:'verify(bytes publicKey,bytes32 message,bytes signature) returns (bool); per-key setup is zero',
      prepared:'prepareKey(bytes publicKey) returns (bytes32), must return SHA-256(raw public key) and prepare any required persistent state; verifyPrepared(bytes32 keySha256,bytes32 message,bytes signature) returns (bool)'},
    qualification:'All 15 NIST expected booleans, all six valid Captionist signatures, three held-out valid signatures and three altered digest controls. A revert, out-of-gas or malformed boolean fails even on a negative case.',
    scoring:'Rank eligible entries by the mean V + S/16 over three valid signatures, each under a distinct fresh key derived after freeze. V is the verification transaction gasUsed, S is the corresponding per-key setup transaction gasUsed. Exact numerator is 16 × sum(V) + sum(S), shared denominator 48. Exact equal numerators share rank. Publish both measurements per case and the six public Captionist diagnostics separately. All 27 expected verdicts must match. An unprepared fresh key and an alternate unregistered handle must refuse verification for prepared profiles; those probes have no score.',
    entry:'/api/proof/pq03/entries',ledger:'/api/proof/pq03',holdouts:'/api/proof/pq03/held-out.json'};
  rules.rulesSha256=sha(JSON.stringify(rules));
  const tail='export {\n  pqCrypto\n};';
  if(vendor.split(tail).length!==2)throw Error('Unexpected PQ crypto bundle export');
  const expression='(()=>{'+vendor.replace(tail,'')+'\nreturn ('+createPQ03Match.toString()+')({rules:'+JSON.stringify(rules)+
    ', cases:'+JSON.stringify(corpus.cases)+',engine:('+createPQ03Engine.toString()+')(pqCrypto),createMeter:('+createMeter.toString()+')});})()';
  return {rules,expression};
}
