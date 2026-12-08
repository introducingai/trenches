import test from 'node:test';
import assert from 'node:assert/strict';
import {Interface,keccak256} from 'ethers';
import {readMintBindings} from './mint-bindings.mjs';
import {carrierFor} from './carrier.mjs';
import {CATALOGUE_REVISION} from '../carrier-v1/catalogue.mjs';
const iface=new Interface(['function resident() view returns(address)','function catalogue() view returns(address)','function ownerOf(uint256) view returns(address)','function trenchDesign(uint256) view returns(uint16)','function residentDesign(uint256) view returns(uint16)','function digest(uint8,uint16) view returns(bytes32)']);
const pins={chainId:'31337',mint:'0x'+'1'.repeat(40),resident:'0x'+'2'.repeat(40),catalogue:'0x'+'3'.repeat(40),mintCodeHash:keccak256('0x6000'),residentCodeHash:keccak256('0x6000'),catalogueCodeHash:keccak256('0x6000'),blockHash:'0x'+'4'.repeat(64),approvedArt:{}};
for(const [kind,design,paired] of [['trench',3,3003],['resident',3003,3]]){
 const c=carrierFor({chainId:'31337',collection:kind==='trench'?pins.mint:pins.resident,tokenId:'81',kind,designId:design,pairedCollection:kind==='trench'?pins.resident:pins.mint,pairedTokenId:'81',pairedDesignId:paired,catalogueRevision:CATALOGUE_REVISION,artworkVersion:kind==='trench'?'trench-3':'gen0-v2',state:'0'});
 pins.approvedArt[kind+':'+design]={pngSha256:'0x'+'5'.repeat(64),svgSha256:c.manifest.artworkSha256};
}
const rpc=async(method,params)=>{
 if(method==='eth_chainId')return '0x7a69';if(method.startsWith('eth_getBlock'))return {number:'0xa',hash:pins.blockHash};if(method==='eth_getCode')return '0x6000';
 if(method==='eth_call'){assert.equal(params[1],'0xa');const tx=iface.parseTransaction({data:params[0].data});const value={resident:pins.resident,catalogue:pins.catalogue,ownerOf:'0x'+'6'.repeat(40),trenchDesign:3,residentDesign:3003,digest:'0x'+'5'.repeat(64)}[tx.name];return iface.encodeFunctionResult(tx.name,[value]);}throw Error(method);
};
test('mint handoff reads assigned designs at a pinned block and requires approved artwork correspondence',async()=>{
 const r=await readMintBindings(rpc,pins,'81');assert.equal(r.bindings[0].designId,3);assert.equal(r.bindings[1].designId,3003);assert.equal(r.bindings[0].tokenId,'81');
 await assert.rejects(readMintBindings(rpc,{...pins,approvedArt:{}},'81'),/approved/);
 await assert.rejects(readMintBindings(rpc,{...pins,mintCodeHash:'0x'+'0'.repeat(64)},'81'),/pin/);
 await assert.rejects(readMintBindings(async(m,p)=>m==='eth_getBlockByNumber'?{hash:'0x'+'9'.repeat(64)}:rpc(m,p),pins,'81'),/changed/);
 await assert.rejects(readMintBindings(rpc,{...pins,chainId:'1'},'81'),/chain/);
});
