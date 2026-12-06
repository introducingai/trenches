import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRpcBudget} from './rpc-budget.mjs';
import {createGenesisCache} from './genesis-cache.mjs';
const endpoint='https://rpc.testnet.chain.robinhood.com';
test('budget persists across instances and blocks before network',async()=>{
 const db=new DatabaseSync(':memory:');let calls=0;
 const env={STRATA_RPC_DAILY_LIMIT:'2',STRATA_RPC_MONTHLY_LIMIT:'3'};
 const fetcher=async()=>{calls++;return new Response('{}');};
 try{
  let b=createRpcBudget(db,env,fetcher);
  await assert.rejects(()=>b.fetch('https://paid.example.invalid',{}));
  await b.fetch(endpoint,{});
  b=createRpcBudget(db,env,fetcher);
  await b.fetch(endpoint,{});
  await assert.rejects(()=>b.fetch(endpoint,{}));
  assert.equal(calls,2);assert.equal(b.status().monthlyUsed,2);
 }finally{db.close();}
});
test('429 opens circuit and counts attempted request',async()=>{
 const db=new DatabaseSync(':memory:');let now=Date.now();
 try{
  const b=createRpcBudget(db,{},async()=>new Response('',{status:429}),()=>now);
  await b.fetch(endpoint,{});await assert.rejects(()=>b.fetch(endpoint,{}));
  assert.equal(b.status().dailyUsed,1);
  now+=60001;await b.fetch(endpoint,{});assert.equal(b.status().dailyUsed,2);
 }finally{db.close();}
});
test('cache coalesces concurrent reads and expires',async()=>{
 let calls=0,now=100;
 const read=createGenesisCache(async()=>{calls++;return Response.json({block:'42'});},()=>now);
 const req=new Request('https://example.invalid/api/ecosystem/genesis');
 const responses=await Promise.all([read(req),read(req),read(req)]);
 assert.equal(calls,1);assert.equal((await responses[0].json()).observedAt,100);
 now+=30001;await read(req);assert.equal(calls,2);
});
