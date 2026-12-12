// Simulate the full launch lifecycle against a live HyperEVM fork (default: testnet 998).
// No real signer, no private keys, zero broadcast transactions.
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import ganache from 'ganache';
import {BrowserProvider,Contract,ContractFactory,ZeroHash,keccak256,sha256,toUtf8Bytes} from 'ethers';
import {compileLaunch} from './compile.mjs';
import {DEFAULT_NETWORK,getLogsPaged,resolveNetwork} from './networks.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {recoverPublicMint} from '../scripts/recover-public-mint.mjs';

const DRAND_CHAIN_HASH='04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3';
const DRAND_API=`https://api.drand.sh/${DRAND_CHAIN_HASH}/public`;
const ALLOWED_RPC=new Set([
  'eth_chainId','eth_blockNumber','eth_getBlockByNumber','eth_getBlockByHash',
  'eth_getCode','eth_getBalance','eth_getTransactionCount','eth_getStorageAt',
  'eth_call','eth_getLogs','eth_usingBigBlocks','net_version'
]);
const load=path=>readFile(new URL(path,import.meta.url));

async function remoteRpc(endpoint,method,params=[]) {
  assert(ALLOWED_RPC.has(method),'Disallowed remote RPC method: '+method);
  const response=await fetch(endpoint,{
    method:'POST',
    headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),
    signal:AbortSignal.timeout(60000),
  });
  assert(response.ok,'RPC HTTP '+response.status);
  const result=await response.json();
  if(result.error)throw Object.assign(new Error(method+': '+result.error.message),{code:result.error.code});
  return result.result;
}

async function fetchDrandRound(round) {
  const response=await fetch(`${DRAND_API}/${round}`,{signal:AbortSignal.timeout(30000)});
  assert(response.ok,`drand round ${round} HTTP ${response.status}`);
  const receipt=await response.json();
  assert.equal(BigInt(receipt.round),BigInt(round),'Unexpected drand round');
  const signature='0x'+receipt.signature.replace(/^0x/,'');
  assert.equal(sha256(signature),'0x'+receipt.randomness.replace(/^0x/,''),'drand signature/randomness mismatch');
  return {round:Number(receipt.round),signature,randomness:'0x'+receipt.randomness.replace(/^0x/,'')};
}

