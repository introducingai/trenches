'use strict';
const assert = require('node:assert/strict');
const {readFileSync, writeFileSync, existsSync} = require('node:fs');
const path = require('node:path');
const {spawn} = require('node:child_process');
const {createHash} = require('node:crypto');
const {createRequire} = require('node:module');

const deps = process.env.STRATA_EVM_NODE_MODULES ? createRequire(path.join(path.resolve(process.env.STRATA_EVM_NODE_MODULES), '..', 'package.json')) : require;
const ethers = deps('ethers');
const solc = deps('solc');
const root = path.resolve(__dirname, '..');
const read = name => readFileSync(path.join(root, name));
const json = name => JSON.parse(read(name));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const hex = bare => '0x' + bare;
const fork = 'cancun';
const network = 31337;
const transactionCap = 16_777_216n;
const approvedReader = '79365d5ff110bcf994d9ed8696ead0668767157925b09f9b46166a9bcd446e0c';

function compile() {
  const input = {language:'Solidity',sources:{'StillEdition.sol':{content:read('evm/StillEdition.sol').toString()}},
    settings:{evmVersion:fork,viaIR:true,optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const output = JSON.parse(solc.compile(JSON.stringify(input),{import:name => ({contents:readFileSync(deps.resolve(name),'utf8')})}));
  for (const issue of output.errors ?? []) if (issue.severity === 'error') throw Error(issue.formattedMessage);
  return output.contracts['StillEdition.sol'].StillEdition;
}

async function startAnvil(hardfork, capped) {
  const binary = process.env.STRATA_ANVIL || path.join(__dirname,'node_modules','.bin', process.platform === 'win32' ? 'anvil.cmd' : 'anvil');
  if (!existsSync(binary)) throw Error('Install the specified Anvil binary or set STRATA_ANVIL to its absolute path.');
  const server = spawn(binary,['--host','127.0.0.1','--port','0','--chain-id',String(network),'--hardfork',hardfork,'--gas-limit','120000000','--timestamp','1700000000',...(capped ? ['--enable-tx-gas-limit'] : [])],
    {stdio:['ignore','pipe','pipe']});
  const port = await new Promise((resolve,reject) => {
    let log = '';
    const timeout=setTimeout(()=>{server.kill();reject(Error('Local Anvil startup timed out.'));},15000);
    server.once('error',e=>{clearTimeout(timeout);reject(e);});
    server.once('exit',(code)=>{clearTimeout(timeout);reject(Error('Local Anvil exited, code '+code));});
    server.stdout.on('data',chunk=>{
      if(log===null) return;
      log += chunk;
      const match=log.match(/Listening on 127\.0\.0\.1:(\d+)/);
      if(match) {clearTimeout(timeout);log=null;resolve(Number(match[1]));}
    });
    server.stderr.resume();
  });
  const provider=new ethers.JsonRpcProvider('http://127.0.0.1:'+port,network,{staticNetwork:true,cacheTimeout:-1});
  return {provider,close(){provider.destroy();server.kill();}};
}

function fields(claim) {
  return {tokenId:claim.tokenId,revision:claim.revision,parent:hex(claim.parent),width:claim.width,height:claim.height,pixelSha256:hex(claim.pixelSha256)};
}

async function rejectWith(action,iface,errorName) {
  try {await action();}
  catch(e) {
    const data=e.data ?? e.info?.error?.data;
    assert.equal(typeof data,'string',e.shortMessage);
    assert.equal(iface.parseError(data)?.name,errorName,'unexpected rejection reason');
    return;
  }
  throw Error('Missing expected rejection: '+errorName);
}

async function rehearsal({staged,hardfork,capped}) {
  const gasLimit = capped ? transactionCap : 110_000_000n;
  const artifact=compile(), published=json('profile/revisions.json'), fixture=json('evm/press-verifier.json');
  const references=json('photos/manifest.json').clips;
  const originalReader=read('codec/reader.mjs');
  assert.equal(hash(originalReader),approvedReader,'Unexpected reader source; review changes before executing.');
  assert.equal(ethers.keccak256(fixture.initcode),fixture.keccak256Initcode);
  const publicKey=Buffer.from(published.authority.publicKeySpkiBase64,'base64').subarray(-1952);
  const {provider,close}=await startAnvil(hardfork,capped);
  try {
    const issuer=await provider.getSigner(0), relayer=await provider.getSigner(1), buyer=await provider.getSigner(2);
    const publisherAddress=await issuer.getAddress(), buyerAddress=await buyer.getAddress();
    const verifyDeployment=await(await issuer.sendTransaction({data:fixture.initcode,gasLimit})).wait();
    const verifier=verifyDeployment.contractAddress;
    assert.equal(ethers.keccak256(await provider.getCode(verifier)),fixture.keccak256Runtime);
    const collection=await new ethers.ContractFactory(artifact.abi,artifact.evm.bytecode.object,issuer).deploy(verifier,publicKey,{gasLimit});
    const deployment=await collection.deploymentTransaction().wait();
    const address=await collection.getAddress();
    assert.equal(address.toLowerCase(),published.domain.collection.toLowerCase());
    const selectors=['representationHead(uint256)','representation(uint256,uint256)','blob(bytes32)'].map(s=>BigInt(ethers.id(s).slice(0,10)));
    const extension=ethers.toBeHex(selectors.reduce((a,b)=>a^b),4);
    for(const id of ['0x01ffc9a7','0x80ac58cd',extension]) assert(await collection.supportsInterface(id));
    assert.equal(await collection.supportsInterface('0xffffffff'),false);
    assert.equal(await collection.keyId(),hex(published.authority.keyId));
    const storedKey=ethers.getBytes(await collection.blob(await collection.keyId()));
    assert.deepEqual(Buffer.from(storedKey),publicKey);

    if(capped) {
      await assert.rejects(
        issuer.sendTransaction({to:publisherAddress,value:0,gasLimit:transactionCap+1n}),
        e => /tx_gas_limit_cap|gas limit.*(exceeds|cap)|exceeds.*gas.*(cap|limit)/i.test(String(e?.error?.message ?? e?.info?.error?.message ?? e?.message)),
        'The Osaka replay requires actual enforcement of the transaction cap.'
      );
    }
    const posted=new Set();
    const evidence={schema:'strata.still.evm/1',environment:{network,fork:hardfork,staged,transactionGasCap:capped ? Number(transactionCap) : null,runner:'Anvil 1.7.1',solc:solc.version(),openZeppelin:'5.0.2',blockGasLimit:120000000},
      scope:'Local ephemeral EVM. Gas units are measurements for this fixture. Signed pixel digests are verified by independent readers offchain.',
      verifier:{address:verifier,runtimeHash:fixture.keccak256Runtime,deployGas:Number(verifyDeployment.gasUsed)},
      collection:{address,interfaceId:extension,runtimeHash:ethers.keccak256(await provider.getCode(address)),deployGas:Number(deployment.gasUsed)},
      keyId:published.authority.keyId,readerSha256:approvedReader,assets:[],rejections:[],recoveredRepresentations:0};

    for (const [index,asset] of published.assets.entries()) {
      const item={id:asset.id,tokenId:asset.tokenId,revisions:[]};
      const oracle=references.find(o=>o.id===asset.id);
      assert(oracle);
      for(const revision of asset.revisions) {
        const c=fields(revision.claim);
        const packet=read('codec/'+revision.packetPath);
        const signature=Buffer.from(revision.signatureBase64,'base64');
        const args=[c,packet,originalReader,signature];
        if(index===0 && c.revision===1) {
          const staticAdopt=(claim,bytes,reader,sig)=>collection.connect(relayer).adopt.staticCall(claim,bytes,reader,sig,{gasLimit});
          const corrupt=Buffer.from(signature);corrupt[0]^=1;
          const altered=Buffer.from(packet);altered[altered.length-1]^=1;
          const changedReader=Buffer.from(originalReader);changedReader[0]^=1;
          const cases=[
            ['signature',()=>staticAdopt(c,packet,originalReader,corrupt),'BadSignature'],
            ['packet substitution',()=>staticAdopt(c,altered,originalReader,signature),'BadSignature'],
            ['wrong pixel identity',()=>staticAdopt({...c,pixelSha256:ethers.ZeroHash},packet,originalReader,signature),'ChangedImage'],
            ['wrong dimensions',()=>staticAdopt({...c,width:c.width+1},packet,originalReader,signature),'ChangedImage'],
            ['wrong reader',()=>staticAdopt(c,packet,changedReader,signature),'ChangedReader'],
            ['wrong parent',()=>staticAdopt({...c,parent:ethers.ZeroHash},packet,originalReader,signature),'BadRevision'],
            ['bytes failed to decrease',()=>staticAdopt(c,read('codec/'+asset.revisions[0].packetPath),originalReader,signature),'NoImprovement']
          ];
          for (const [name,action,expected] of cases) {await rejectWith(action,collection.interface,expected);evidence.rejections.push(name);}
        }

        const stageTransactions=[];
        if(staged) {
          for(const [kind,content] of [['packet',packet],['reader',originalReader],['signature',signature]]) {
            const digest=hash(content);
            if(posted.has(digest)) continue;
            const postedReceipt=await(await collection.connect(buyer).stage(content,{gasLimit})).wait();
            assert.equal(hash(ethers.getBytes(await collection.blob(hex(digest)))),digest);
            stageTransactions.push({kind,bytes:content.length,gas:Number(postedReceipt.gasUsed)});
            posted.add(digest);
          }
          // Permissionless upload does not create a token or advance its active record.
          if(c.revision===0) {
            await rejectWith(()=>collection.ownerOf(asset.tokenId),collection.interface,'ERC721NonexistentToken');
          } else {
            const before=await collection.representationHead(asset.tokenId);
            assert.equal(before.statement,c.parent);
          }
        }
        const tx=await collection.connect(relayer).adopt(...args,{gasLimit});
        const receipt=await tx.wait();
        const head=await collection.representationHead(asset.tokenId);
        assert.equal(head.statement,hex(revision.claimSha256));assert.equal(head.revision,BigInt(c.revision));
        item.revisions.push({revision:c.revision,statementSha256:revision.claimSha256,packetBytes:packet.length,
          readerBytes:originalReader.length,signatureBytes:signature.length,adoptGas:Number(receipt.gasUsed),
          stageTransactions,totalGas:Number(receipt.gasUsed)+stageTransactions.reduce((sum,x)=>sum+x.gas,0)});
        if(index===0 && c.revision===0) {
          assert.equal(await collection.ownerOf(asset.tokenId),publisherAddress);
          await rejectWith(()=>collection.connect(relayer).transferFrom.staticCall(publisherAddress,buyerAddress,asset.tokenId),collection.interface,'ERC721InsufficientApproval');
          evidence.rejections.push('unauthorized token transfer');
          const moved=await(await collection.transferFrom(publisherAddress,buyerAddress,asset.tokenId)).wait();
          item.transfer={gas:Number(moved.gasUsed),afterRevision:0};
        }
        if(c.revision===1) {
          assert.equal(await collection.ownerOf(asset.tokenId),index===0?buyerAddress:publisherAddress);
          await rejectWith(()=>collection.connect(relayer).adopt.staticCall(...args,{gasLimit}),collection.interface,'BadRevision');
          if(index===0)evidence.rejections.push('replayed revision');
        }
      }
      for(const revision of asset.revisions) {
        const record=await collection.representation(asset.tokenId,revision.claim.revision);
        assert.equal(record.statement,hex(revision.claimSha256));assert.equal(record.parent,hex(revision.claim.parent));
        const [packetHex,readerHex,signatureHex]=await Promise.all([record.packet,record.reader,record.signature].map(d=>collection.blob(d)));
        const packet=ethers.getBytes(packetHex),reader=Buffer.from(ethers.getBytes(readerHex));
        assert.equal(hash(packet),revision.claim.packetSha256); assert.equal(hash(reader),approvedReader);
        assert.equal(signatureHex.toLowerCase(),'0x'+Buffer.from(revision.signatureBase64,'base64').toString('hex'));
        const {decodeStill}=await import('data:text/javascript;base64,'+reader.toString('base64'));
        const result=await decodeStill(packet);
        assert.equal(result.width,Number(record.width));assert.equal(result.height,Number(record.height));
        assert.equal(record.pixels,hex(hash(result.rgb)));assert.deepEqual(Buffer.from(result.rgb),read('photos/'+oracle.rgb));
        assert.equal(record.encodedBytes,BigInt(packet.length+reader.length));
        evidence.recoveredRepresentations++;
      }
      evidence.assets.push(item);
    }
    return evidence;
  } finally {close();}
}

async function compare() {
  const direct=await rehearsal({hardfork:fork,staged:false,capped:false});
  const staged=await rehearsal({hardfork:fork,staged:true,capped:false});
  const osaka=await rehearsal({hardfork:'osaka',staged:true,capped:true});
  function routeEvidence(run) {
    const revisions=run.assets.flatMap(asset=>asset.revisions);
    const gas=revisions.flatMap(r=>[r.adoptGas,...r.stageTransactions.map(s=>s.gas)]);
    return {environment:run.environment,recoveredRepresentations:run.recoveredRepresentations,
      capProbeRejected:run.environment.transactionGasCap!==null,
      maxSingleTransaction:Math.max(...gas),totalAdoptionAndStagingGas:gas.reduce((a,b)=>a+b,0),assets:run.assets};
  }
  assert.equal(direct.recoveredRepresentations,6);
  assert.equal(osaka.recoveredRepresentations,6);
  const capped=routeEvidence(osaka);
  assert(capped.maxSingleTransaction<=Number(transactionCap));
  return {...direct,staging:{direct:routeEvidence(direct),staged:routeEvidence(staged),osaka:capped}};
}

compare().then(evidence=>{
  const file=path.join(__dirname,'evidence.json');
  if(process.argv.length===3 && process.argv[2]==='--write')writeFileSync(file,JSON.stringify(evidence,null,2)+'\n');
  else {assert.equal(process.argv.length,2);assert.deepEqual(evidence,JSON.parse(readFileSync(file)),'Recorded receipt differs from current run.');}
  console.log('Verified',evidence.assets.length,'ERC-721 photographs and',evidence.recoveredRepresentations,'ML-DSA-approved representations on local',fork,'EVM.');
}).catch(e=>{console.error(e.shortMessage ?? e.stack ?? e.message);process.exitCode=1;});
