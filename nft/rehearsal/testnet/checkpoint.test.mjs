import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {Transaction,Wallet} from 'ethers';
import {TransactionJournal} from './checkpoint.mjs';

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'canary-journal-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const key=Wallet.createRandom(),recipient=Wallet.createRandom().address;
  const signer={address:key.address,signTransaction:req=>key.signTransaction(req),populateTransaction:async req=>({...req,chainId:46630n,gasLimit:21000n,gasPrice:1n})};
  const chain=[],hashes=new Map(),sent=[];let failSend=false,pending=0;
  function mine(raw){
    const tx=Transaction.from(raw);chain.push(tx);
    const receipt={hash:tx.hash,status:1,blockNumber:chain.length,blockHash:'mock-block-'+chain.length};
    hashes.set(tx.hash,receipt);return receipt;
  }
  const rpc={
    getTransactionCount:async(_account,block)=>block==='pending'?chain.length+pending:block==='latest'?chain.length:Math.min(block,chain.length),
    getBlockNumber:async()=>chain.length,
    getBlock:async(height)=>({prefetchedTransactions:[chain[height-1]].filter(Boolean)}),
    getTransaction:async h=>chain.find(tx=>tx.hash===h),
    getTransactionReceipt:async h=>hashes.get(h),
    broadcastTransaction:async raw=>{sent.push(raw);if(failSend)throw Error('lost connection');mine(raw);},
    waitForTransaction:async h=>hashes.get(h)
  };
  return {chain,sent,signer,recipient,mine,request:{to:recipient,data:'0x',value:0n},stateFile:join(dir,'state.json'),
    journal:()=>new TransactionJournal(join(dir,'state.json'),rpc,signer,{nonce:0}),failSend:v=>{failSend=v;},setPending:v=>{pending=v;}};
}

test('restart after an ambiguous submission reuses exactly the originally signed payload',async t=>{
  const f=fixture(t);
  f.failSend(true);
  await assert.rejects(f.journal().apply('transfer',f.request,false),/Submission unconfirmed/);
  assert.equal(JSON.parse(readFileSync(f.stateFile+'.transactions/transfer.json')).serialized,f.sent[0]);
  f.failSend(false);
  const r=await f.journal().apply('transfer',f.request,false);
  assert.equal(f.sent[1],f.sent[0]);assert.equal(f.chain.length,1);
  assert.equal((await f.journal().apply('transfer',f.request,true)).hash,r.hash);
  assert.equal(f.sent.length,2);
  await assert.rejects(f.journal().apply('transfer',{...f.request,value:1n},true),/Checkpoint receipt mismatch/);
});

test('an original legacy receipt is recovered even with an unrelated interleaved issuer transaction',async t=>{
  const f=fixture(t);
  const signed=async(req,n)=>f.signer.signTransaction(await f.signer.populateTransaction({...req,nonce:n}));
  f.mine(await signed({...f.request,value:1n},0));
  const original=f.mine(await signed(f.request,1));
  const recovered=await f.journal().apply('transfer',f.request,true);
  assert.equal(recovered.hash,original.hash);assert.equal(f.sent.length,0);
  assert.equal(JSON.parse(readFileSync(f.stateFile+'.transactions/transfer.receipt.json')).hash,original.hash);
});

test('a pending legacy issuer transaction stops a new request until its outcome is known',async t=>{
  const f=fixture(t);f.setPending(1);
  await assert.rejects(f.journal().apply('transfer',f.request,false),/Issuer has an unconfirmed/);
  assert.equal(f.sent.length,0);
});

test('an accepted intent with a missing local receipt is reconciled without sending again',async t=>{
  const f=fixture(t);f.failSend(true);
  await assert.rejects(f.journal().apply('transfer',f.request,false));
  const original=f.mine(f.sent[0]);
  const recovered=await f.journal().apply('transfer',f.request,true);
  assert.equal(recovered.hash,original.hash);assert.equal(f.sent.length,1);
});
