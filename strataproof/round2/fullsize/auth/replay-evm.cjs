const {readFileSync,writeFileSync,existsSync}=require('node:fs');
const path=require('node:path');
const {spawn}=require('node:child_process');
const {createRequire}=require('node:module');
const assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const deps=process.env.STRATA_EVM_NODE_MODULES ? createRequire(path.resolve(process.env.STRATA_EVM_NODE_MODULES,'../package.json')):require;
const ethers=deps('ethers'), solc=deps('solc');
const {replay}=require('../replay.cjs');
const read=file=>readFileSync(path.resolve(__dirname,file));
const json=file=>JSON.parse(read(file));
const staged=process.argv.includes('--staged');
const fork=staged?'osaka':'cancun';
const gas=staged?'0xffffff':'0x1b77400';
const archiveAccounts=['0x90f8bf6a479f320ead074411a4b0e7944ea8c9c1','0xffcf8fdee72ac11b5c542428b35eef5769c409f0'];
function build(){
  const name=staged?'ArchiveWitnessStaged':'ArchiveWitness';
  const file=name+'.sol';
  const x=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[file]:{content:read(file).toString()},'ArchiveWitness.sol':{content:read('ArchiveWitness.sol').toString()}},
    settings:{evmVersion:'cancun',viaIR:true,optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));
  for(const e of x.errors??[]) if(e.severity==='error')throw Error(e.formattedMessage);
  return x.contracts[file][name];
}
async function start(){
  const binary=process.env.STRATA_ANVIL||path.join(__dirname,'../../evm/node_modules/.bin/anvil');
  if(!existsSync(binary))throw Error('Set STRATA_ANVIL to the local Anvil binary.');
  const proc=spawn(binary,['--host','127.0.0.1','--port','0','--chain-id','31337','--hardfork',fork,...(staged?['--enable-tx-gas-limit']:[]),
    '--gas-limit','30000000','--timestamp','1767225600'],{stdio:['ignore','pipe','pipe']});
  const port=await new Promise((ok,fail)=>{
    let log='';const timeout=setTimeout(()=>{proc.kill();fail(Error('Local EVM startup timed out'));},15000);
    proc.once('error',e=>{clearTimeout(timeout);fail(e);});proc.once('exit',code=>{clearTimeout(timeout);fail(Error('Anvil exited: '+code));});
    proc.stdout.on('data',chunk=>{if(log===null)return;log+=chunk;const found=log.match(/Listening on 127\.0\.0\.1:(\d+)/);
      if(found){clearTimeout(timeout);log=null;ok(Number(found[1]));}});
    proc.stderr.resume();
  });
  const provider=new ethers.JsonRpcProvider('http://127.0.0.1:'+port,31337,{staticNetwork:true,cacheTimeout:-1});
  const rpc=(method,args=[])=>method==='eth_accounts'?Promise.resolve(archiveAccounts):provider.send(method,args);
  try{
    // Preserve the two public fixture addresses and CREATE nonces used by the original archive.
    for(const account of archiveAccounts){await rpc('anvil_impersonateAccount',[account]);await rpc('anvil_setBalance',[account,'0x3635c9adc5dea00000']);}
    return {provider,rpc,close:()=>{provider.destroy();proc.kill();}};
  }catch(error){provider.destroy();proc.kill();throw error;}
}
async function run(){
  const [spec,archive,press]=[json('endorsement.json'),json('../evidence.json'),json('../../evm/press-verifier.json')];
  const {check}=await import(pathToFileURL(path.join(__dirname,'verify.mjs')));
  await check(spec,read('witness.sha256').toString().trim());
  const publicKey='0x'+Buffer.from(spec.publicKeySpkiBase64,'base64').subarray(22).toString('hex');
  const sig='0x'+Buffer.from(spec.signatureBase64,'base64').toString('hex');
  const vm=await start();let result;
  try{
    await replay({backend:{rpc:vm.rpc,provider:vm.provider,runtime:'Anvil 1.7.1',hardfork:fork},onArchiveReady:async({rpc,nft,tokenId,accounts,evidence})=>{
      assert.equal(nft.toLowerCase(),archive.nft.address);assert.equal(evidence.pageCount,31);
      async function send(fields){
        const tx=await rpc('eth_sendTransaction',[{from:accounts[0],gas,...fields}]);
        let r;
        for(let attempt=0;attempt<200 && !r;attempt++){
          r=await rpc('eth_getTransactionReceipt',[tx]);
          if(!r)await new Promise(done=>setTimeout(done,50));
        }
        assert(r,'Receipt did not arrive');assert.equal(r.status,'0x1');return r;
      }
      assert.equal(ethers.keccak256(press.initcode),press.keccak256Initcode);
      if(staged)await assert.rejects(()=>rpc('eth_sendTransaction',[{from:accounts[0],to:accounts[1],value:'0x0',gas:'0x1000001'}]),
        e=>/gas[ _]limit.*(exceeds|cap)|exceeds.*gas.*(limit|cap)|tx_gas_limit_cap/i.test(String(e?.info?.error?.message??e?.message)));
      const v=await send({data:press.initcode});
      assert.equal(ethers.keccak256(await rpc('eth_getCode',[v.contractAddress,'latest'])),press.keccak256Runtime);
      const a=build(), ui=new ethers.Interface(a.abi);
      const registry=await send({data:'0x'+a.evm.bytecode.object+ui.encodeDeploy([nft,v.contractAddress,'0x'+spec.claim.keyId]).slice(2)});
      const to=registry.contractAddress;
      const call=(name,args)=>rpc('eth_call',[{to,from:accounts[1],gas,data:ui.encodeFunctionData(name,args)},'latest']);
      const expectError=async(action,name)=>{
        try{await action();}catch(err){const reason=err.data??err.info?.error?.data;assert.equal(ui.parseError(reason).name,name);return;}
        throw Error('Expected '+name);
      };
      let scanTx;
      if(staged) {
        await expectError(()=>call('endorse',[tokenId,publicKey,sig]),'MissingScan');
        scanTx=await send({to,data:ui.encodeFunctionData('scan',[tokenId])});
        assert.equal(await call('endorsement',[tokenId]),'0x'+'0'.repeat(64));
        const prepared=ui.decodeFunctionResult('scanned',await call('scanned',[tokenId]));
        assert.equal(prepared[0],'0x'+spec.messageSha256);assert.equal(Number(prepared[2]),739913);
        await expectError(()=>call('scan',[tokenId]),'AlreadyRecorded');
      }
      const altered=sig.slice(0,180)+(sig[180]==='0'?'1':'0')+sig.slice(181);
      await expectError(()=>call('endorse',[tokenId,publicKey,altered]),'InvalidSignature');
      const stored=await send({to,from:accounts[1],data:ui.encodeFunctionData('endorse',[tokenId,publicKey,sig])});
      const event=stored.logs.map(log=>ui.parseLog(log)).find(e=>e?.name==='FileEndorsed');
      const expected='0x'+spec.messageSha256;
      assert(event);assert.equal(event.args.message,expected);assert.equal(event.args.fileDigest,'0x'+archive.image.sha256);
      assert.equal(Number(event.args.bytesChecked),739913);assert.equal(Number(event.args.tokenId),3001);
      assert.equal(await call('endorsement',[tokenId]),expected);
      await expectError(()=>call('endorse',[tokenId,publicKey,sig]),'AlreadyRecorded');
      const ownerInterface=new ethers.Interface(['function ownerOf(uint256) view returns(address)']);
      const owner=ownerInterface.decodeFunctionResult('ownerOf',await rpc('eth_call',[{to:nft,data:ownerInterface.encodeFunctionData('ownerOf',[tokenId])},'latest']))[0];
      assert.equal(owner.toLowerCase(),accounts[1]);
      result={schema:'strata.archive-witness-rehearsal/1',chainId:31337,hardfork:fork,runtime:'Anvil 1.7.1',
        collection:nft.toLowerCase(),tokenId,mediaType:spec.claim.mimeType,fileSha256:archive.image.sha256,fileBytes:739913,pages:31,
        keyId:spec.claim.keyId,messageSha256:spec.messageSha256,pressVerifier:v.contractAddress,
        pressVerifierRuntimeKeccak256:press.keccak256Runtime,pressVerifierDeployGas:Number(BigInt(v.gasUsed)),witnessRegistry:to,
        witnessRegistryDeployGas:Number(BigInt(registry.gasUsed)),endorsementTransaction:stored.transactionHash,blockNumber:Number(BigInt(stored.blockNumber)),
        endorsementGas:Number(BigInt(stored.gasUsed)),checks:{sameArchiveAndOrderedPages:true,all739913BytesHashedInContract:true,
          validSignatureRecorded:true,alteredSignatureRejected:true,duplicateRejected:true,ownerPreserved:true}};
      if(staged){
        const scanGas=Number(BigInt(scanTx.gasUsed));
        result.staging={transactionCap:16_777_216,capEnforced:true,scanTransaction:scanTx.transactionHash,
          scanGas,signatureCommitGas:result.endorsementGas,totalGas:scanGas+result.endorsementGas,
          maxTransactionGas:Math.max(scanGas,result.endorsementGas),scanAloneDoesNotEndorse:true};
        assert(result.staging.maxTransactionGas<=result.staging.transactionCap);
      }
    }});
    const evidenceFile=staged?'evm-staged.json':'evm-evidence.json';
    if(process.argv.includes('--write'))writeFileSync(path.join(__dirname,evidenceFile),JSON.stringify(result,null,2)+'\n');
    else{
      const prior=json(evidenceFile);
      for(const key of Object.keys(prior)) {if(key!=='endorsementTransaction')assert.deepEqual(result[key],prior[key],key);}
    }
    console.log(JSON.stringify(result,null,2));
  }finally{vm.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
