import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {sha256} from 'ethers';
import ganache from 'ganache';
import {compileBeaconProbe} from './probe.mjs';

test('evmnet verifier authenticates published signatures and binds the original round', {timeout:120000}, async t=>{
  const chain = ganache.provider({logging:{quiet:true},chain:{chainId:46630,hardfork:'shanghai'}});
  t.after(()=>chain.disconnect());
  const data = compileBeaconProbe();
  const call = (round, proof)=>chain.request({method:'eth_call',params:[{data:data(round,proof),gas:'0x989680'},'latest']});
  const vectors = JSON.parse(readFileSync(new URL('./rounds.json',import.meta.url),'utf8'));
  for (const {round,signature,randomness} of vectors) {
    assert.equal(sha256('0x'+signature),'0x'+randomness);
    assert.equal(await call(round,'0x'+signature),'0x'+randomness);
  }
  const {round,signature} = vectors[0];
  const other = vectors[1];
  await assert.rejects(call(round,'0x'+other.signature),/revert/);
  await assert.rejects(call(round+1,'0x'+signature),/revert/);
  await assert.rejects(call(round,'0x'+signature.slice(0,-2)),/revert/);
  await assert.rejects(call(round,'0x'+signature+'00'),/revert/);
  await assert.rejects(call(round,'0x'+'00'.repeat(64)),/revert/);
  await assert.rejects(call(0,'0x'+signature),/revert/);
});
