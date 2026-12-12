// Unit tests for HyperEVM network config, early big-block guard in prepare.mjs, and 50-block paged log reads.
import assert from 'node:assert/strict';
import test from 'node:test';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory,keccak256,sha256,toUtf8Bytes} from 'ethers';
import {compileLaunch} from '../launch/compile.mjs';
import {
  BIG_BLOCK_GAS_LIMIT,
  DEFAULT_NETWORK,
  HYPERCORE_BIG_BLOCKS_ACTION,
  MAX_LOG_RANGE,
  NETWORKS,
  SMALL_BLOCK_GAS_LIMIT,
  getLogsPaged,
  needsBigBlocks,
  resolveNetwork,
} from '../launch/networks.mjs';
import {prepare} from '../launch/prepare.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';

test('network config resolves HyperEVM 998/999 with HYPE and rejects legacy Robinhood 46630',()=>{
  const testnet=resolveNetwork();
  assert.equal(testnet.key,DEFAULT_NETWORK);
  assert.equal(testnet.chainId,998n);
  assert.equal(testnet.rpc,'https://rpc.hyperliquid-testnet.xyz/evm');
  assert.equal(testnet.currency.symbol,'HYPE');
  assert.equal(testnet.currency.decimals,18);
  assert.equal(testnet.smallBlockGasLimit,SMALL_BLOCK_GAS_LIMIT);
  assert.equal(testnet.bigBlockGasLimit,BIG_BLOCK_GAS_LIMIT);
  assert.equal(testnet.maxLogRange,MAX_LOG_RANGE);

  const mainnet=resolveNetwork('hyperevm-mainnet');
  assert.equal(mainnet.chainId,999n);
  assert.equal(mainnet.rpc,'https://rpc.hyperliquid.xyz/evm');
  assert.equal(mainnet.currency.symbol,'HYPE');

  assert.equal(resolveNetwork({chainId:998}).key,'hyperevm-testnet');
  assert.equal(resolveNetwork({network:'mainnet',chainId:999}).key,'hyperevm-mainnet');
  assert.throws(()=>resolveNetwork({network:'testnet',chainId:999}),/does not match/);
  assert.throws(()=>resolveNetwork(46630),/Unsupported network/);
  assert.throws(()=>resolveNetwork('robinhood'),/Unsupported network/);
  assert.equal(Object.keys(NETWORKS).length,2);
});

test('getLogsPaged pages every query in windows of at most 50 blocks and retries transient failures',async()=>{
  const calls=[];
  let failOnce=true;
  const mockProvider={
    async getBlockNumber(){return 499;},
    async getLogs(filter){
      calls.push([filter.fromBlock,filter.toBlock]);
      assert(filter.toBlock-filter.fromBlock+1<=50,`Window exceeded 50 blocks: ${filter.fromBlock}..${filter.toBlock}`);
      if(filter.fromBlock===100&&failOnce){
        failOnce=false;
        throw new Error('transient rpc timeout');
      }
      return [{blockNumber:filter.fromBlock,data:'0x'}];
    },
  };
  const logs=await getLogsPaged(mockProvider,{address:registry,fromBlock:0,toBlock:'latest'},{retryDelayMs:0});
  assert.equal(logs.length,10);
  // 10 windows for 0..499 plus 1 retry on window [100, 149].
  assert.equal(calls.length,11);
  assert.deepEqual(calls[0],[0,49]);
  assert.deepEqual(calls[calls.length-1],[450,499]);

  // Exact inclusive boundary: 0..49 = 1 call (50 blocks); 0..50 = 2 calls (0..49, 50..50).
  const b1=[];
  await getLogsPaged({getBlockNumber:async()=>50,getLogs:async f=>{b1.push([f.fromBlock,f.toBlock]);return[]}},{fromBlock:0,toBlock:49},{retryDelayMs:0});
  assert.deepEqual(b1,[[0,49]]);
  const b2=[];
  await getLogsPaged({getBlockNumber:async()=>50,getLogs:async f=>{b2.push([f.fromBlock,f.toBlock]);return[]}},{fromBlock:0,toBlock:50},{retryDelayMs:0});
  assert.deepEqual(b2,[[0,49],[50,50]]);

  // Rejects window sizes > 50.
  await assert.rejects(()=>getLogsPaged(mockProvider,{fromBlock:0,toBlock:100},{maxRange:51}),/between 1 and 50/);

  // Rejects missing, null, string ('earliest'/'latest'), negative, or non-integer fromBlock.
  for(const badFrom of [undefined,null,'earliest','latest','0',-1,1.5]){
    const filter=badFrom===undefined?{address:registry,toBlock:'latest'}:{address:registry,fromBlock:badFrom,toBlock:'latest'};
    await assert.rejects(()=>getLogsPaged(mockProvider,filter,{retryDelayMs:0}),/explicit numeric fromBlock|non-negative integer fromBlock/);
  }
});

