// node replay.mjs [frozen-verifier-address]
// With no argument, independently reproduces the original one-call reference observation.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createMeter} from './meter.mjs';
import {createPQ03Engine} from '../engine.mjs';
import {pqCrypto} from '../../pq01/host/crypto/vendor.mjs';
import {readOnlyRPC,checkAnchor,checkRuntime,historical} from './rpc.mjs';

const origin='https://strataproof.z3c4.chatgpt.site';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const corpusBytes=await readFile(new URL('../corpus/vectors.json',import.meta.url));
const corpus=JSON.parse(corpusBytes).cases;
const corpusSha256='d907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5';
assert.equal(hash(corpusBytes),corpusSha256);
async function published(path) {
  const res=await fetch(origin+path,{signal:AbortSignal.timeout(30000)});
  if(!res.ok)throw Error('Hosted PQ-03 '+path+' HTTP '+res.status);
  return res.json();
}
const rpc=readOnlyRPC(process.env.RH_TESTNET_RPC||'https://rpc.testnet.chain.robinhood.com');
const [solverAddress,...extra]=process.argv.slice(2);
if (extra.length) throw Error('Usage: node pq03/benchmark/replay.mjs [frozen-verifier-address]');
if (!solverAddress) {
  const observed=JSON.parse(await readFile(new URL('baseline-observation.json',import.meta.url)));
  const {blockTag,blockHash,id}=observed, anchor={blockTag,blockHash};
  await checkAnchor(rpc,anchor);
  await checkRuntime(rpc,historical.address,historical.runtimeSha256,blockTag);
  const meter=createMeter({rpc,blockTag});
  const result=await meter.measure({address:historical.address,case:corpus.find(x=>x.id===id)});
  assert.deepEqual(result,{gas:observed.gas,valid:true});
  await checkAnchor(rpc,anchor);
  console.log(JSON.stringify({chainId:46630,blockTag,blockHash,id,...result,kind:observed.kind},null,2));
} else {
  if (!/^0x[\da-f]{40}$/i.test(solverAddress)) throw Error('Expected one frozen verifier address.');
  const ledger=await published('/api/proof/pq03');
  if (!ledger.freeze || !ledger.draw) throw Error('A frozen solver roster and subsequent held-out draw are required.');
  const {freeze,draw}=ledger, {sha256:freezeSha256,...frozenContent}=freeze;
  assert.equal(hash(JSON.stringify(frozenContent)),freezeSha256);
  const rules=await published('/api/proof/pq03/rules.json');
  const {rulesSha256,...rulesBody}=rules;
  assert.equal(hash(JSON.stringify(rulesBody)),rulesSha256);
  assert.equal(ledger.rulesSha256,rulesSha256);assert.equal(freeze.rulesSha256,rulesSha256);
  for (const name of ['benchmark/meter.mjs','engine.mjs','../pq01/host/crypto/vendor.mjs']) {
    assert.equal(hash(await readFile(new URL('../'+name,import.meta.url))),rules.files[name]);
  }
  assert.equal(freeze.corpusSha256,corpusSha256);assert.equal(freeze.chainId,46630);
  assert.equal(draw.freezeSha256,freezeSha256);assert.equal(freeze.baseline.address.toLowerCase(),historical.address.toLowerCase());
  assert.equal(freeze.baseline.runtimeSha256,historical.runtimeSha256);
  const solver=freeze.solvers.find(x=>x.address.toLowerCase()===solverAddress.toLowerCase());
  if (!solver) throw Error('This solver did not enter the freeze.');
  const holdout=await published('/api/proof/pq03/held-out.json');
  assert.equal(holdout.freezeSha256,freezeSha256);assert.equal(holdout.seed,draw.seed);
  assert.equal(holdout.cases.length,6);
  assert.equal(holdout.cases.filter(v=>v.expected===true).length,3);
  assert(holdout.cases.every(v=>v.source==='held-out' && typeof v.expected==='boolean'));
  const engine=createPQ03Engine(pqCrypto);
  for (let index=0;index<holdout.cases.length;index++) {
    assert.deepEqual(holdout.cases[index],await engine.caseAt(freezeSha256,draw.seed,index));
  }
  const anchor={blockTag:freeze.anchor.number,blockHash:freeze.anchor.hash};
  await checkAnchor(rpc,anchor);
  await checkRuntime(rpc,historical.address,historical.runtimeSha256,anchor.blockTag);
  await checkRuntime(rpc,solver.address,solver.runtimeSha256,anchor.blockTag);
  const meter=createMeter({rpc,blockTag:anchor.blockTag});
  const rows=[];
  for(const vector of [...corpus,...holdout.cases]) {
    const candidate=await meter.measure({address:solver.address,case:vector});
    if(candidate.valid!==vector.expected) throw Error('Solver verdict disagrees on '+vector.id);
    const row={id:vector.id,expected:vector.expected,returned:candidate.valid,candidateGas:candidate.gas};
    if(vector.source!=='nist-acvp' && vector.expected) {
      const reference=await meter.measure({address:historical.address,case:vector});
      assert.equal(reference.valid,true,vector.id);row.baselineGas=reference.gas;
    }
    rows.push(row);
  }
  await checkAnchor(rpc,anchor);
  const scored=rows.filter(row=>Object.hasOwn(row,'baselineGas'));
  assert.equal(scored.length,9);
  function subtotal(group) {
    const sum=key=>group.reduce((total,row)=>total+row[key],0);
    return {count:group.length,candidateGas:sum('candidateGas'),baselineGas:sum('baselineGas')};
  }
  const captionist=subtotal(scored.filter(row=>row.id.startsWith('captionist-')));
  const heldOut=subtotal(scored.filter(row=>row.id.startsWith('held-out-')));
  assert.equal(heldOut.count,3);assert.equal(captionist.count,6);
  console.log(JSON.stringify({chainId:46630,...anchor,freezeSha256,solver,kind:'read-only fixed-meter eth_call',
    rows,scoredValidSignatures:heldOut.count,measuredValidSignatures:scored.length,
    totalCandidateGas:heldOut.candidateGas,totalBaselineGas:heldOut.baselineGas,
    gasBySet:{heldOut,captionist,combined:subtotal(scored)},
    improves:heldOut.candidateGas<heldOut.baselineGas},null,2));
}
