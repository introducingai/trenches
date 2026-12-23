import assert from 'node:assert/strict';
import test from 'node:test';
import * as core from './core.mjs';
import {activePayer,checkBeforeSend,commissionNonce,feeQuote,firstNonce,sender,transactionAtNonce} from './wallet.mjs';
const block={number:'0x64',timestamp:'0x1000',gasLimit:'0x1c9c380'};
const hex = n=>'0x'+n.toString(16);
function mock(changes={}) {
  const values={eth_chainId:'0xb626',eth_accounts:[sender],eth_getTransactionCount:'0x1f',eth_getCode:'0x',eth_getBlockByNumber:block,eth_gasPrice:'0x64',eth_getBalance:'0xfffffff',eth_estimateGas:'0x100',...changes};
  return async (m,p)=>{
    assert.ok(m in values,'unexpected method '+m);
    return typeof values[m]==='function'?values[m](...p):values[m];
  };
}
test('the studio wallet and exact chain are required',async()=>{
  await assert.rejects(activePayer(mock({eth_accounts:[]})),/studio wallet/);
  await assert.rejects(commissionNonce(mock({eth_chainId:'0x1'}),core),/Robinhood/);
  await assert.rejects(commissionNonce(mock({eth_getTransactionCount:(_,tag)=>tag==='pending'?'0x20':'0x1f'}),core),/pending/);
  assert.deepEqual(await commissionNonce(mock(),core),{nonce:firstNonce});
});
test('skips unrelated nonces and locates a previous print run on another device',async()=>{
  const history=mock({eth_getTransactionCount:'0x21',eth_getCode:a=>a===core.addressAtNonce(sender,32)?'0xbeef':'0x'});
  assert.deepEqual(await commissionNonce(history,{...core,isPressRuntime:c=>c==='0xbeef'}),{priorNonce:32});
  assert.deepEqual(await commissionNonce(history,core),{nonce:33});
});
test('finds original mined transaction by payer and nonce',async()=>{
  const tx={from:sender,nonce:'0x20',hash:'0x'+'08'.repeat(32)};
  const rpc=mock({eth_blockNumber:'0x70',eth_getTransactionCount:(_,tag)=>hex(Number(BigInt(tag))<90?32:33),eth_getBlockByNumber:(n,full)=>{assert.equal(n,hex(90));assert.equal(full,true);return {transactions:[tx]};}});
  assert.equal(await transactionAtNonce(rpc,32),tx.hash);
});
test('binds fee preview, refreshes expiring windows and rejects nonce changes',async()=>{
  const fee=await feeQuote(mock(),{transaction:{}},block);
  assert.equal(fee.gas,hex(308));assert.equal(fee.executionFeeWei,'30800');
  const liveScale=await feeQuote(mock({eth_estimateGas:'0xee5ce1',eth_getBalance:'0xffffffffffff'}),{transaction:{}},block);
  assert.equal(liveScale.gas,'0x1000000');
  const plan={fee,expected:{nonce:'0x1f',expiresAt:5000}};
  await checkBeforeSend(mock(),core,plan);
  await assert.rejects(checkBeforeSend(mock({eth_gasPrice:'0x65'}),core,plan),/fee changed/);
  await assert.rejects(checkBeforeSend(mock(),core,{...plan,expected:{nonce:'0x1f',expiresAt:4097}}),/nearly closed/);
  await assert.rejects(checkBeforeSend(mock({eth_getTransactionCount:'0x20'}),core,plan),/Wallet activity/);
  await assert.rejects(feeQuote(mock({eth_getBalance:'0x1'}),{transaction:{}},block),/insufficient/);
});
