'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {createRequire} = require('node:module');
const assert = require('node:assert/strict');
const deps = process.env.STRATA_EVM_NODE_MODULES
  ? createRequire(path.join(path.resolve(process.env.STRATA_EVM_NODE_MODULES),'..','package.json')) : require;
const ganache = deps('ganache'), solc = deps('solc');
const {Interface, id, keccak256, getBytes} = deps('ethers');
const sha = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const here=__dirname;
const read = name => fs.readFileSync(path.join(here,name),'utf8');

function compile() {
  const sources={};
  for(const name of ['MediaAdapter.sol','DemoFixture.sol']) sources[name]={content:read(name)};
  const out=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{
    optimizer:{enabled:true,runs:1},viaIR:true,evmVersion:'shanghai',metadata:{appendCBOR:false},
    outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}
  }}),{import:target=>{
    if(!target.startsWith('@openzeppelin/contracts/')) return {error:'Unsupported external source'};
    return {contents:fs.readFileSync(deps.resolve(target),'utf8')};
  }}));
  const errors=out.errors?.filter(e=>e.severity==='error') || [];
  if(errors.length) throw Error(errors.map(e=>e.formattedMessage).join('\n'));
  return Object.assign({},out.contracts['MediaAdapter.sol'],out.contracts['DemoFixture.sol']);
}

