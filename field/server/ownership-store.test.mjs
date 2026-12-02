import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {localStore} from './local-store.mjs';
import {localOwnershipStore} from './ownership-store.mjs';
test('isolated migration preserves existing archive and guards stale writers',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  const field=localStore(db);
  await field.load({sentinel:true});
  const store=localOwnershipStore(db);
  const index={state:'projected',chainId:46630,contract:'0x'+'1'.repeat(40),block:'42',blockHash:'0x'+'a'.repeat(64),assets:[]};
  assert.equal(await store.load(index.chainId,index.contract),null);
  assert.equal(await store.commit(index),true);
  assert.equal(await store.commit(index),false);
  assert.equal(await store.commit({...index,block:'43'},1),true);
  assert.equal(await store.commit(index,1),false);
  assert.equal((await store.load(index.chainId,index.contract)).index.block,'43');
  assert.deepEqual((await field.load({})).state,{sentinel:true});
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,3);
 }finally{db.close();}
});

test('rejects inconsistent persisted checkpoint columns',async()=>{
 const db=new DatabaseSync(':memory:');
 try{
  await localStore(db).load({});
  const store=localOwnershipStore(db);
  const index={state:'projected',chainId:46630,contract:'0x'+'1'.repeat(40),block:'42',blockHash:'0x'+'a'.repeat(64),assets:[]};
  assert.equal(await store.commit(index),true);
  db.prepare('UPDATE strata_ownership_snapshot SET block_height=?').run('43');
  await assert.rejects(()=>store.load(index.chainId,index.contract),/Checkpoint column mismatch/);
 }finally{db.close();}
});
