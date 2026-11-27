// Run from field/evm with its locked dependencies installed.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

const args=process.argv.slice(2);
const usage='node robinhood-smoke.mjs --check | --probe | --broadcast <evidence-directory>';
assert.ok((args.length===1&&['--check','--probe'].includes(args[0]))||
  (args.length===2&&args[0]==='--broadcast'),usage);
const here=path.dirname(fileURLToPath(import.meta.url));
const require=createRequire(import.meta.url);
const solc=require('solc');
const {AbiCoder,Contract,ContractFactory,JsonRpcProvider,Wallet,Transaction,TypedDataEncoder,
  FetchRequest,getCreateAddress,id,keccak256,verifyTypedData}=require('ethers');
const web=path.resolve(here,'../web');
const {catalogueParts,trenchPlate,residentPlate,record}=await import(pathToFileURL(path.join(web,'pair-profile.mjs')));
const {siteRound}=await import(pathToFileURL(path.join(web,'site-round.mjs')));
const archive=siteRound.entries.find(e=>e.selected&&e.editionId===1);
assert.ok(archive&&archive.imageUrl==='/site-print-1.png','Verified edition 1 archive entry is required');
const png=fs.readFileSync(path.join(web,'site-print-1.png'));
const sha256=value=>'0x'+createHash('sha256').update(value).digest('hex');
const contentHash=sha256(png);
assert.equal(contentHash,'0x'+archive.imageSha256);
const pressSource=fs.readFileSync(path.join(here,'PairPress.sol'),'utf8');
const rendererSource=fs.readFileSync(path.join(here,'PairRenderer.sol'),'utf8');
const sources={'PairPress.sol':{content:pressSource},'PairRenderer.sol':{content:rendererSource}};
const settings={viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
  outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}};
const output=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings}),{
  import:p=>({contents:fs.readFileSync(require.resolve(p),'utf8')})
}));
const errors=(output.errors??[]).filter(e=>e.severity==='error');
assert.deepEqual(errors.map(e=>e.formattedMessage),[]);
const {PairPress:press,Residents:resident}=output.contracts['PairPress.sol'];
const factory=new ContractFactory(press.abi,press.evm.bytecode.object);
assert.ok(factory.interface.getFunction('hangWithContentHash'),'Update PairPress before running this probe');
const chainId=46630n;
const seed=id('Trenches Robinhood one-pair public smoke / 1');
const rights=id('Trenches testnet demonstration only. No commercial license granted.');
const birth=[trenchPlate(1),residentPlate(1)];
const specs=birth.map(catalogueParts);
const identity={
  schema:'trenches/robinhood-smoke/1', chainId:Number(chainId),
  bytecode:keccak256('0x'+press.evm.bytecode.object),catalogueHash:sha256(JSON.stringify(specs)),
  contentHash,sourceEntry:archive.id,sourceFile:'site-print-1.png',sourceBytes:png.length,
  cells:'0x183c7eff7e3c1800',ink:2,markSource:'Authored 8x8 diamond; SHA-256 identifies the separate archived PNG',seed,rights
};
const types={HangWithContentHash:[
  ['trench','uint256'],['resident','uint256'],['previous','bytes32'],['nonce','uint256'],
  ['deadline','uint256'],['cells','bytes8'],['ink','uint8'],['contentHash','bytes32']
].map(([name,type])=>({name,type}))};
const json=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x,2)+'\n';
if(args[0]==='--check'){
  console.log(json({...identity,status:'local compile and exact archive SHA-256 verified'}));
  process.exit(0);
}
const endpoint=process.env.TRENCHES_TESTNET_RPC_URL||'https://rpc.testnet.chain.robinhood.com';
const connection=new FetchRequest(endpoint);
connection.timeout=20000;
const provider=new JsonRpcProvider(connection,Number(chainId),{staticNetwork:true,batchMaxCount:1,cacheTimeout:-1});
const verifyChain=async()=>assert.equal(BigInt(await provider.send('eth_chainId',[])),chainId,
  'Expected Robinhood TESTNET chain ID 46630');
