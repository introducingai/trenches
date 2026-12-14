// Prepare one unsigned transaction for an operator's own HyperEVM wallet (testnet 998 or mainnet 999).
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {pathToFileURL} from 'node:url';
import {AbiCoder,Contract,ContractFactory,JsonRpcProvider,ZeroAddress,getAddress,id,keccak256,sha256} from 'ethers';
import {compileLaunch} from './compile.mjs';
import {STUDIO_BIG_BLOCK_ACTIONS,assertBigBlocksEnabled,needsBigBlocks,resolveNetwork} from './networks.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';

const bytesAt=(dir,file)=>readFile(resolve(dir,file));
const rawPublicKey=async(base,file)=>{
  const key=await bytesAt(base,file);
  assert.equal(key.length,1952,'Expected a 1952-byte raw ML-DSA-65 public key');
  return key;
};
const date=value=>{const t=Date.parse(value);assert(Number.isFinite(t)&&/Z$/.test(value),'Expected UTC ISO datetime ending in Z');return Math.floor(t/1000)};
const uint=value=>{assert(/^\d+$/.test(String(value)),'Expected unsigned integer');return BigInt(value)};

const coder=AbiCoder.defaultAbiCoder();
async function reviewedManifest(base,config){
  const path=resolve(base,config.artManifest);
  const {samples}=JSON.parse(await readFile(path,'utf8'));
  assert(Array.isArray(samples)&&samples.length>0,'Empty art manifest');
  const seen=[new Set(),new Set()];
  let digest=id('trenches/png-catalogue/1');
  const records=[];
  for(const sample of samples){
    const kind=['trench','resident'].indexOf(sample.kind);
    assert(kind>=0&&Number.isSafeInteger(sample.design)&&sample.design>0&&sample.design<=65535&&!seen[kind].has(sample.design),'Invalid manifest design');
    seen[kind].add(sample.design);
    const bytes=await bytesAt(dirname(path),sample.file);
    assert.equal(sha256(bytes),'0x'+sample.pngSha256);
    assert.equal(bytes.length,sample.bytes);
    digest=keccak256(coder.encode(['bytes32','uint8','uint16','uint32','bytes32'],[digest,kind,sample.design,sample.bytes,sha256(bytes)]));
    records.push({sample,kind,bytes});
  }
  assert.equal(seen[0].size,seen[1].size,'Cabinets differ in size');
  return {records,digest,size:seen[0].size};
}
export async function prepare(config,base,action,arg,provider){
  const network=resolveNetwork(config);
  const [{chainId:connected},registryRuntime,block]=await Promise.all([provider.getNetwork(),provider.getCode(registry),provider.getBlock('latest')]);
  assert.equal(connected,network.chainId,`Connected chain ${connected} does not match configured ${network.name} (${network.chainId})`);
  assert.equal(keccak256(registryRuntime),keccak256(registryCode),'Unexpected ERC-6551 registry code');
  const payer=getAddress(config.payer);
  assert.notEqual(payer,ZeroAddress);
  // Fail early when a studio deploy/upload step runs from a deployer still on small blocks (2-3M gas).
  let bigBlocksChecked=false;
  if(STUDIO_BIG_BLOCK_ACTIONS.has(action)){
    await assertBigBlocksEnabled(provider,payer,network,action);
    bigBlocksChecked=true;
  }
  const compiled=compileLaunch();
  let tx,description;
  if(action==='desk'){
    assert(!config.desk,'Desk implementation already configured');
    tx=await new ContractFactory(compiled.desk.abi,compiled.desk.bytecode).getDeployTransaction();
    description='Deploy the Trench account implementation (owner calls plus scoped agent mandates; requires HyperEVM big blocks)';
  }else if(action==='revisions'){
    assert(!config.revisions,'Revision book already configured');
    const steward=getAddress(config.revisionSteward);
    assert.notEqual(steward,ZeroAddress);
    tx=await new ContractFactory(compiled.revisions.abi,compiled.revisions.bytecode).getDeployTransaction(steward);
    description='Deploy the append-only revision book stewarded by '+steward+' (requires HyperEVM big blocks)';
  }else if(action==='catalogue'){
    assert(!config.catalogue,'Catalogue address already configured');
    tx=await new ContractFactory(compiled.catalogue.abi,compiled.catalogue.bytecode).getDeployTransaction();
    description='Deploy empty PNG catalogue (requires HyperEVM big blocks)';
  }else{
    const cabinet=new Contract(getAddress(config.catalogue),compiled.catalogue.abi,provider);
    assert.equal(keccak256(await provider.getCode(cabinet.target)),keccak256(compiled.catalogue.runtime),'Catalogue implementation mismatch');
    if(action==='next-art'){
      assert.equal(await cabinet.curator(),payer,'Only the original catalogue curator can upload');
      assert.equal(await cabinet.frozen(),false,'Catalogue already sealed');
      const manifest=await reviewedManifest(base,config);
      for(const {sample,kind,bytes} of manifest.records){
        const digest=await cabinet.digest(kind,sample.design);
        if(digest!=='0x'+'00'.repeat(32)){assert.equal(digest,sha256(bytes),'Uploaded design mismatch');continue}
        const pages=[];
        for(let at=0;at<bytes.length;at+=16000){
          const chunk=bytes.subarray(at,at+16000);
          const page=await cabinet.pageByDigest(sha256(chunk));
          if(page===ZeroAddress){
            tx=await cabinet.addPage.populateTransaction(chunk);
            description='Store '+sample.file+' page at byte '+at+' (requires HyperEVM big blocks)';
            break;
          }
          pages.push(page);
        }
        if(!tx){tx=await cabinet.addDesign.populateTransaction(kind,sample.design,pages);description='Register '+sample.file+' (studio upload step; big blocks enabled)'}
        break;
      }
      if(!tx){
        assert.equal(Number(await cabinet.size()),manifest.size,'Unexpected artwork already registered');
        assert.equal(await cabinet.catalogueHash(),manifest.digest,'Uploaded order differs from the reviewed manifest');
        return {network:network.key,chainId:String(network.chainId),currency:network.currency.symbol,description:'Manifest complete. Independently review both cabinets, then explicitly seal.',catalogueHash:await cabinet.catalogueHash()};
      }
    }else if(action==='seal'){
      assert.equal(await cabinet.curator(),payer);
      assert.equal((await reviewedManifest(base,config)).digest,config.approvedCatalogueHash,'Local manifest digest changed');
      assert.equal(await cabinet.catalogueHash(),config.approvedCatalogueHash,'Approve and pin the reviewed cabinet hash first');
      tx=await cabinet.seal.populateTransaction(); description='Seal reviewed art cabinet';
    }else if(action==='press'){
      assert(!config.press,'Press address already configured');
      assert(await cabinet.frozen(),'Catalogue must be sealed');
      assert.equal(await cabinet.catalogueHash(),config.approvedCatalogueHash);
      const rights=await bytesAt(base,config.rightsFile);
      assert.equal(sha256(rights),config.approvedRightsSha256,'Rights file differs from the approved digest');
      assert(rights.length>0&&rights.length<=2048);
      const close=date(config.closesAt),refund=date(config.refundAt);
      assert(close>block.timestamp&&refund>close+302,'Review future sale and refund times');
      const desk=getAddress(config.desk), revisions=getAddress(config.revisions);
      assert.equal(keccak256(await provider.getCode(desk)),keccak256(compiled.desk.runtime),'Desk implementation mismatch');
      assert.equal((await new Contract(revisions,compiled.revisions.abi,provider).steward()),getAddress(config.revisionSteward),'Revision steward mismatch');
      tx=await new ContractFactory(compiled.press.abi,compiled.press.bytecode)
        .getDeployTransaction(cabinet.target,rights,uint(config.priceWei),getAddress(config.treasury),close,refund,desk,revisions);
      description='Deploy The Trenches public mint with the reviewed settings (requires HyperEVM big blocks)';
    }else{
      const press=new Contract(getAddress(config.press),compiled.press.abi,provider);
      const runtimeHash=keccak256(await provider.getCode(press.target));
      assert.equal(runtimeHash,config.approvedPressRuntimeHash,'Verify the deployed press against its constructor transaction and pin its runtime hash first');
      assert.equal(await press.catalogue(),cabinet.target);
      if(action==='reserve'){
        const value=await press.price();
        if(arg===undefined){
          tx=await press['reserve()'].populateTransaction({value});
          description='Reserve for the paying wallet (value in HYPE)';
        }else{
          tx=await press['reserve(bytes)'].populateTransaction(await rawPublicKey(base,arg),{value});
          description='Reserve and commit the paying wallet’s public key (value in HYPE)';
        }
      }else if(action==='reveal'){
        const receipt=JSON.parse(await readFile(resolve(base,arg),'utf8'));
        assert.equal(BigInt(receipt.round),await press.targetRound(),'Wrong evmnet round');
        const signature='0x'+receipt.signature.replace(/^0x/,'');
        assert.equal(sha256(signature),'0x'+receipt.randomness.replace(/^0x/,''));
        tx=await press.reveal.populateTransaction(signature);description='Authenticate the committed drand round';
      }else if(action==='assign'||action==='mint'){
        tx=await press[action].populateTransaction(uint(arg));description=action==='assign'?'Assign up to '+arg+' paid seats':'Mint seat '+arg+' to its reserved receiver';
      }else if(action==='refund'||action==='nominate'||action==='accept'||action==='enroll'){
        const {seat,recipient,keyFile}=JSON.parse(await readFile(resolve(base,arg),'utf8'));
        if(action==='refund'){tx=await press.refund.populateTransaction(uint(seat),getAddress(recipient));description='Refund original reservation to chosen receiver'}
        if(action==='nominate'){tx=await press.nominateDelivery.populateTransaction(uint(seat),getAddress(recipient));description='Nominate alternative delivery wallet'}
        if(action==='accept'){
          if(keyFile===undefined){
            tx=await press['acceptDelivery(uint256)'].populateTransaction(uint(seat));
            description='Accept delivery for the nominated wallet';
          }else{
            tx=await press['acceptDelivery(uint256,bytes)'].populateTransaction(uint(seat),await rawPublicKey(base,keyFile));
            description='Accept delivery and commit the nominee’s public key';
          }
        }
        if(action==='enroll'){
          assert(keyFile,'Set keyFile to the current holder’s raw public key');
          tx=await press.enrollCurrentKey.populateTransaction(uint(seat),await rawPublicKey(base,keyFile));
          description='Enroll the current token holder’s public key';
        }
      }else if(action==='withdraw'){
        tx=await press.withdraw.populateTransaction();description='Pay earned HYPE proceeds to '+await press.treasury();
      }else throw Error('Unknown command');
    }
  }
  const request={from:payer,...tx};
  const gas=await provider.estimateGas(request);
  assert(gas<=network.bigBlockGasLimit,`Estimated gas ${gas} exceeds HyperEVM big-block limit (${network.bigBlockGasLimit})`);
  const requiresBigBlocks=needsBigBlocks(action,gas,network);
  if(requiresBigBlocks&&!bigBlocksChecked){
    await assertBigBlocksEnabled(provider,payer,network,action,gas);
  }
  return {
    network:network.key,
    chainId:String(network.chainId),
    currency:network.currency.symbol,
    block:block.number,
    description,
    requiresBigBlocks,
    ...(requiresBigBlocks?{bigBlocksAction:network.bigBlocksAction}:{}),
    from:payer,
    to:tx.to??null,
    data:tx.data,
    valueWei:String(tx.value??0n),
    estimatedGas:String(gas),
  };
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const [action,file,arg]=process.argv.slice(2);
  assert(file&&action,'Usage: node nft/launch/prepare.mjs desk|revisions|catalogue|next-art|seal|press|reserve|reveal|assign|mint|nominate|accept|enroll|refund|withdraw CONFIG.json [input]');
  const config=JSON.parse(await readFile(file,'utf8'));
  const network=resolveNetwork(config);
  const provider=new JsonRpcProvider(config.rpc??network.rpc);
  try {console.log(JSON.stringify(await prepare(config,dirname(resolve(file)),action,arg,provider),null,2))}
  finally {provider.destroy()}
}
