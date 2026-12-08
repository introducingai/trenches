import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createMeter,meterExpression} from './meter.mjs';
import {checkAnchor,checkRuntime,historical,readOnlyRPC} from './rpc.mjs';

const {cases}=JSON.parse(await readFile(new URL('../corpus/vectors.json',import.meta.url)));
const address=historical.address, blockTag='0xabc';
const encodeWord = i => BigInt(i).toString(16).padStart(64,'0');
const output = (valid,gas=14034000) => '0x'+encodeWord(valid)+encodeWord(gas);
function harness(result,check=()=>{}) {
  return createMeter({blockTag,rpc:async (method,params)=>{assert.equal(method,'eth_call');check(params);return result;}});
}
function checkCall(v,expectedSelector) {
  return ([tx,tag,overrides])=>{
    assert.equal(tag,blockTag);
    assert.equal(overrides[tx.to].code.length>10,true);
    assert.equal(BigInt(tx.gas),50_000_000n);
    assert.equal(tx.data.slice(0,42),address.toLowerCase());
    assert.equal(tx.data.slice(42,50),expectedSelector);
    const calldata=tx.data.slice(50);
    const slot = offset => Number(BigInt('0x'+calldata.slice(offset*2,offset*2+64)));
    const bytesAt = headSlot => {
      const start=slot(32*headSlot), size=slot(start);
      return calldata.slice((start+32)*2,(start+32+size)*2);
    };
    assert.equal(bytesAt(0),v.pk);
    if (v.source==='nist-acvp') {
      assert.equal(bytesAt(1),v.message);assert.equal(bytesAt(2),v.context);assert.equal(bytesAt(3),v.signature);
    } else {
      assert.equal(calldata.slice(64,128),v.message);assert.equal(bytesAt(2),v.signature);
    }
  };
}
test('ABI passes full NIST input and untouched Captionist digest at exactly one block',async()=>{
  for(const vector of cases) {
    const meter=harness(output(vector.expected?1:0),checkCall(vector,vector.source==='nist-acvp'?'b136cf97':'024ad318'));
    assert.deepEqual(await meter.measure({address,case:vector}),{gas:14034000,valid:vector.expected});
  }
});
test('malformed, reverted, and out-of-gas targets have no valid rejection',async()=>{
  const vector=cases.find(v=>!v.expected);
  await assert.rejects(harness(output(2)).measure({address,case:vector}),{code:'PQ03_TARGET_FAILURE'});
  await assert.rejects(harness('0x').measure({address,case:vector}),/malformed/);
  await assert.rejects(harness(output(3)).measure({address,case:vector}),/invalid PQ-03 meter status/);
  await assert.rejects(harness(output(0,50_000_001)).measure({address,case:vector}),/impossible/);
});
test('digest lane rejects long messages and nonempty contexts; meter requires fixed block',async()=>{
  const caption=cases.find(v=>v.source==='captionist');
  for(const overrides of [{context:'01'},{message:caption.message+'00'},{source:'other'}]) {
    await assert.rejects(harness(output(1)).measure({address,case:{...caption,...overrides}}));
  }
  assert.throws(()=>createMeter({rpc:async()=>{},blockTag:'latest'}));
  await assert.rejects(harness(output(1)).measure({address:'0x0000000000000000000000000000000000037063',case:caption}));
});
test('client enforces pinned chain, canonical block and runtime',async()=>{
  await assert.rejects(checkAnchor(async()=>'0x1',{blockTag,blockHash:'abc'}),/46630/);
  await assert.rejects(checkAnchor(async method=>method==='eth_chainId'?'0xb626':{number:blockTag,hash:'0xa'},
    {blockTag,blockHash:'0xb'}),/canonical/);
  await assert.rejects(checkRuntime(async()=>'0x',address,historical.runtimeSha256,blockTag),/runtime/);
  await assert.rejects(readOnlyRPC('http://127.0.0.1')('eth_sendRawTransaction',[]),/Unsupported/);
  const embedded=Function('return ('+meterExpression+')')();
  assert.equal(typeof embedded({rpc:async()=>{},blockTag}).measure,'function');
});

