import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createMeter} from './benchmark/meter.mjs';
import {createPQ03Engine} from './engine.mjs';
import {createPQ03Match} from './match.mjs';

const read=path=>readFile(new URL(path,import.meta.url),'utf8');
const sha=value=>createHash('sha256').update(value).digest('hex');
const expectedCorpusSha256='d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5';
export async function buildPQ03Match(){
  const [rawCorpus,vendor]=await Promise.all([read('corpus/vectors.json'),read('../pq01/host/crypto/vendor.mjs')]);
  const corpus=JSON.parse(rawCorpus),corpusSha256=sha(rawCorpus);
  if(corpus.schema!=='strata.pq03.corpus/1'||corpusSha256!==expectedCorpusSha256||corpus.cases.length!==21)throw Error('Unexpected PQ-03 corpus');
  const ids=Array.from({length:15},(_,i)=>'nist-'+(31+i)).concat(Array.from({length:6},(_,i)=>'captionist-'+(i+1)));
  if(corpus.cases.some((v,i)=>v.id!==ids[i]))throw Error('Case order changed');
  const files={};
  for(const name of ['match.mjs','engine.mjs','match-pack.mjs','benchmark/meter.mjs','../pq01/host/crypto/vendor.mjs']){
    files[name]=sha(await read(name));
  }
  const rules={schema:'strata.pq03.match-rules/1',problem:'PQ-03',campaign:'strata.pq03.verifier-gas.1',
    chainId:46630,rpc:'https://rpc.testnet.chain.robinhood.com',earliestFreezeAt:'2026-12-10T12:00:00.000Z',maximumSolvers:24,
    corpus:'/proof/pq-03/corpus.json',corpusSha256,publicCaseIds:ids,files,
    baseline:{address:'0xb758993b30a4ac00ddd45592551a6d35c33388d6',runtimeSha256:'9455212a2d05daf31d2179f0440724bd6be77c5d717cab6c8a1d6c54c766c3a4'},
    registration:'Submit a deployed Robinhood testnet address, SHA-256 of its exact deployed bytes, full source commit, and optional HTTPS source repository. A source reference is supplied by the entrant. Distinct addresses and runtimes only.',
    freeze:'At or after the earliest freeze, anyone may commit all enrolled deployed runtimes to one Robinhood block. Registration stays open until a nonempty roster commits. The block hash fixes all verifier code, dependencies and state. A reorganization at that block halts scoring.',
    draw:'A separate request after the roster commits draws 32 Web Crypto random bytes. Frozen roster SHA-256 and draw seed determine three disposable research keypairs, three distinct digest messages and a one-bit negative control for each. The coordinator supplies the randomness.',
    lanes:{nist:'verifyRaw(bytes publicKey,bytes message,bytes context,bytes signature) returns (bool)',digest:'verify(bytes publicKey,bytes32 message,bytes signature) returns (bool)'},
    qualification:'All 15 NIST expected booleans, all six valid Captionist signatures, three held-out valid signatures and three altered digest controls. A revert, out-of-gas or malformed boolean fails even on a negative case.',
    scoring:'Among qualified solvers, minimize the sum of the three fresh valid held-out signature STATICCALL gas measurements. A strictly lower held-out total than the frozen historical verifier qualifies as an improvement. Publish the six Captionist gas measurements and their subtotal, and the combined nine-call total, as separate diagnostics. All 27 expected verdicts are required. Each observation is a read-only eth_call at the same anchored testnet block using the identical fixed meter. Deployment, transaction gas and issuance are outside this metric.',
    entry:'/api/proof/pq03/entries',ledger:'/api/proof/pq03',holdouts:'/api/proof/pq03/held-out.json'};
  rules.rulesSha256=sha(JSON.stringify(rules));
  const tail='export {\n  pqCrypto\n};';
  if(vendor.split(tail).length!==2)throw Error('Unexpected PQ crypto bundle export');
  const expression='(()=>{'+vendor.replace(tail,'')+'\nreturn ('+createPQ03Match.toString()+')({rules:'+JSON.stringify(rules)+
    ', cases:'+JSON.stringify(corpus.cases)+',engine:('+createPQ03Engine.toString()+')(pqCrypto),createMeter:('+createMeter.toString()+')});})()';
  return {rules,expression};
}
