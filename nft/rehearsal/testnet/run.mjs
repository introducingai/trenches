import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {resolve} from 'node:path';
import {createRequire} from 'node:module';
import {BrowserProvider,Contract,ContractFactory,JsonRpcProvider,Wallet,getAddress,getCreateAddress,sha256,keccak256} from 'ethers';
import solc from 'solc';
import {registry,registryCode} from '../../scripts/registry.mjs';
import {readPair} from './read.mjs';
import {TransactionJournal,writeOnce} from './checkpoint.mjs';

const mode=process.argv[2]??'local';
if(!['local','broadcast'].includes(mode))throw Error('Use local or broadcast');
const local=mode==='local';
const require=createRequire(import.meta.url);
const sourceName='nft/rehearsal/testnet/PairArtCanary.sol';
const source=name=>readFileSync(name.startsWith('@')?require.resolve(name):new URL('../../../'+name,import.meta.url),'utf8');
const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[sourceName]:{content:source(sourceName)}},settings:{viaIR:true,evmVersion:'shanghai',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:name=>({contents:source(name)})}));
assert.deepEqual(result.errors?.filter(e=>e.severity==='error')??[],[]);
const art=result.contracts[sourceName].PairArtCanary;
const data=['trench','resident'].map(name=>readFileSync(new URL(name+'.json',import.meta.url)));
const hashes=data.map(b=>sha256(b)),sizes=data.map(b=>b.length);
const [t,r]=data.map(b=>JSON.parse(b).properties.edition);
const chain=local?(await import('ganache')).default.provider({logging:{quiet:true},chain:{chainId:31337},wallet:{deterministic:true}}):null;
try{
 const rpc=local?new BrowserProvider(chain,undefined,{cacheTimeout:-1}):new JsonRpcProvider(process.env.TRENCHES_TESTNET_RPC_URL||'https://rpc.testnet.chain.robinhood.com',undefined,{cacheTimeout:-1});
 rpc.pollingInterval=local?10:1500;
 assert.equal((await rpc.getNetwork()).chainId,local?31337n:46630n,'Wrong chain');
 if(local)await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
 assert.equal(keccak256(await rpc.getCode(registry)),keccak256(registryCode),'Wrong registry');
 if(!local && (!process.env.TRENCH_TEST_SIGNER || !process.env.TRENCH_TEST_RECIPIENT || !process.argv[3]))throw Error('Configure test signer, recipient and state file before broadcast');
 const signer=local?await rpc.getSigner(0):new Wallet(process.env.TRENCH_TEST_SIGNER,rpc);
 const recipient=local?(await rpc.getSigner(1)).address:getAddress(process.env.TRENCH_TEST_RECIPIENT);
 assert.notEqual(signer.address,recipient);assert(!/^0x0{40}$/i.test(recipient));assert.equal(await rpc.getCode(recipient),'0x');
 const statePath=local?null:resolve(process.argv[3]);
 const factory=new ContractFactory(art.abi,art.evm.bytecode.object,signer);
 const nonce=await rpc.getTransactionCount(signer.address,'pending');
 const expected={issuer:signer.address,recipient,hashes};
 const checkpoint=()=>({...expected,nonce,address:getCreateAddress({from:signer.address,nonce})});
 const state=statePath?(existsSync(statePath)?JSON.parse(readFileSync(statePath)):writeOnce(statePath,{...checkpoint(),startBlock:await rpc.getBlockNumber()})):checkpoint();
 assert.deepEqual({issuer:state.issuer,recipient:state.recipient,hashes:state.hashes},expected);
 assert.equal(state.address,getCreateAddress({from:signer.address,nonce:state.nonce}));
 const journal=statePath?new TransactionJournal(statePath,rpc,signer,state):null;
 const events={};
 async function submit(step,request,alreadyApplied=false){
   const receipt=journal?await journal.apply(step,request,alreadyApplied):await (await signer.sendTransaction(request)).wait();
   assert.equal(receipt.status,1);
   events[step]=receipt.hash;
   if(!local)console.log(step,receipt.hash,'at block',receipt.blockNumber);
   return receipt;
 }
 const deploy=await submit('deploy',await factory.getDeployTransaction(t,r,hashes,sizes),await rpc.getCode(state.address)!=='0x');
 assert.equal(deploy.contractAddress,state.address);
 const pair=new Contract(state.address,art.abi,signer);assert.equal(await pair.issuer(),signer.address);
 const birth=await pair.pairArt();
 assert.deepEqual([...birth],[BigInt(t),BigInt(r),3n,2n,...hashes]);
 const pageSize=Number(await pair.PAGE_SIZE());
 for(const [cabinet,raw] of data.entries()){
   const existing=Number(await pair.pageCount(cabinet));
   for(let off=0,index=0;off<raw.length;off+=pageSize,index++){
     const part=raw.subarray(off,off+pageSize);
     if(index<existing)assert.equal(await rpc.getCode(await pair.pages(cabinet,index)),'0x00'+part.toString('hex'));
     await submit('page'+cabinet+'-'+index,await pair.append.populateTransaction(cabinet,index,part),index<existing);
   }
 }
 let owner;
 try{owner=await pair.ownerOf(1);}catch(e){if(e.code!=='CALL_EXCEPTION')throw e;}
 const minted=await submit('mint',await pair.mint.populateTransaction(),Boolean(owner));
 const before=await readPair(rpc,pair.target,'trench',minted.blockNumber);
 assert.equal(before.controller,signer.address);
 owner=await pair.ownerOf(1);
 const transferred=await submit('transfer',await pair.transferFrom.populateTransaction(signer.address,recipient,1),owner!==signer.address);
 const after=await readPair(rpc,before.resident,'resident',transferred.blockNumber);
 assert.equal(after.controller,recipient);assert.deepEqual(after.records,before.records);
 if(local){await assert.rejects(pair.mint.staticCall());await assert.rejects(pair.tokenURI(2));}
 console.log(JSON.stringify({environment:local?'local rehearsal':'Robinhood testnet',events,...after},null,2));
}finally{if(chain)await chain.disconnect();}
