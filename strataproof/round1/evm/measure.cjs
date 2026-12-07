#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const {createRequire} = require('node:module');
const {pathToFileURL} = require('node:url');
const {createHash} = require('node:crypto');
const assert = require('node:assert/strict');

const requireTool = process.env.STRATA_EVM_NODE_MODULES
  ? createRequire(path.join(path.resolve(process.env.STRATA_EVM_NODE_MODULES),'..','package.json'))
  : require;
const solc = requireTool('solc');
const ganache = requireTool('ganache');
const {Interface,getBytes,keccak256} = requireTool('ethers');

const here = __dirname;
const sourcePath = path.join(here,'MotionReaders.sol');
const settings = {evmVersion:'shanghai',optimizer:{enabled:true,runs:1},viaIR:true,metadata:{appendCBOR:false},
  outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object']}}};
const sum = bytes => createHash('sha256').update(bytes).digest('hex');
const compile = () => {
  const result = JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{
    'MotionReaders.sol':{content:fs.readFileSync(sourcePath,'utf8')}
  },settings})));
  const errors = result.errors?.filter(issue=>issue.severity==='error') || [];
  if (errors.length) throw Error(errors.map(x=>x.formattedMessage).join('\n'));
  return result.contracts['MotionReaders.sol'];
};

function deployCode(runtime) {
  const length = runtime.length.toString(16).padStart(4,'0');
  assert(runtime.length <= 24576, 'runtime exceeds EIP-170');
  return '0x61'+length+'61000f60003961'+length+'6000f3'+runtime.toString('hex');
}