function decode(uri,mime){
  const prefix='data:'+mime+';base64,';
  assert.ok(uri.startsWith(prefix),'Expected embedded '+mime);
  return Buffer.from(uri.slice(prefix.length),'base64').toString('utf8');
}
function checkMedia(meta){
  const svg=decode(meta.image,'image/svg+xml'),html=decode(meta.animation_url,'text/html');
  assert.match(svg,/<svg\b/);
  assert.ok(html.includes(meta.image),'The loupe must display the same canonical SVG');
  assert.match(html,/<input[^>]+type="checkbox"/i);
  assert.match(html,/input:checked\s*~\s*figure\s+img/i);
  assert.doesNotMatch(html,/(?:src|href)\s*=\s*["'](?:https?:)?\/\//i);
  return {svgSha256:sha256(svg),htmlSha256:sha256(html),htmlBytes:Buffer.byteLength(html)};
}
function events(receipt,address,topic){
  return receipt.logs.filter(l=>l.address.toLowerCase()===address.toLowerCase()&&l.topics[0]===id(topic));
}
async function run(){
  await verifyChain();
  const genesis=await provider.getBlock(0);
  if(args[0]==='--probe'){
    console.log(json({...identity,genesis:genesis.hash,block:await provider.getBlockNumber(),status:'read-only RPC verified'}));
    return;
  }
  assert.ok(process.env.TRENCHES_TESTNET_KEYSTORE,'Set TRENCHES_TESTNET_KEYSTORE to a dedicated encrypted test wallet');
  assert.ok(!process.stdin.isTTY,'Provide the encrypted-wallet password on stdin from a secure prompt');
  const password=fs.readFileSync(0,'utf8').replace(/\r?\n$/,'');
  const wallet=(await Wallet.fromEncryptedJson(fs.readFileSync(process.env.TRENCHES_TESTNET_KEYSTORE,'utf8'),password)).connect(provider);
  const dir=path.resolve(args[1]);
  fs.mkdirSync(dir,{recursive:true,mode:0o700});
  const lock=path.join(dir,'running.lock');
  fs.writeFileSync(lock,json({pid:process.pid,started:new Date().toISOString()}),{flag:'wx',mode:0o600});
  try{
    const journal=path.join(dir,'journal.json');
    const plan={...identity,genesis:genesis.hash,signer:wallet.address};
    const state=fs.existsSync(journal)?JSON.parse(fs.readFileSync(journal,'utf8')):{plan,tx:{}};
    assert.deepEqual(state.plan,plan,'Use the original signer, code, catalogue and chain to resume this run');
    const save=(name,value)=>{
      const temp=path.join(dir,name+'.tmp');
      fs.writeFileSync(temp,json(value),{mode:0o600});fs.renameSync(temp,path.join(dir,name));
    };
    const persist=()=>save('journal.json',state);
    persist();
    // Journal the exact signed bytes BEFORE broadcast. After a crash only that
    // identical chain-bound transaction may be resent under a given step.
    async function send(step,make){
      await verifyChain();
      let tx=state.tx[step];
      if(!tx){
        const request=await make();
        const estimate=await wallet.estimateGas(request);
        const populated=await wallet.populateTransaction({...request,chainId,gasLimit:estimate*12n/10n});
        const raw=await wallet.signTransaction(populated);
        tx={raw,hash:keccak256(raw),nonce:populated.nonce};
        state.tx[step]=tx;persist();
      }
      const signed=Transaction.from(tx.raw);
      assert.equal(signed.chainId,chainId);assert.equal(signed.from,wallet.address);assert.equal(signed.hash,tx.hash);
      let receipt=await provider.getTransactionReceipt(tx.hash);
      if(!receipt){
        if(!await provider.getTransaction(tx.hash)){
          try{await provider.broadcastTransaction(tx.raw);}
          catch(error){if(!await provider.getTransaction(tx.hash))throw error;}
        }
        receipt=await provider.waitForTransaction(tx.hash,1,120000);
      }
      assert.ok(receipt&&receipt.status===1,'Check transaction '+tx.hash+' before resuming '+step);
      tx.block=receipt.blockNumber;tx.blockHash=receipt.blockHash;tx.gasUsed=receipt.gasUsed.toString();persist();
      return receipt;
    }
    const deployment=await send('deploy',()=>factory.getDeployTransaction(1,seed,rights));
    const address=getCreateAddress({from:wallet.address,nonce:state.tx.deploy.nonce});
    assert.equal(deployment.contractAddress,address);
    const p=new Contract(address,press.abi,wallet);
    assert.equal(await p.curator(),wallet.address);assert.equal(await p.capacity(),1n);
    const r=new Contract(await p.residents(),resident.abi,wallet);
    for(const [i,parts] of specs.entries())
      await send(i?'residentPlate':'trenchPlate',()=>p.register.populateTransaction(Boolean(i),1,...parts));
    const mint=await send('mint',()=>p.mintPair.populateTransaction());
    for(const c of [p,r]){
      assert.equal(await c.ownerOf(1),wallet.address);
      assert.equal(await c.originPartner(1),1n);
      for(const iid of ['0x80ac58cd','0x5b5e139f','0x49064906'])assert.equal(await c.supportsInterface(iid),true);
    }
    assert.equal(await r.supportsInterface('0xb45a3c0e'),true);
    assert.equal(await r.locked(1),true);
    assert.equal(events(mint,r.target,'Locked(uint256)').length,1);
    assert.equal(events(mint,p.target,'PairIssued(address,uint256,uint256)').length,1);
    await assert.rejects(r.transferFrom.staticCall(wallet.address,p.target,1),error=>error.code==='CALL_EXCEPTION');
    // Capture the actual birth metadata before any transaction can change it.
    if(!state.birth){
      state.birth=[];
      assert.equal(await p.receiptCount(1),0n);
      for(const [i,c] of [p,r].entries()){
        const meta=JSON.parse(decode(await c.tokenURI(1),'application/json'));
        assert.equal(meta.image,record(birth[i]).image);
        state.birth.push({birth:await c.births(1),plate:await c.birthPlate(1),name:meta.name,...checkMedia(meta)});
      }
      persist();
    }
    await send('invite',()=>p.invite.populateTransaction(1,1));
    const posting=await send('accept',()=>p.accept.populateTransaction(1,1));
    assert.equal(await p.occupant(1),1n);assert.equal(await p.postedAt(1),1n);
    for(const c of [p,r])assert.equal(events(posting,c.target,'MetadataUpdate(uint256)').length,1);
    const domain={name:'The Trenches Pair Study',version:'1',chainId,verifyingContract:address};
    const hung=await send('hang',async()=>{
      const latest=await provider.getBlock('latest');
      const msg={trench:1,resident:1,previous:await p.head(1),nonce:await p.nonces(1),
        deadline:latest.timestamp+86400,cells:identity.cells,ink:identity.ink,contentHash};
      const signature=await wallet.signTypedData(domain,types,msg);
      assert.equal(verifyTypedData(domain,types,msg,signature),wallet.address);
      state.message=JSON.parse(json(msg));state.signature=signature;
      return p.hangWithContentHash.populateTransaction(1,msg.previous,msg.nonce,msg.deadline,msg.cells,msg.ink,msg.contentHash,signature);
    });
    for(const c of [p,r])assert.equal(events(hung,c.target,'MetadataUpdate(uint256)').length,1);
    const exhibited=events(hung,p.target,'ExhibitionPrint(uint256,uint256,bytes32)');
    assert.equal(exhibited.length,1);assert.equal(exhibited[0].topics[3],contentHash);
    assert.equal(await p.receiptCount(1),1n);
    const receipt=await p.receipt(1,0);
    assert.equal(receipt.contentHash,contentHash);
    assert.equal(receipt.cells,state.message.cells);assert.equal(receipt.ink,BigInt(state.message.ink));
    assert.equal(receipt.digest,TypedDataEncoder.hash(domain,types,state.message));
    assert.equal(receipt.commitment,await p.head(1));
    const abi=AbiCoder.defaultAbiCoder();
    assert.equal(receipt.commitment,keccak256(abi.encode(['bytes32','uint256','bytes32','address','bytes32'],
      [receipt.previous,1,receipt.digest,wallet.address,rights])));
    assert.equal(receipt.authorizedBy,wallet.address);assert.equal(receipt.maker,wallet.address);
    const metadata=[];
    for(const [i,c] of [p,r].entries()){
      const meta=JSON.parse(decode(await c.tokenURI(1),'application/json'));const media=checkMedia(meta);
      assert.equal(meta.attributes.find(a=>a.trait_type===(i?'Marks authored':'Wall marks'))?.value,1);
      if(!i)assert.notEqual(media.svgSha256,state.birth[0].svgSha256);
      metadata.push(media);save(i?'resident-1.json':'trench-1.json',meta);
    }
    const result={...plan,press:address,residents:r.target,renderer:await p.renderer(),birth:state.birth,
      transactions:Object.fromEntries(Object.entries(state.tx).map(([name,{raw,...tx}])=>[name,tx])),
      receipt:{...state.message,signature:state.signature,digest:receipt.digest,commitment:receipt.commitment},
      currentMedia:metadata,verifiedAtBlock:await provider.getBlockNumber(),
      marketplace:{testnetIndexing:'unavailable',documentation:'https://support.opensea.io/en/articles/11833955-farewell-testnets'}};
    save('evidence.json',result);console.log(json(result));
  }finally{fs.unlinkSync(lock);}
}
try{await run();}catch(error){
  // Never print provider connection objects, API-key URLs or signed bytes.
  console.error(error instanceof assert.AssertionError?error.message:(error.shortMessage??error.message??'Smoke run failed').split('\n')[0].replace(/https?:\/\/\S+/g,'[RPC]'));
  process.exitCode=1;
}finally{provider.destroy();}
