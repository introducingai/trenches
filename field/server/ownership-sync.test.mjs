import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {localStore} from './local-store.mjs';
import {localOwnershipStore} from './ownership-store.mjs';
import {ownershipService} from './ownership-service.mjs';
import {ownershipHttp, ownershipPath} from './ownership-http.mjs';
import {syncOwnership} from './ownership-sync.mjs';
const a=n=>'0x'+String(n).repeat(40),h=n=>'0x'+String(n).repeat(64),aw=n=>'0x'+a(n).slice(2).padStart(64,'0');
const reg={chainId:46630,address:a(1),deploymentBlock:'10'};
const topic='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const log={address:a(1),blockNumber:'0xa',blockHash:h(2),transactionHash:h(4),logIndex:'0x0',removed:false,data:'0x',topics:[topic,aw(0),aw(3),h(1)]};
function fixture({wrongChain=false,foreign=false,reorg=false,removed=false}={}){
 let endReads=0;
 return async(method,params)=>{
  if(method==='eth_chainId')return wrongChain?'0x1':'0xb626';
  if(method==='eth_blockNumber')return '0x18';
  if(method==='eth_getBlockByNumber')return {number:params[0],hash:params[0]==='0xc'?(reorg&&++endReads>1?h(9):h(3)):h(2)};
  if(method==='eth_getLogs'){assert.equal(params[0].address,reg.address);return params[0].fromBlock==='0xa'?[{...log,address:foreign?a(9):a(1),removed}]:[];}
  assert.fail(method);
 };
}
test('bounded canonical scan produces candidate projection',async()=>{
 const index=await syncOwnership(reg,fixture(),{chunkSize:1});
 assert.equal(index.block,'12');assert.equal(index.assets[0].owner,a(3));assert.equal(index.state,'projected');
});
test('reject wrong chain, foreign logs, removed logs, reorg and scan budget',async()=>{
 for(const opts of [{wrongChain:true},{foreign:true},{removed:true},{reorg:true}])await assert.rejects(()=>syncOwnership(reg,fixture(opts)));
 assert.equal((await syncOwnership(reg,fixture(),{maxBlocks:1})).block,'10');
});

test('incremental catch-up preserves ownership and rejects orphan checkpoint',async()=>{
 const first=await syncOwnership(reg,fixture(),{maxBlocks:1});
 const next=await syncOwnership(reg,fixture(),{previous:first,maxBlocks:1});
 assert.equal(next.block,'11');assert.deepEqual(next.assets,first.assets);
 const last=await syncOwnership(reg,fixture(),{previous:next,maxBlocks:1});
 assert.equal(last.block,'12');assert.deepEqual(last.assets,first.assets);
 assert.equal(await syncOwnership(reg,fixture(),{previous:last}),last);
 await assert.rejects(()=>syncOwnership(reg,fixture(),{previous:{...first,blockHash:h(9)}}),/Checkpoint reorganized/);
});

test('orphaned ownership disappears from HTTP discovery until the next refresh rebuilds SQLite', async () => {
  const db = new DatabaseSync(':memory:');
  try {
    localStore(db);
    const store = localOwnershipStore(db);
    let reorganized = false;
    const original = fixture();
    const rpc = async (method, params) => {
      const result = await original(method, params);
      if (!reorganized) return result;
      if (method === 'eth_getBlockByNumber' && params[0] === '0xc') return {...result, hash:h(8)};
      if (method === 'eth_getLogs') return result.map(entry => ({...entry, topics:[topic,aw(0),aw(7),h(1)]}));
      return result;
    };
    const service = ownershipService({store, registrations:[{...reg,id:'genesis'}], rpcFor:() => rpc});
    const discover = holder => ownershipHttp(new Request('https://field.example' + ownershipPath
      + '?collection=genesis&holder=' + holder), service);
    assert.equal((await service.refresh('genesis')).state, 'updated');
    assert.equal((await (await discover(a(3))).json()).assets.length, 1);
    reorganized = true;
    assert.equal((await service.refresh('genesis')).state, 'rebuild-required');
    const invalidated = await discover(a(3));
    assert.equal(invalidated.status, 503);
    assert.equal((await invalidated.json()).state, 'unavailable');
    const revision = (await store.load(reg.chainId, reg.address)).revision;
    assert.equal((await service.refresh('genesis')).state, 'updated');
    assert.ok((await store.load(reg.chainId, reg.address)).revision > revision);
    assert.deepEqual((await (await discover(a(3))).json()).assets, []);
    assert.equal((await (await discover(a(7))).json()).assets[0].state, 'candidate');
  } finally {
    db.close();
  }
});