function makePacket(header, pixels, format) {
  const h=Buffer.from(header);
  if (format==='raw') {
    h[1]=0x52;
    return Buffer.concat([h,pixels]);
  }
  h[1]=0x42;
  const body=Buffer.alloc(Math.ceil(3*pixels.length/8));
  for (let i=0;i<pixels.length;i++) {
    const bit=3*i, off=bit>>3, shift=13-(bit&7);
    const word = pixels[i] << shift;
    body[off] |= word>>8;
    if (off+1<body.length) body[off+1] |= word&255;
  }
  return Buffer.concat([h,body]);
}
function expectedRGBA(pixels, palette) {
  const rgba=Buffer.alloc(pixels.length*4);
  for(let i=0;i<pixels.length;i++) {
    const rgb=pixels[i]*3;
    assert(rgb+2<palette.length);
    rgba[i*4]=palette[rgb]; rgba[i*4+1]=palette[rgb+1]; rgba[i*4+2]=palette[rgb+2]; rgba[i*4+3]=255;
  }
  return rgba;
}
async function main() {
  const sciencePath=path.resolve(process.argv[2] || path.join(here,'../science/round-one.mjs'));
  const science=await import(pathToFileURL(sciencePath));
  const outputPath=path.resolve(process.argv[3] || path.join(here,'evidence.json'));
  const challengerPath=path.resolve(process.argv[4] || path.join(here,'../compute/in-house-entry.json'));
  const challenger=JSON.parse(fs.readFileSync(challengerPath,'utf8'));
  const challengerReceipt=await science.verifyEntry(challenger);
  const contracts=compile();
  const provider=ganache.provider({chain:{chainId:1337,hardfork:'shanghai',time:new Date('2020-01-01T00:00:00Z')},
    miner:{blockGasLimit:30000000,timestampIncrement:1},wallet:{deterministic:true,totalAccounts:1},logging:{quiet:true}});
  const request=(method,params=[]) => provider.request({method,params});
  try {
    const [from]=await request('eth_accounts');
    async function deploy(runtime) {
      const init=deployCode(runtime);
      const tx=await request('eth_sendTransaction',[{from,data:init,gas:'0x1c9c380',gasPrice:'0x77359400'}]);
      const receipt=await request('eth_getTransactionReceipt',[tx]);
      assert.equal(receipt.status,'0x1');
      const stored=getBytes(await request('eth_getCode',[receipt.contractAddress,'latest']));
      assert(Buffer.from(stored).equals(runtime),'deployed runtime differs');
      return {address:receipt.contractAddress,transaction:tx,deployGas:Number(BigInt(receipt.gasUsed)),
        initBytes:getBytes(init).length,initCalldataGas:[...getBytes(init)].reduce((g,b)=>g+(b===0?4:16),0)};
    }
    const bytesFor=name => Buffer.from(contracts[name].evm.deployedBytecode.object,'hex');
    const gauge=await deploy(bytesFor('ReadGauge'));
    const gaugeABI=new Interface(contracts.ReadGauge.abi);
    async function call(to,data) {
      return request('eth_call',[{from,to,data,gas:'0x1c9c380'},'latest']);
    }
    async function observe(address,abi,method,args=[]) {
      const query=abi.encodeFunctionData(method,args);
      const response=await call(gauge.address,gaugeABI.encodeFunctionData('time',[address,query]));
      const [used,output]=gaugeABI.decodeFunctionResult('time',response);
      return {gas:Number(used),bytes:Buffer.from(getBytes(abi.decodeFunctionResult(method,output)[0]))};
    }
    const clips=science.roundOneSpec.clips;
    const rows=[];
    const offlineDeployments={search:[],challenger:[]};
    const strategyNames=['raw','packed3','literal','starter','search','challenger'];
    let lastS1;
    for(const clip of clips) {
      const id=typeof clip==='string'?clip:clip.id;
      const pixels=Buffer.from(science.fixtureFrames(id));
      const starter=Buffer.from(science.encodeClip(id,'starter'));
      assert(starter.subarray(0,3).equals(Buffer.from([0x53,0x50,1])));
      const [width,height,frameCount,fps,paletteCount]=starter.subarray(3,8);
      assert.deepEqual([width,height,frameCount,fps],[science.roundOneSpec.width,science.roundOneSpec.height,science.roundOneSpec.frameCount,science.roundOneSpec.fps]);
      assert.equal(paletteCount,8);
      assert.equal(pixels.length,width*height*frameCount);
      const header=starter.subarray(0,8+3*paletteCount);
      const rgba=expectedRGBA(pixels,header.subarray(8));
      assert.equal(sum(rgba),clip.rgbaSha256,'frozen corpus mismatch');
      const frameBytes=width*height*4;
      const frameDigests=Array.from({length:frameCount},(_,i)=>sum(rgba.subarray(i*frameBytes,(i+1)*frameBytes)));
      const strategies=[
        ['raw','RawReader',makePacket(header,pixels,'raw')],
        ['packed3','PackedReader',makePacket(header,pixels,'packed3')],
        ['literal','S1Reader',Buffer.from(science.encodeClip(id,'literal'))],
        ['starter','S1Reader',starter],
        ['search','S1Reader',Buffer.from(science.encodeClip(id,'search'))],
        ['challenger','S1Reader',Buffer.from(challenger.clips.find(clip => clip.id===id).hex,'hex')]
      ];
      for(const [strategy,reader,packet] of strategies) {
        const begin=Date.now();
        const decoder=bytesFor(reader);
        const trailer=Buffer.alloc(2); trailer.writeUInt16BE(packet.length);
        const runtime=Buffer.concat([decoder,packet,trailer]);
        const deployment=await deploy(runtime);
        const abi=new Interface(contracts[reader].abi);
        const gotPacket=abi.decodeFunctionResult('packet',await call(deployment.address,abi.encodeFunctionData('packet',[])))[0];
        assert(Buffer.from(getBytes(gotPacket)).equals(packet));
        const output=await observe(deployment.address,abi,'rgba');
        assert(output.bytes.equals(rgba),id+'/'+strategy+' RGBA output differs');
        rows.push({clip:id,width,height,frameCount,fps,strategy,reader,decoderBytes:decoder.length,
          packetBytes:packet.length,metadataAndPaletteBytes:header.length,trailerBytes:2,runtimeBytes:runtime.length,
          runtimeKeccak256:keccak256(runtime),packetSHA256:sum(packet),...deployment,
          readGas:output.gas,rgbaSHA256:sum(output.bytes),frameSHA256:frameDigests});
        if(Object.hasOwn(offlineDeployments,strategy)) {
          lastS1={...deployment,abi,rgba,frameBytes,frameCount};
          offlineDeployments[strategy].push({clip:id,initcode:deployCode(runtime),expectedRuntimeKeccak256:keccak256(runtime),expectedRGBA256:sum(rgba)});
        }
        console.log(id,strategy,'runtime',runtime.length,'deployment gas',deployment.deployGas,'read gauge',output.gas,'elapsed ms',Date.now()-begin);
      }
    }
    const final=await observe(lastS1.address,lastS1.abi,'frame',[lastS1.frameCount-1]);
    assert(final.bytes.equals(lastS1.rgba.subarray(-lastS1.frameBytes)),'single frame differs');
    await assert.rejects(call(lastS1.address,lastS1.abi.encodeFunctionData('frame',[lastS1.frameCount])));
    const totals={};
    for(const strategy of strategyNames) {
      const group=rows.filter(row=>row.strategy===strategy);
      totals[strategy]=Object.fromEntries(['decoderBytes','packetBytes','trailerBytes','runtimeBytes','deployGas','readGas','initBytes'].map(
        field=>[field,group.reduce((total,row)=>total+row[field],0)]));
    }
    // Reject malformed, out-of-profile and incomplete packets on the EVM reader itself.
    const s1=bytesFor('S1Reader'), abi=new Interface(contracts.S1Reader.abi);
    const header=Buffer.from([83,80,1,2,1,1,8,2,0,0,0,255,255,255]);
    const invalid=[
      [0x81],                 // previous-frame copy before the initial frame
      [0xc1,0,0],             // zero LZ distance
      [0xc1,0,1],             // LZ distance outside the prior output
      [0x42,1],               // three repetitions cross a two-pixel frame
      [0x41,2],               // color index outside the palette
      [0x41,1,0x40,0],        // trailing instruction
      [1,0]                   // truncated literal payload
    ];
    for (const tail of invalid) {
      const packet=Buffer.concat([header,Buffer.from(tail)]), trailer=Buffer.alloc(2);
      trailer.writeUInt16BE(packet.length);
      const deployed=await deploy(Buffer.concat([s1,packet,trailer]));
      await assert.rejects(call(deployed.address,abi.encodeFunctionData('rgba',[])));
    }
    const evidence={
      schema:'strata.motion.local-evm/1',execution:'ephemeral local EVM; no public-chain transactions',
      chain:{engine:'ganache',version:requireTool('ganache/package.json').version,chainId:1337,hardfork:'shanghai'},
      compiler:{version:solc.version(),evmVersion:settings.evmVersion,optimizerRuns:1,viaIR:true,cbor:false,sourceSHA256:sum(fs.readFileSync(sourcePath))},
      scoring:{storage:'Every clip and strategy is one independently usable contract. Runtime bytes include complete decoder, entire media packet with dimensions, timing and RGB palette, and two-byte packet-length suffix. No contract storage slots, dictionaries or shared renderer addresses.',
        deployment:'Gas actually used by a local contract creation transaction, including initcode calldata, initialization, and code deposit. Initcode is the final runtime plus a 15-byte copy/return constructor. Local transaction IDs have no public explorer.',
        read:'Observed local gasleft difference around a cold staticcall to rgba(), including call overhead and ABI returndata copying in the independent gauge. Each full clip is decoded once. The measuring gauge has no role in playback. eth_call did not spend funds.',
        output:'Each canonical displayed frame is reproduced entirely from the deployed bytecode. Readers return ordered raw RGBA frames. The packet supplies timing, dimensions and palette. A device still presents the returned pixels; this is a small silent indexed animation, not a browser video container.'},
      clipCount:clips.length,corpusSha256:science.roundOneSpec.corpusSha256,challengerReceiptSha256:challengerReceipt.entrySha256,totals,rows,
      checks:{allPacketRoundTrips:true,allFullRGBAEqual:true,checkedFramesPerStrategy:clips.reduce((n,clip,i)=>n+rows[i*strategyNames.length].frameCount,0),lastFrameRandomAccess:true,outOfRangeReverted:true,invalidS1PacketsRejected:invalid.length}
    };
    fs.writeFileSync(outputPath,JSON.stringify(evidence,null,2)+'\n');
    for (const [strategy,deployments] of Object.entries(offlineDeployments)) {
      fs.writeFileSync(path.join(path.dirname(outputPath),strategy+'-deployments.json'),JSON.stringify({
        schema:'strata.motion.local-evm.initcode/1',strategy,hardfork:'shanghai',abi:contracts.S1Reader.abi,
        description:'Self-contained test fixture. Each initcode creates one read-only media reader with its animation bytes in its runtime. No funds or wallets are required to replay on a local EVM.',
        deployments},null,2)+'\n');
    }
  } finally { await provider.disconnect(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
