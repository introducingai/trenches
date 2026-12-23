#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {createHash}=require('node:crypto');
const {createRequire}=require('node:module');
const load=process.env.STRATA_EVM_NODE_MODULES?createRequire(path.resolve(process.env.STRATA_EVM_NODE_MODULES,'../package.json')):require;
const solc=load('solc'),ganache=load('ganache'),{Interface,getBytes,keccak256}=load('ethers');
const sha=b=>createHash('sha256').update(b).digest('hex');
const here=__dirname;
const resolved=(index,defaultName)=>path.resolve(process.argv[index]||path.join(here,defaultName));
const evm=resolved(2,'..');
const entryFile=resolved(3,'../../compute/in-house-entry.json');
const alternativeFile=resolved(4,'../../compute/tradeoff-entry.json');
const outputFile=resolved(5,'fused-evidence.json');
const rootEvidence=JSON.parse(fs.readFileSync(path.join(evm,'evidence.json')));
const first=JSON.parse(fs.readFileSync(entryFile)),second=JSON.parse(fs.readFileSync(alternativeFile));
async function main(){
 const sources=Object.fromEntries([['MotionReaders.sol',path.join(evm,'MotionReaders.sol')],['FusedMotion.sol',path.join(here,'FusedMotion.sol')]].map(([name,file])=>[name,{content:fs.readFileSync(file,'utf8')}]));
 const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{viaIR:true,evmVersion:'shanghai',optimizer:{enabled:true,runs:1},metadata:{appendCBOR:false},outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object']}}}})));
 const errors=result.errors?.filter(e=>e.severity==='error')||[];if(errors.length)throw Error(errors.map(e=>e.formattedMessage).join('\n'));
 const artifacts={...result.contracts['MotionReaders.sol'],...result.contracts['FusedMotion.sol']};
 const chain=ganache.provider({chain:{chainId:1337,hardfork:'shanghai',time:new Date('2020-01-01T00:00:00Z')},miner:{blockGasLimit:30000000,timestampIncrement:1},wallet:{deterministic:true,totalAccounts:1},logging:{quiet:true}});
 const rpc=(method,params=[])=>chain.request({method,params});
 try{
  const [from]=await rpc('eth_accounts');
  const deploy=async(name,payload)=>{
   const code=Buffer.from(artifacts[name].evm.deployedBytecode.object,'hex');
   let runtime=code;
   if(payload) {const trailer=Buffer.alloc(2);trailer.writeUInt16BE(payload.length);runtime=Buffer.concat([code,payload,trailer]);}
   assert(runtime.length<=24576);
   const len=runtime.length.toString(16).padStart(4,'0'), initcode='0x61'+len+'61000f60003961'+len+'6000f3'+runtime.toString('hex');
   const tx=await rpc('eth_sendTransaction',[{from,gas:'0x1c9c380',gasPrice:'0x77359400',data:initcode}]);
   const receipt=await rpc('eth_getTransactionReceipt',[tx]);assert.equal(receipt.status,'0x1');
   const actual=await rpc('eth_getCode',[receipt.contractAddress,'latest']);assert.equal(keccak256(actual),keccak256(runtime));
   return {address:receipt.contractAddress,deployGas:Number(BigInt(receipt.gasUsed)),runtimeBytes:runtime.length,decoderBytes:code.length,packetBytes:payload?.length||0,transaction:tx,runtimeKeccak256:keccak256(runtime),initcode};
  };
  const meter=await deploy('ReadGauge');
  const meterABI=new Interface(artifacts.ReadGauge.abi), readerABI=new Interface(artifacts.S1Reader.abi);
  async function read(address,method,args=[]){
   const data=meterABI.encodeFunctionData('time',[address,readerABI.encodeFunctionData(method,args)]);
   const res=await rpc('eth_call',[{from,to:meter.address,data,gas:'0x1c9c380'},'latest']);
   const [gas,o]=meterABI.decodeFunctionResult('time',res);
   return {gas:Number(gas),bytes:Buffer.from(getBytes(readerABI.decodeFunctionResult(method,o)[0]))};
  }
  const rows=[],portable=[];
  for(const [entry,enc] of [[first,'byte-minimum'],[second,'token-tradeoff']]){
   for(const c of entry.clips){
    const expected=rootEvidence.rows.find(r=>r.clip===c.id&&r.strategy==='challenger');
    for(const decoder of ['S1Reader','FusedMotion']){
     const packet=Buffer.from(c.hex,'hex');
     assert.equal(packet.length*2,c.hex.length);
     assert.deepEqual([...packet.subarray(0,8)],[83,80,1,expected.width,expected.height,expected.frameCount,expected.fps,8]);
     const deployed=await deploy(decoder,packet);
     const pixels=await read(deployed.address,'rgba');assert.equal(sha(pixels.bytes),expected.rgbaSHA256);
     if(enc==='byte-minimum'&&decoder==='FusedMotion'){
      const final=await read(deployed.address,'frame',[expected.frameCount-1]);assert.equal(sha(final.bytes),expected.frameSHA256.at(-1));
      portable.push({clip:c.id,initcode:deployed.initcode,expectedRuntimeKeccak256:deployed.runtimeKeccak256,expectedRGBA256:expected.rgbaSHA256});
     }
     const {initcode,...receipt}=deployed;
     rows.push({clip:c.id,encoder:enc,decoder,...receipt,rgbaSHA256:expected.rgbaSHA256,readGas:pixels.gas});
     console.log(c.id,enc,decoder,deployed.runtimeBytes,deployed.deployGas,pixels.gas);
    }
   }
  }
  const malformed=[
   [0x81], [0xc1,0,0], [0xc1,0,1], [0x42,1], [0x41,2], [0x41,1,0x40,0], [1,0]
  ];
  for(const tail of malformed){
   const bad=await deploy('FusedMotion',Buffer.from([83,80,1,2,1,1,8,2,0,0,0,255,255,255,...tail]));
   await assert.rejects(read(bad.address,'rgba'));
  }
  // Exercise overlapping copies at offsets on either side of the word-write cutoff.
  for(const distance of [1,2,3,4,5,6,7,8,9]){
   const tail=[distance-1,...Array.from({length:distance},(_,i)=>i%2),0xc0|((32-distance)-1),0,distance];
   const deployable=await deploy('FusedMotion',Buffer.from([83,80,1,32,1,1,8,2,9,18,27,36,45,54,...tail]));
   const returned=await read(deployable.address,'rgba');
   const wanted=Array.from({length:32},(_,i)=>((i%distance)%2)?[36,45,54,255]:[9,18,27,255]).flat();
   assert(returned.bytes.equals(Buffer.from(wanted)));
  }
  const totals={};
  for(const row of rows){
   const key=row.encoder+'/'+row.decoder;
   const t=totals[key]||(totals[key]={runtimeBytes:0,deployGas:0,readGas:0,packetBytes:0});
   for(const name of Object.keys(t))t[name]+=row[name];
  }
  const output={schema:'strata.fused-motion.local-evm/1',chain:'Ganache 7.9.2 · Shanghai · ephemeral chain 1337',baseEvidenceSHA256:sha(fs.readFileSync(path.join(evm,'evidence.json'))),
    sourceSHA256:sha(sources['FusedMotion.sol'].content),compiler:solc.version(),totals,rows,
    checks:{comparedPixelBuffers:rows.length,comparedDisplayedFrames:rows.length*12,rejectedMalformed:malformed.length,overlapDistancesTested:[1,2,3,4,5,6,7,8,9]},
    scope:'A second decoder implements the identical S1 playback ABI and compressed grammar. Measured full deployed runtime including the standalone decoder and entire media; actual local contract deployment gas; cold full-clip STATICCALL meter including return-data copying. Local EVM only.'};
  fs.writeFileSync(outputFile,JSON.stringify(output,null,2)+'\n');
  fs.writeFileSync(path.join(path.dirname(outputFile),'fused-deployments.json'),JSON.stringify({schema:'strata.motion.local-evm.initcode/1',strategy:'byte-minimum/fused',hardfork:'shanghai',abi:artifacts.FusedMotion.abi,deployments:portable},null,2)+'\n');
 }finally{await chain.disconnect();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
