#!/usr/bin/env node
'use strict';

const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const {createRequire}=require('node:module');
const {createHash}=require('node:crypto');
const load=process.env.STRATA_EVM_NODE_MODULES
  ? createRequire(path.join(path.resolve(process.env.STRATA_EVM_NODE_MODULES),'..','package.json'))
  : require;
const ganache=load('ganache');
const {Interface,keccak256,getBytes}=load('ethers');

async function main() {
  const archive=JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname,'challenger-deployments.json'),'utf8'));
  assert.equal(archive.schema,'strata.motion.local-evm.initcode/1');
  const abi=new Interface(archive.abi);
  const chain=ganache.provider({chain:{chainId:1337,hardfork:'shanghai'},wallet:{deterministic:true,totalAccounts:1},logging:{quiet:true}});
  const api=(method,params=[])=>chain.request({method,params});
  try {
    const [from]=await api('eth_accounts');
    for (const clip of archive.deployments) {
      const hash=await api('eth_sendTransaction',[{from,data:clip.initcode,gas:'0x1c9c380'}]);
      const receipt=await api('eth_getTransactionReceipt',[hash]);
      assert.equal(receipt.status,'0x1');
      const address=receipt.contractAddress;
      assert.equal(keccak256(await api('eth_getCode',[address,'latest'])),clip.expectedRuntimeKeccak256);
      const read=async method=>{
        const output=await api('eth_call',[{to:address,data:abi.encodeFunctionData(method),gas:'0x1c9c380'},'latest']);
        return Buffer.from(getBytes(abi.decodeFunctionResult(method,output)[0]));
      };
      const packet=await read('packet');
      const rgba=await read('rgba');
      const [width,height,frames,fps]=packet.subarray(3,7);
      assert.equal(rgba.length,width*height*4*frames);
      assert.equal(createHash('sha256').update(rgba).digest('hex'),clip.expectedRGBA256);
      console.log(clip.clip,width+'×'+height,frames+' frames',fps+' fps',rgba.length+' RGBA bytes',clip.expectedRGBA256);
    }
  } finally { await chain.disconnect(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
