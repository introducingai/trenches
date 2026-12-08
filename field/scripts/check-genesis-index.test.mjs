import assert from 'node:assert/strict';
import test from 'node:test';
import {verifyGenesisGate} from './check-genesis-index.mjs';
const hash='0x'+'a'.repeat(64);
const cp={state:'projected',chainId:46630,contract:'0x972b71b5a59053062c95e9219ed1e9da0b97efbc',block:'1000',blockHash:hash};
const block={number:'0x3e8',hash};
test('uses the workflow’s exclusive 300-block limit at a matching canonical block',()=>{
  assert.equal(verifyGenesisGate(cp,'0xb626','0x513',block).passed,true);
  assert.equal(verifyGenesisGate(cp,'0xb626','0x514',block).passed,false);
  for(const [chain,tip,observed] of [['0x1','0x3f0',block],['0xb626','0x3e7',block],['0xb626','0x3f0',{...block,hash:'0x'+'b'.repeat(64)}]]) {
    assert.throws(()=>verifyGenesisGate(cp,chain,tip,observed));
  }
});