test('v2 reports simulated transaction gasUsed for all profiles and binds prepared handles to raw keys',async()=>{
  const vector={...cases.find(v=>v.source==='captionist'),source:'held-out'};
  const hash=Buffer.from(await crypto.subtle.digest('SHA-256',Buffer.from(vector.pk,'hex'))).toString('hex');
  const measurement=(valid,whole=93000)=>({returnData:output(valid,45000),status:'0x1',gasUsed:'0x'+whole.toString(16)});
  const prep={returnData:'0x'+hash,status:'0x1',gasUsed:'0x2dc6c0'};
  let responses=[measurement(1)],last;
  const meter=createMeter({blockTag,rpc:async(method,[body,tag])=>{
    assert.equal(method,'eth_simulateV1');assert.equal(tag,blockTag);assert.equal(body.validation,false);
    last=body.blockStateCalls[0].calls;
    return [{calls:responses}];
  }});
  const raw=await meter.measureCase({address,case:vector});
  assert.equal(last.length,1);assert.equal(raw.verificationGas,93000);assert.equal(raw.innerGas,45000);assert.equal(raw.setupGas,0);
  assert.equal(raw.keySha256,hash);
  responses=[measurement(0),prep,measurement(1),measurement(2)];
  const data=await meter.measureCase({address,keyMode:'prepared',case:vector});
  assert.equal(data.setupGas,3000000);assert.equal(data.verificationGas,93000);
  assert.equal(last.length,4);assert.equal(last[1].to,address.toLowerCase());assert.equal(last[1].data.slice(0,10),'0xb74e938b');
  assert(last[1].data.includes(vector.pk));assert.equal(last[2].data.slice(42,114),'5e86db93'+hash);
  assert.notEqual(last[2].data,last[3].data);
  for(const invalid of [[measurement(1),prep,measurement(1),measurement(0)],
    [measurement(0),{...prep,returnData:'0x'+'0'.repeat(64)},measurement(1),measurement(0)],
    [measurement(0),prep,measurement(1),measurement(1)]]){
    responses=invalid;
    await assert.rejects(meter.measureCase({address,keyMode:'prepared',case:vector}),{code:'PQ03_TARGET_FAILURE'});
  }
  responses=[measurement(0),prep,measurement(1)];
  await assert.rejects(meter.measureCase({address,keyMode:'prepared',case:vector}),/Incomplete simulated/);
});

test('prepared NIST lane sets up the raw key and preserves the full message and context',async()=>{
  const vector=cases.find(v=>v.source==='nist-acvp'&&v.context.length>0);
  const hash=Buffer.from(await crypto.subtle.digest('SHA-256',Buffer.from(vector.pk,'hex'))).toString('hex');
  const meter=createMeter({blockTag,rpc:async(method,[body,tag])=>{
    assert.equal(method,'eth_simulateV1');
    const {calls,stateOverrides}=body.blockStateCalls[0];assert.equal(calls.length,2);
    assert.equal(calls[0].to,address.toLowerCase());assert.equal(calls[0].data.slice(0,10),'0xb74e938b');
    assert(calls[0].data.includes(vector.pk));
    checkCall(vector,'b136cf97')([calls[1],tag,stateOverrides]);
    return [{calls:[{status:'0x1',gasUsed:'0x2dc6c0',returnData:'0x'+hash},
      {status:'0x1',gasUsed:'0x1e8480',returnData:output(Number(vector.expected),49000)}]}];
  }});
  const result=await meter.measureCase({address,keyMode:'prepared',case:vector});
  assert.equal(result.setupGas,3000000);assert.equal(result.verificationGas,2000000);
  assert.equal(result.valid,vector.expected);
});
