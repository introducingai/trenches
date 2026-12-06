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
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,4);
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

import {readFileSync} from 'node:fs';
import {ownershipObservations} from './ownership-observations.mjs';
const contract='0x'+'1'.repeat(40), holder='0x'+'2'.repeat(40),buyer='0x'+'3'.repeat(40);
const index={state:'projected',chainId:46630,contract,block:'41',blockHash:'0x'+'a'.repeat(64),assets:[{tokenId:'2',owner:holder}]};
function legacy(record=index){
 const db=new DatabaseSync(':memory:');
 for(const name of ['0000_field_archive','0001_chamber_wall','0002_strata_index'])
  db.exec(readFileSync(new URL('../drizzle/'+name+'.sql',import.meta.url),'utf8'));
 db.exec('PRAGMA user_version=3');
 db.prepare('INSERT INTO strata_ownership_snapshot VALUES (?,?,?,?,?,?)').run(46630,contract,7,'41',index.blockHash,JSON.stringify(record));
 return db;
}
test('v3 upgrade preserves snapshot bytes and revision; transfer, stale write, burn and invalidation reconcile',async()=>{
 const db=legacy();
 try{
  localStore(db);localStore(db);
  const store=localOwnershipStore(db),args=[46630,contract];
  assert.equal(db.prepare('SELECT record FROM strata_ownership_snapshot').get().record,JSON.stringify(index));
  assert.equal(store.discover(...args,holder).assets[0].tokenId,'2');
  const moved={...index,assets:[{tokenId:'2',owner:buyer}]};
  assert.equal(await store.commit(moved,7),true);
  assert.equal(await store.commit(index,7),false);
  await assert.rejects(store.commit({...index,assets:[...index.assets,...index.assets]},8));
  assert.equal((await store.load(...args)).revision,8);
  assert.equal(store.discover(...args,buyer).assets.length,1);
  assert.equal(store.discover(...args,holder).assets.length,0);
  await store.commit({...index,assets:[]},8);
  assert.equal(store.discover(...args,buyer).assets.length,0);
  await store.invalidate(...args,9);
  assert.equal(store.discover(...args,holder).state,'unavailable');
 }finally{db.close();}
});
test('failed legacy backfill rolls schema and data back to version 3',()=>{
 const db=legacy({...index,assets:[...index.assets,...index.assets]});
 try{
  assert.throws(()=>localStore(db));
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,3);
  assert.equal(db.prepare("SELECT count(*) AS n FROM sqlite_master WHERE name='strata_collection'").get().n,0);
  assert.equal(db.prepare('SELECT revision FROM strata_ownership_snapshot').get().revision,7);
 }finally{db.close();}
});
test('shared tip reads and persisted daily limit bound upstream requests',async()=>{
 const db=legacy();try{
  localStore(db);let now=0,calls=0;
  const create=()=>ownershipObservations(db,{STRATA_OWNERSHIP_RPC_DAILY_LIMIT:1},async()=>{calls++;return Response.json({result:'0x2a'});},()=>now);
  const rpc=create().rpcFetch,opts={body:JSON.stringify({method:'eth_blockNumber'})};
  await Promise.all([rpc('rpc',opts),rpc('rpc',opts)]);
  await assert.rejects(create().rpcFetch('rpc',opts),/budget/);
  now=86400000;await rpc('rpc',opts);assert.equal(calls,2);
 }finally{db.close();}
});

import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
test('offline backup restores populated v3 after a successful upgrade',()=>{
 const dir=mkdtempSync(join(tmpdir(),'strata-v2-'));
 try{
  const src=legacy(),live=join(dir,'field.sqlite'),backup=join(dir,'backup.sqlite');
  src.prepare('VACUUM INTO ?').run(live);src.close();
  const db=new DatabaseSync(live);
  db.exec('PRAGMA journal_mode=WAL');
  db.prepare('UPDATE strata_ownership_snapshot SET revision=8').run();
  db.prepare('VACUUM INTO ?').run(backup);
  localStore(db);db.close();
  const old=new DatabaseSync(backup,{readOnly:true});
  assert.equal(old.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
  assert.equal(old.prepare('PRAGMA user_version').get().user_version,3);
  assert.equal(old.prepare('SELECT revision FROM strata_ownership_snapshot').get().revision,8);
  old.close();
 }finally{rmSync(dir,{recursive:true,force:true});}
});
