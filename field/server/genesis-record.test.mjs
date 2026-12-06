import {test} from 'node:test';
import assert from 'node:assert/strict';
import {genesisRecord} from './genesis-record.mjs';
const a=n=>'0x'+String(n).repeat(40),w=n=>BigInt(n).toString(16).padStart(64,'0'),aw=n=>a(n).slice(2).padStart(64,'0');
const env={STRATA_GENESIS_RPC_URL:'https://rpc.example.invalid',STRATA_GENESIS_TRENCH:a(1),STRATA_GENESIS_RESIDENT:a(2)};
const req=new Request('https://field.example.invalid/api/ecosystem/genesis');
function mock({chain='0xb626',parent=1,holder=4,reorg=false,id=1,bound=id}={}){
 const hash='0x'+'a'.repeat(64);
 return async(_,options)=>{
  const {method,params}=JSON.parse(options.body);let result;
  if(method==='eth_chainId')result=chain;
  else if(method==='eth_getBlockByNumber')result={number:'0x2a',hash:reorg&&params[0]!=='latest'?'0x'+'b'.repeat(64):hash};
  else if(method==='eth_getCode'){assert.equal(params[1],'0x2a');result='0x01';}
  else if(method==='eth_call'){
   assert.equal(params[1],'0x2a');const {to,data}=params[0];
   const values={'0x6352211e':aw(to===a(1)?holder:3),'0x6e82e1bd':aw(2),'0xc12b293c':aw(3),'0x94847323':aw(3),'0x4bf138e5':w(id),'0x31fe680d':aw(parent),'0xb45a3c0e':w(1),'0xfc0c546a':w(46630)+aw(1)+w(bound),'0x8da5cb5b':aw(holder)};
   if(['0x94847323','0x4bf138e5','0xb45a3c0e','0x6352211e'].includes(data.slice(0,10)))assert.equal(data.slice(10),w(id));
   result='0x'+values[data.slice(0,10)];
  }else assert.fail(method);
  return Response.json({jsonrpc:'2.0',id:1,result});
 };
}
test('unconfigured endpoint does not contact RPC',async()=>{const r=await genesisRecord(req,{},()=>assert.fail());assert.equal(r.status,503);assert.equal((await r.json()).state,'not-configured');});
test('pinned custody proof and transfer',async()=>{for(const holder of [4,5]){const r=await genesisRecord(req,env,mock({holder}));assert.equal(r.status,200);const p=await r.json();assert.equal(p.holder,a(holder));assert.equal(p.resident.owner,a(3));assert.equal(p.block,'42');}});
test('wrong chain, parent and reorg fail closed',async()=>{for(const opts of [{chain:'0x1'},{parent:6},{reorg:true}])assert.equal((await genesisRecord(req,env,mock(opts))).status,503);});

import {DatabaseSync} from 'node:sqlite';
import {localStore} from './local-store.mjs';
import {ownershipObservations} from './ownership-observations.mjs';
test('token two uses collection ABI, caches verified evidence and rejects a different binding',async()=>{
 const request=new Request(req.url+'?tokenId=2'),collection={...env,STRATA_GENESIS_CUSTODY_PROFILE:'collection'};
 assert.equal((await genesisRecord(request,env,()=>assert.fail())).status,422);
 assert.equal((await genesisRecord(request,collection,mock({id:2,bound:1}))).status,503);
 const db=new DatabaseSync(':memory:');try{
  localStore(db);const observations=ownershipObservations(db,collection);
  const response=await genesisRecord(request,collection,mock({id:2}),observations);
  assert.equal(response.status,200);assert.equal((await response.json()).resident.tokenId,'2');
  assert.equal((await genesisRecord(request,collection,()=>assert.fail(),observations)).status,200);
 }finally{db.close();}
});