export async function runSimulation(options={}) {
  const network=resolveNetwork(options.network??DEFAULT_NETWORK);
  const endpoint=options.rpc??process.env.TRENCHES_RPC_URL??network.rpc;
  const artifacts=compileLaunch();
  const manifest=JSON.parse(await load('./art/manifest.json'));
  const rawKey=await load('../test/fixtures/ml-dsa-65-example.pub');
  assert.equal(rawKey.length,1952);

  const [chainHex,latestBlock]=await Promise.all([
    remoteRpc(endpoint,'eth_chainId',[]),
    remoteRpc(endpoint,'eth_getBlockByNumber',['latest',false]),
  ]);
  assert.equal(BigInt(chainHex),network.chainId,`Expected ${network.name} (${network.chainId}), got ${BigInt(chainHex)}`);

  // Pin a recent historical block (~400 blocks back, ~6.5 min) so closesAt + 300s targetRound is already published on drand.
  const latestNum=Number(latestBlock.number);
  const baseBlockNum=options.blockNumber!==undefined?Number(options.blockNumber):Math.max(1,latestNum-400);
  const baseBlockHex='0x'+baseBlockNum.toString(16);
  const [baseBlock,actualRegistry]=await Promise.all([
    remoteRpc(endpoint,'eth_getBlockByNumber',[baseBlockHex,false]),
    remoteRpc(endpoint,'eth_getCode',[registry,baseBlockHex]),
  ]);
  assert(baseBlock?.hash,`Fork block ${baseBlockNum} unavailable on ${endpoint}`);
  assert.equal(keccak256(actualRegistry),keccak256(registryCode),'ERC-6551 registry code mismatch on '+network.name);

  // EIP-1193 shim: forwards read calls to live HyperEVM and supplies a synthetic genesis header for pruned block 0.
  const forkShim={
    async request({method,params=[]}) {
      if(method==='eth_getBlockByNumber'&&(params[0]==='0x0'||params[0]==='earliest')){
        return {...baseBlock,number:'0x0',hash:'0x'+'00'.repeat(32),parentHash:'0x'+'00'.repeat(32),transactions:[]};
      }
      if(method==='net_version')return String(network.chainId);
      return remoteRpc(endpoint,method,params);
    },
  };

  const baseTimestamp=Number(baseBlock.timestamp);
  const chain=ganache.provider({
    logging:{quiet:true},
    fork:{provider:forkShim,blockNumber:baseBlockNum},
    chain:{chainId:Number(network.chainId),hardfork:'shanghai',time:new Date(baseTimestamp*1000)},
    miner:{blockGasLimit:Number(network.bigBlockGasLimit),timestampIncrement:1},
    wallet:{deterministic:true,defaultBalance:1000},
  });
  await chain.initialize();
  const provider=new BrowserProvider(chain,undefined,{cacheTimeout:-1});
  provider.pollingInterval=10;

  try {
    const [studio,buyer,otherBuyer,keeper]=await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
    // Confirm the live forked registry code is present without mocking.
    assert.equal(keccak256(await provider.getCode(registry)),keccak256(registryCode));

    const calls=[];
    const record=(action,receipt,studioStep=false)=>{
      const gasUsed=Number(receipt.gasUsed);
      const needsBigBlocks=studioStep||BigInt(gasUsed)>network.smallBlockSafeThreshold;
      calls.push({action,gasUsed,needsBigBlocks});
      return receipt;
    };
    const deploy=async(action,artifact,signer,args=[],studioStep=true)=>{
      const contract=await new ContractFactory(artifact.abi,artifact.bytecode,signer).deploy(...args);
      const tx=contract.deploymentTransaction();
      const receipt=await tx.wait();
      record(action,receipt,studioStep);
      return {contract,tx,receipt};
    };
    const send=async(action,pending,studioStep=false)=>{
      const tx=await pending;
      const receipt=await tx.wait();
      assert.equal(receipt.status,1,action+' reverted');
      return record(action,receipt,studioStep);
    };

    const {contract:catalogue}=await deploy('Deploy artwork catalogue',artifacts.catalogue,studio);
    for(const sample of manifest.samples){
      const bytes=await load('./art/'+sample.file);
      assert.equal(sha256(bytes),'0x'+sample.pngSha256);
      const page=await catalogue.addPage.staticCall(bytes);
      await send('Store '+sample.file,catalogue.addPage(bytes),true);
      await send('Register '+sample.file,catalogue.addDesign(sample.kind==='trench'?0:1,sample.design,[page]),true);
    }
    await send('Seal catalogue',catalogue.seal(),false);
    const {contract:desk}=await deploy('Deploy Trench account implementation',artifacts.desk,studio);
    const {contract:revisions}=await deploy('Deploy revision book',artifacts.revisions,studio,[studio.address]);

    const currentBlock=await provider.getBlock('latest');
    const closes=Number(currentBlock.timestamp)+30;
    const price=117n;
    const rights=toUtf8Bytes(`Nonbroadcast ${network.name} preflight fixture; artist rights reserved.`);
    const {contract:press,tx:pressTx}=await deploy(
      'Deploy paired public mint',
      artifacts.press,
      studio,
      [catalogue.target,rights,price,studio.address,closes,closes+86400,desk.target,revisions.target],
      true
    );

    const startLogBlock=Number(pressTx.blockNumber);
    const reserveOrdinaryReceipt=await send('Reserve an ordinary seat',press.connect(buyer)['reserve()']({value:price}));
    const reserveKeyReceipt=await send('Reserve with optional ML-DSA-65 key',press.connect(otherBuyer)['reserve(bytes)'](rawKey,{value:price}));

    assert.equal(await press.reservedKeyCommitment(1),ZeroHash);
    assert.equal(await press.reservedKeyCommitment(2),sha256(rawKey));
    assert.equal(await press.capacity(),2n);
    assert.equal(await press.reserved(),2n);
    assert.equal(await press.implementation(),desk.target);
    assert.equal(await press.revisionBook(),revisions.target);

    const targetRound=Number(await press.targetRound());
    const roundTime=Number(await press.roundTime());
    const beacon=await fetchDrandRound(targetRound);

    await chain.request({method:'evm_mine',params:[roundTime+1]});
    const revealReceipt=await send('Reveal committed drand round',press.connect(keeper).reveal(beacon.signature));
    const assign1Receipt=await send('Assign seat 1 (count=1)',press.connect(keeper).assign(1));
    const assign2Receipt=await send('Assign seat 2 (count=1)',press.connect(keeper).assign(1));
    const mint1Receipt=await send('Mint seat 1 (ordinary)',press.connect(keeper).mint(1));
    const mint2Receipt=await send('Mint seat 2 (with ML-DSA-65 key)',press.connect(keeper).mint(2));
    const withdrawReceipt=await send('Withdraw HYPE proceeds',press.connect(keeper).withdraw());

    // Verify paged log reading (<= 50 blocks per window) across all mint events.
    const endLogBlock=Number(withdrawReceipt.blockNumber);
    const logs=await getLogsPaged(provider,{address:press.target,fromBlock:startLogBlock,toBlock:endLogBlock},{maxRange:network.maxLogRange});
    const parsedNames=logs.map(log=>{try{return press.interface.parseLog(log)?.name}catch{return null}}).filter(Boolean);
    assert.equal(parsedNames.filter(n=>n==='Reserved').length,2);
    assert.equal(parsedNames.filter(n=>n==='DrawRevealed').length,1);
    assert.equal(parsedNames.filter(n=>n==='Assigned').length,2);
    assert.equal(parsedNames.filter(n=>n==='PairMinted').length,2);
    assert.equal(parsedNames.filter(n=>n==='Withdrawn').length,1);

    // Verify independent Strata 0.3 ground recovery on the 998 fork.
    const rec1=await recoverPublicMint(provider,press.target,1n,Number(mint2Receipt.blockNumber));
    const rec2=await recoverPublicMint(provider,press.target,2n,Number(mint2Receipt.blockNumber));
    assert.equal(rec1.owner,buyer.address);
    assert.equal(rec1.mintKey,ZeroHash);
    assert.equal(rec2.owner,otherBuyer.address);
    assert.equal(rec2.mintKey,sha256(rawKey));

    // Confirm remote fork block hash remained unchanged.
    assert.equal((await remoteRpc(endpoint,'eth_getBlockByNumber',[baseBlockHex,false])).hash,baseBlock.hash);

    const gasOf=r=>Number(r.gasUsed);
    const summary={
      deployPress:{gasUsed:gasOf(calls.find(c=>c.action==='Deploy paired public mint')),needsBigBlocks:true},
      reserveOrdinary:{gasUsed:gasOf(reserveOrdinaryReceipt),needsBigBlocks:BigInt(reserveOrdinaryReceipt.gasUsed)>network.smallBlockSafeThreshold},
      reserveWithKey:{gasUsed:gasOf(reserveKeyReceipt),needsBigBlocks:BigInt(reserveKeyReceipt.gasUsed)>network.smallBlockSafeThreshold},
      reveal:{gasUsed:gasOf(revealReceipt),needsBigBlocks:BigInt(revealReceipt.gasUsed)>network.smallBlockSafeThreshold},
      assignSingle:{gasUsed:gasOf(assign1Receipt),secondSeatGasUsed:gasOf(assign2Receipt),needsBigBlocks:BigInt(assign1Receipt.gasUsed)>network.smallBlockSafeThreshold},
      mintOrdinary:{gasUsed:gasOf(mint1Receipt),needsBigBlocks:BigInt(mint1Receipt.gasUsed)>network.smallBlockSafeThreshold},
      mintWithKey:{gasUsed:gasOf(mint2Receipt),needsBigBlocks:BigInt(mint2Receipt.gasUsed)>network.smallBlockSafeThreshold},
      withdraw:{gasUsed:gasOf(withdrawReceipt),needsBigBlocks:BigInt(withdrawReceipt.gasUsed)>network.smallBlockSafeThreshold},
    };

    return {
      method:'ganache-fork',
      network:network.name,
      networkKey:network.key,
      chainId:Number(network.chainId),
      currency:network.currency.symbol,
      rpc:endpoint,
      baseBlock:baseBlockNum,
      baseBlockHash:baseBlock.hash,
      baseTimestamp,
      smallBlockGasLimit:Number(network.smallBlockGasLimit),
      smallBlockSafeThreshold:Number(network.smallBlockSafeThreshold),
      bigBlockGasLimit:Number(network.bigBlockGasLimit),
      bigBlocksAction:network.bigBlocksAction,
      maxLogRange:network.maxLogRange,
      drandRound:beacon.round,
      drandRandomness:beacon.randomness,
      scope:'Live HyperEVM fork: catalogue, both original Trench/Resident pairs, account implementation, revision book, mint creation, two paid reservations (ordinary and opted in), live drand reveal, assignment, pair mints, HYPE withdrawal, paged event read and Strata ground recovery.',
      deskRuntimeHash:keccak256(await provider.getCode(desk.target)),
      broadcastTransactions:0,
      chainStatePersisted:false,
      registry,
      registryCodeHash:keccak256(actualRegistry),
      creationCodeHash:keccak256(pressTx.data),
      simulatedRuntimeHash:keccak256(await provider.getCode(press.target)),
      samplePublicKeySha256:sha256(rawKey),
      summary,
      calls,
    };
  } finally {
    provider.destroy();
    await chain.disconnect();
  }
}

if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
  const args=process.argv.slice(2);
  let network=DEFAULT_NETWORK,blockNumber,writePath;
  for(let i=0;i<args.length;i++){
    if(args[i]==='--network'){network=args[++i]}
    else if(args[i]==='--block'){blockNumber=Number(args[++i])}
    else if(args[i]==='--write'){writePath=args[++i]}
    else if(/^\d+$/.test(args[i])){blockNumber=Number(args[i])}
    else throw Error('Usage: node nft/launch/simulate.mjs [--network hyperevm-testnet|hyperevm-mainnet] [--block BLOCK] [--write FILE]');
  }
  const report=await runSimulation({network,blockNumber});
  const json=JSON.stringify(report,null,2)+'\n';
  if(writePath)await writeFile(resolve(writePath),json,'utf8');
  else process.stdout.write(json);
}
