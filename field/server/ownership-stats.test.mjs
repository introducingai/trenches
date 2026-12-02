import test from 'node:test';
import assert from 'node:assert/strict';
import {ownershipHttp} from './ownership-http.mjs';
import {ownershipService} from './ownership-service.mjs';
test('collection stats count outstanding tokens and distinct addresses at one checkpoint',async()=>{
 const contract='0x'+'1'.repeat(40),owner='0x'+'a'.repeat(40);
 let index;
 const service=ownershipService({store:{load:async()=>({index})},registrations:[{id:'genesis',address:contract,chainId:46630}]});
 const read=()=>ownershipHttp(new Request('https://field.example/api/ecosystem/ownership/stats?collection=genesis'),service);
 for(const state of ['not-indexed','invalidated']){
  index={state};assert.equal((await read()).status,503);
 }
 index={state:'projected',contract,chainId:46630,block:'100',blockHash:'0x'+'1'.repeat(64),assets:[]};
 assert.equal((await (await read()).json()).outstandingTrenches,0);
 index.assets=[{tokenId:'1',owner},{tokenId:'2',owner:'0x'+owner.slice(2).toUpperCase()}];
 const stats=await (await read()).json();
 assert.equal(stats.outstandingTrenches,2);assert.equal(stats.distinctHolderAddresses,1);assert.equal(stats.block,'100');
 index.assets.push(index.assets[0]);assert.equal((await read()).status,503);
});
