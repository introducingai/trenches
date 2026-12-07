const fs = require('node:fs');
const path = require('node:path');
const {createHash} = require('node:crypto');
const {createRequire} = require('node:module');
const assert = require('node:assert/strict');
const dependencies = process.env.STRATA_EVM_NODE_MODULES;
const localRequire = dependencies ? createRequire(path.resolve(dependencies, '../package.json')) : require;
const ethers = localRequire('ethers');
const ganache = localRequire('ganache');
const solc = localRequire('solc');
const dir = __dirname;
const manifest = JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const pageBytes = 24575;
const tokenId = 3001;
const hexBytes = bytes => '0x' + Buffer.from(bytes).toString('hex');

function compile() {
  const file = 'ArchivePhoto.sol';
  const source = fs.readFileSync(path.join(dir,file),'utf8');
  const settings = {optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
    outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}};
  const output = JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[file]:{content:source}},settings}),{
    import(name) { return {contents:fs.readFileSync(localRequire.resolve(name),'utf8')}; }
  }));
  const errors = (output.errors??[]).filter(error=>error.severity==='error');
  assert.equal(errors.length,0,errors.map(error=>error.formattedMessage).join('\n'));
  return output.contracts[file];
}

async function replay({backend, onArchiveReady, writeEvidence = false} = {}) {
  if (backend && writeEvidence) throw Error('Primary evidence uses the original in-process chain');
  const source = fs.readFileSync(path.join(dir,manifest.file));
  assert.equal(source.length,manifest.bytes);
  assert.equal(sha(source),manifest.sha256);
  const oracle = Buffer.from(source);
  const art = compile();
  const vm = backend ? null : ganache.provider({logging:{quiet:true},chain:{chainId:31337,hardfork:'shanghai',
    time:new Date('2026-01-01T00:00:00Z')},wallet:{deterministic:true},miner:{blockGasLimit:30_000_000}});
  const rpc=backend ? backend.rpc : (method,params=[])=>vm.request({method,params});
  async function receipt(hash) {
    for (let attempt = 0; attempt < 100; attempt++) {
      const r = await rpc('eth_getTransactionReceipt',[hash]);
      if (r) { assert.equal(r.status,'0x1'); return r; }
      await new Promise(done=>setTimeout(done,50));
    }
    throw Error('Timed out waiting for local receipt ' + hash);
  }
  try {
    assert.equal(BigInt(await rpc('eth_chainId')),31337n);
    const accounts=await rpc('eth_accounts');
    async function deploy(item,args) {
      const i=new ethers.Interface(item.abi);
      const init='0x'+item.evm.bytecode.object+i.encodeDeploy(args).slice(2);
      return receipt(await rpc('eth_sendTransaction',[{from:accounts[0],data:init,gas:'0x989680'}]));
    }
    const pages=[];
    for(let offset=0;offset<source.length;offset+=pageBytes) {
      const chunk=source.subarray(offset,offset+pageBytes);
      const r=await deploy(art.PhotoPage,[chunk]);
      const runtime=await rpc('eth_getCode',[r.contractAddress,'latest']);
      assert.equal(runtime,'0x00'+chunk.toString('hex'));
      pages.push({index:pages.length,address:r.contractAddress,bytes:chunk.length,runtimeBytes:chunk.length+1,
        sha256:sha(chunk),gas:Number(BigInt(r.gasUsed)),transaction:r.transactionHash});
    }
    const mint=await deploy(art.ArchivePhoto,[manifest.width,manifest.height,source.length,'0x'+sha(source),pages.map(p=>p.address)]);
    const nft=mint.contractAddress, reader=new ethers.Interface(art.ArchivePhoto.abi);
    const call=async(name,args)=>{
      const result=await rpc('eth_call',[{to:nft,data:reader.encodeFunctionData(name,args)},'latest']);
      return reader.decodeFunctionResult(name,result);
    };
    const extension='0x'+['fileInfo','pageAt','readPage'].map(name=>BigInt(reader.getFunction(name).selector))
      .reduce((a,b)=>a^b,0n).toString(16).padStart(8,'0');
    assert.equal((await call('supportsInterface',['0x80ac58cd']))[0],true);
    assert.equal((await call('supportsInterface',[extension]))[0],true);
    async function recover() {
      const [media,w,h,n,digest,count]=await call('fileInfo',[tokenId]);
      assert.deepEqual([media,Number(w),Number(h),Number(n),digest,Number(count)],
        ['image/jpeg',manifest.width,manifest.height,manifest.bytes,'0x'+manifest.sha256,pages.length]);
      const ordered=[];
      for(let i=0;i<Number(count);i++) {
        const [where]=await call('pageAt',[tokenId,i]);
        const code=Buffer.from((await rpc('eth_getCode',[where,'latest'])).slice(2),'hex');
        assert.equal(code[0],0);
        const [chunk]=await call('readPage',[tokenId,i]);
        assert.equal(chunk,hexBytes(code.subarray(1)));
        ordered.push(code.subarray(1));
      }
      const decoded=Buffer.concat(ordered);
      assert.equal(decoded.length,Number(n));assert.equal('0x'+sha(decoded),digest);
      assert.deepEqual(decoded,oracle);
      return decoded;
    }
    const decoded=await recover();
    const transfer=await receipt(await rpc('eth_sendTransaction',[{from:accounts[0],to:nft,gas:'0x30d40',
      data:reader.encodeFunctionData('transferFrom',[accounts[0],accounts[1],tokenId])}]));
    assert.equal((await call('ownerOf',[tokenId]))[0].toLowerCase(),accounts[1]);
    await recover();
    const pageDeploymentGas=pages.reduce((sum,p)=>sum+p.gas,0), indexGas=Number(BigInt(mint.gasUsed));
    const evidence={schema:'strata.full-photo-archive/1',scope:'Disposable local EVM; full published JPEG, including file metadata. This separate NFT tests file storage; it has no post-quantum signature gate.',
      chain:{id:31337,hardfork:backend?.hardfork??'shanghai',runtime:backend?.runtime??'Ganache 7.9.2',compiler:solc.version(),optimizerRuns:200},
      nft:{address:nft,tokenId,erc721:true,fileInterface:extension,deployment:mint.transactionHash,
      runtimeBytes:(await rpc('eth_getCode',[nft,'latest'])).slice(2).length/2},
      image:{width:manifest.width,height:manifest.height,bytes:decoded.length,sha256:sha(decoded),mimeType:'image/jpeg'},
      pageCount:pages.length,pagePayloadLimit:pageBytes,pages,
      gas:{pageDeploymentGas,indexDeploymentAndMintGas:indexGas,totalPublicationGas:pageDeploymentGas+indexGas,
        separateTransferGas:Number(BigInt(transfer.gasUsed))},
      checks:{rawRuntimeMatchesEveryInputPage:true,contractPageReaderMatchesCode:true,exactFileRecovered:true,
        exactFileRecoveredAfterTransfer:true,digestAndPageCountReadFromToken:true}};
    if(writeEvidence) fs.writeFileSync(path.join(dir,'evidence.json'),JSON.stringify(evidence,null,2)+'\n');
    else {
      const prior=JSON.parse(fs.readFileSync(path.join(dir,'evidence.json')));
      if (backend) {
        // A different fork can charge different gas and issue different transaction hashes.
        // The indexed chain data and the token interface must remain identical.
        const immutableFile = result => ({
          image:result.image, nft:result.nft.address, tokenId:result.nft.tokenId,
          fileInterface:result.nft.fileInterface, runtimeBytes:result.nft.runtimeBytes,
          pages:result.pages.map(({index,address,bytes,runtimeBytes,sha256})=>({index,address,bytes,runtimeBytes,sha256})),
          checks:result.checks
        });
        assert.deepEqual(immutableFile(evidence),immutableFile(prior),'Alternate replay changed the archived token or file');
      } else {
        assert.deepEqual(evidence,prior,'Local replay differed from the published evidence');
      }
    }
    if (onArchiveReady) {
      await onArchiveReady({rpc, provider:backend?.provider??vm, nft, tokenId, accounts, manifest, evidence});
    }
    return evidence;
  } finally { if (vm) await vm.disconnect(); }
}
module.exports = {replay};
if (require.main === module) {
  replay({writeEvidence:process.argv.includes('--write')}).then(evidence=>{
    console.log(JSON.stringify({image:evidence.image,pageCount:evidence.pageCount,gas:evidence.gas,
      nft:evidence.nft,checks:evidence.checks},null,2));
  }).catch(err=>{console.error(err);process.exitCode=1;});
}
