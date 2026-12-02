import {test} from 'node:test';
import assert from 'node:assert/strict';
import {projectOwnership,discoverCandidates} from './ownership-index.mjs';
const a=n=>'0x'+String(n).repeat(40),h=n=>'0x'+String(n).repeat(64);
const registration={chainId:46630,address:a(1),deploymentBlock:'10'};
const snapshot={chainId:46630,block:'12',blockHash:h(3),complete:true};
const event=(block,logIndex,tokenId,from,to)=>({chainId:46630,contract:a(1),block,logIndex,tokenId,from:a(from),to:a(to),transactionHash:h(4),blockHash:h(block===12?3:2),removed:false});
const mint=event(10,0,'9007199254740993',0,2),sale=event(11,0,mint.tokenId,2,3),burn=event(12,0,mint.tokenId,3,0);
test('ordered projection preserves large IDs and updates candidates',()=>{
 const index=projectOwnership(registration,snapshot,[sale,mint]);
 assert.equal(discoverCandidates(index,a(2)).length,0);
 assert.equal(discoverCandidates(index,a(3))[0].tokenId,mint.tokenId);
 assert.equal(discoverCandidates(index,a(3))[0].state,'candidate');
 assert.equal(projectOwnership(registration,snapshot,[burn,mint,sale]).assets.length,0);
});
test('reject incomplete, duplicate, removed, foreign and inconsistent logs',()=>{
 assert.throws(()=>projectOwnership(registration,{...snapshot,complete:false},[mint]));
 for(const events of [[sale],[mint,mint],[{...mint,removed:true}],[{...mint,chainId:4663}],[mint,sale,{...burn,blockHash:h(9)}]])assert.throws(()=>projectOwnership(registration,snapshot,events));
});