async function verify() {
  const sourceFile=path.resolve(process.argv[2]||path.join(here,'../evm/challenger-deployments.json'));
  const scienceFile=path.resolve(process.argv[3]||path.join(here,'../science/round-one.mjs'));
  const work=JSON.parse(fs.readFileSync(sourceFile,'utf8'));
  const {roundOneSpec,rgbaFrames,fixtureFrames}=await import(require('node:url').pathToFileURL(scienceFile));
  assert.equal(work.deployments.length,3);
  const compiled=compile();
  const provider=ganache.provider({chain:{chainId:1337,hardfork:'shanghai',time:new Date('2020-01-01T00:00:00Z')},
    wallet:{deterministic:true,totalAccounts:2},miner:{blockGasLimit:30000000,timestampIncrement:1},logging:{quiet:true}});
  const req=(method,params=[])=>provider.request({method,params});
  try {
    const [issuer,collector]=await req('eth_accounts');
    const tx=async(data,to,from=issuer)=>{
      const hash=await req('eth_sendTransaction',[{from,data,...(to?{to}:{}),gas:'0x1c9c380',gasPrice:'0x77359400'}]);
      const r=await req('eth_getTransactionReceipt',[hash]);
      assert.equal(r.status,'0x1'); return r;
    };
    const call=(to,data,from=collector)=>req('eth_call',[{from,to,data,gas:'0x1c9c380'},'latest']);
    const deploy=async(name,args=[])=>{
      const contract=compiled[name],abi=new Interface(contract.abi);
      const data='0x'+contract.evm.bytecode.object+abi.encodeDeploy(args).slice(2);
      const r=await tx(data);
      return {abi,address:r.contractAddress,deployGas:Number(BigInt(r.gasUsed))};
    };
    const view=async(instance,method,args=[])=>instance.abi.decodeFunctionResult(method,
      await call(instance.address,instance.abi.encodeFunctionData(method,args)));
    const used=r=>Number(BigInt(r.gasUsed));
    const readers=[];
    for(const artifact of work.deployments) {
      const receipt=await tx(artifact.initcode);
      const runtime=await req('eth_getCode',[receipt.contractAddress,'latest']);
      assert.equal(keccak256(runtime),artifact.expectedRuntimeKeccak256);
      readers.push({address:receipt.contractAddress,abi:new Interface(work.abi),deployGas:used(receipt),artifact});
    }
    const edition=await deploy('ResearchEdition'), meter=await deploy('AccessMeter');
    const ids=[7001,7002,7003];
    const references=readers.map(r=>[r.address,r.artifact.expectedRuntimeKeccak256,'0x'+r.artifact.expectedRGBA256]);
    const adapter=await deploy('MediaAdapter',[edition.address,ids,references]);
    const sourceId=id('strataMediaResolver()').slice(0,10),resolverId=id('mediaOf(address,uint256)').slice(0,10);
    assert.equal((await view(edition,'supportsInterface',['0x80ac58cd']))[0],true);
    assert.equal((await view(edition,'supportsInterface',[sourceId]))[0],true);
    assert.equal((await view(adapter,'supportsInterface',[resolverId]))[0],true);
    await assert.rejects(view(adapter,'mediaOf',[edition.address,7001]));
    const endorse=edition.abi.encodeFunctionData('endorseOnce',[adapter.address]);
    await assert.rejects(call(edition.address,endorse,collector));
    const endorsed=await tx(endorse,edition.address);
    assert.equal((await view(edition,'strataMediaResolver'))[0].toLowerCase(),adapter.address);
    await assert.rejects(call(edition.address,endorse,issuer));
    await assert.rejects(view(adapter,'mediaOf',[collector,7001]));
    await assert.rejects(view(adapter,'mediaOf',[edition.address,9999]));
    const observe=async(instance,method,args)=>{
      const [gas,encoded]=await view(meter,'observe',[instance.address,instance.abi.encodeFunctionData(method,args)]);
      return {gas:Number(gas),result:instance.abi.decodeFunctionResult(method,encoded)};
    };
    const rows=[];
    for(const [index,tokenId] of ids.entries()){
      const reader=readers[index],clip=roundOneSpec.clips[index];
      const discovery=await observe(adapter,'mediaOf',[edition.address,tokenId]);
      const [profile,target,hash,rgbaHash]=discovery.result;
      assert.equal(profile,id('strata.motion.s1.indexed/1'));
      assert.equal(target.toLowerCase(),reader.address); assert.equal(hash,reader.artifact.expectedRuntimeKeccak256);
      assert.equal(rgbaHash,'0x'+clip.rgbaSha256);
      const packed=Buffer.from(getBytes((await view(reader,'packet'))[0]));
      assert.deepEqual([...packed.subarray(3,7)],[32,24,12,8]);
      const direct=await observe(reader,'rgba',[]);
      const resolved=await observe(adapter,'rgbaOf',[edition.address,tokenId]);
      const pixels=Buffer.from(getBytes(resolved.result[0]));
      assert.equal(resolved.result[0],direct.result[0]); assert.equal(sha(pixels),clip.rgbaSha256);
      assert.deepEqual(pixels,Buffer.from(rgbaFrames(fixtureFrames(clip.id),Buffer.from(clip.colors.join(''),'hex'))));
      rows.push({tokenId,clip:clip.id,reader:reader.address,runtimeKeccak256:hash,rgbaSHA256:sha(pixels),
        frames:packed[5],width:packed[3],height:packed[4],fps:packed[6],rgbaBytes:pixels.length,
        mediaOfGas:discovery.gas,directReadGas:direct.gas,checkedAdapterReadGas:resolved.gas,
        adapterReadOverheadGas:resolved.gas-direct.gas});
    }
    await assert.rejects(call(edition.address,edition.abi.encodeFunctionData('transferFrom',[issuer,collector,7001]),adapter.address));
    await tx(edition.abi.encodeFunctionData('transferFrom',[issuer,collector,7001]),edition.address);
    assert.equal((await view(edition,'ownerOf',[7001]))[0].toLowerCase(),collector);
    assert.equal((await view(adapter,'mediaOf',[edition.address,7001]))[2],readers[0].artifact.expectedRuntimeKeccak256);
    const result={schema:'strata.motion.token-adapter.local-evm/1',execution:'disposable Ganache Shanghai chain, chain ID 1337; all addresses are local only',
      compiler:solc.version(),oz:deps('@openzeppelin/contracts/package.json').version,compilerTarget:'shanghai; viaIR; optimization 1; no metadata',
      corpusSha256:roundOneSpec.corpusSha256,profile:id('strata.motion.s1.indexed/1'),interfaces:{sourceId,resolverId},
      sourceSHA256:sha(read('MediaAdapter.sol')),assetInitcodeFileSHA256:sha(fs.readFileSync(sourceFile)),
      localCollection:edition.address,adapter:adapter.address,adapterRuntimeBytes:getBytes(await req('eth_getCode',[adapter.address,'latest'])).length,
      adapterDeployGas:adapter.deployGas,singleCollectionEndorsementGas:used(endorsed),testEditionWithThreeMintsDeployGas:edition.deployGas,
      threeReaderDeployGas:readers.reduce((sum,r)=>sum+r.deployGas,0),rows,
      checks:{genuineERC721:true,sourceAndResolverERC165:true,issuerOptIn:true,wrongCollectionAndUnknownIdRejected:true,
        transferWithoutAuthorizationRejected:true,regularTransferPreservesMedia:true,independentFullRgbaMatch:true},
      gasMeasurement:'Individual read gas is a cold staticcall from the measurement harness including call and returndata copy. Full read checks the frozen SHA-256 in the adapter. Adapter and issuer deployment/endorsement gas are separate from reader deployment.'};
    const output=process.argv[4]||path.join(here,'evidence.json');
    fs.writeFileSync(output,JSON.stringify(result,null,2)+'\n');
    console.log('Validated 3 ERC-721 media references and 36 full RGBA frames. Adapter gas',adapter.deployGas,'lookup gas',rows.map(r=>r.mediaOfGas),'endorsement',used(endorsed));
  } finally {await provider.disconnect();}
}
verify().catch(e=>{console.error(e);process.exitCode=1;});
