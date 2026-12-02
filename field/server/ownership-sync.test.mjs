import {test} from 'node:test';
import assert from 'node:assert/strict';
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