test('prepare.mjs enforces HyperEVM big blocks early for studio deploys while allowing buyer calls on small blocks',async t=>{
  let usingBigBlocks=false;
  const rawChain=ganache.provider({
    logging:{quiet:true},
    wallet:{deterministic:true},
    miner:{blockGasLimit:30_000_000,timestampIncrement:1},
    chain:{chainId:998,hardfork:'shanghai'},
  });
  await rawChain.initialize();
  await rawChain.request({method:'evm_setAccountCode',params:[registry,registryCode]});

  const wrappedChain={
    async request(payload){
      if(payload.method==='eth_usingBigBlocks')return usingBigBlocks;
      return rawChain.request(payload);
    },
  };
  const provider=new BrowserProvider(wrappedChain,undefined,{cacheTimeout:-1});
  provider.pollingInterval=10;
  t.after(async()=>{provider.destroy();await rawChain.disconnect()});

  const [studio,buyer]=await Promise.all([0,1].map(i=>provider.getSigner(i)));
  const base=new URL('../launch/',import.meta.url).pathname;

  // Small blocks active -> every studio deploy action fails early with clear opt-in instructions.
  for(const action of ['catalogue','desk','revisions']){
    await assert.rejects(
      ()=>prepare({network:'hyperevm-testnet',payer:studio.address,revisionSteward:studio.address},base,action,undefined,provider),
      err=>{
        assert.match(err.message,/requires HyperEVM big blocks/);
        assert.match(err.message,/evmUserModify \{"usingBigBlocks": true\}/);
        assert.match(err.message,/small blocks/);
        return true;
      }
    );
  }

  // Flip deployer to big blocks -> studio deploys succeed and flag requiresBigBlocks: true.
  usingBigBlocks=true;
  const catTx=await prepare({network:'hyperevm-testnet',payer:studio.address},base,'catalogue',undefined,provider);
  assert.equal(catTx.network,'hyperevm-testnet');
  assert.equal(catTx.chainId,'998');
  assert.equal(catTx.currency,'HYPE');
  assert.equal(catTx.requiresBigBlocks,true);
  assert.equal(catTx.bigBlocksAction,HYPERCORE_BIG_BLOCKS_ACTION);
  assert.match(catTx.description,/big blocks/i);

  // Deploy minimal contracts on local 998 chain to verify buyer reserve() works while on small blocks.
  const compiled=compileLaunch();
  const deploy=async(art,...args)=>{
    const c=await new ContractFactory(art.abi,art.bytecode,studio).deploy(...args);
    await c.waitForDeployment();
    return c;
  };
  const catalogue=await deploy(compiled.catalogue);
  const samplePng=Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),Buffer.alloc(64,1)]);
  const pageAddr=await catalogue.addPage.staticCall(samplePng);
  await (await catalogue.addPage(samplePng)).wait();
  await (await catalogue.addDesign(0,1,[pageAddr])).wait();
  await (await catalogue.addDesign(1,1,[pageAddr])).wait();
  await (await catalogue.seal()).wait();
  const desk=await deploy(compiled.desk);
  const revisions=await deploy(compiled.revisions,studio.address);
  const latest=await provider.getBlock('latest');
  const closes=Number(latest.timestamp)+600;
  const press=await deploy(
    compiled.press,catalogue.target,toUtf8Bytes('test rights'),117n,studio.address,closes,closes+86400,desk.target,revisions.target
  );
  const pressRuntimeHash=keccak256(await provider.getCode(press.target));

  // Buyer on small blocks -> reserve() succeeds cleanly with requiresBigBlocks: false.
  usingBigBlocks=false;
  const reserveTx=await prepare({
    network:'hyperevm-testnet',
    payer:buyer.address,
    catalogue:catalogue.target,
    press:press.target,
    approvedPressRuntimeHash:pressRuntimeHash,
  },base,'reserve',undefined,provider);
  assert.equal(reserveTx.chainId,'998');
  assert.equal(reserveTx.currency,'HYPE');
  assert.equal(reserveTx.requiresBigBlocks,false);
  assert.equal(reserveTx.valueWei,'117');
  assert.equal(needsBigBlocks('reserve',reserveTx.estimatedGas),false);
});
