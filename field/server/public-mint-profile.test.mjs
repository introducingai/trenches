import test from 'node:test';
import assert from 'node:assert/strict';
import {mintId,sha256Bytes,verifyMintIdentity} from './public-mint-profile.mjs';
import {configuredOwnership,ownershipHttp,takePublicMintRead} from './ownership-http.mjs';
import {refreshPublicMint} from './public-mint-refresh.mjs';

const address=n=>'0x'+n.repeat(40),hash=n=>'0x'+n.repeat(64),word=n=>'0x'+BigInt(n).toString(16).padStart(64,'0');
const collector=address('2'),desk=address('5'),zero=address('0');
const p={id:mintId,chainId:46630,address:address('1'),resident:address('3'),catalogue:address('4'),
  deploymentBlock:'10',deploymentTx:hash('a'),blockHash:hash('b'),catalogueHash:hash('c'),
  creationDataSha256:await sha256Bytes('0x6301'),codeHash:await sha256Bytes('0x6001'),residentCodeHash:await sha256Bytes('0x6002')};
const config={STRATA_PUBLIC_MINT_INDEX_ENABLED:'true',STRATA_PUBLIC_MINT_PROFILE_JSON:JSON.stringify(p)};
const base='https://field.example/api/ecosystem/ownership';
function chain(overrides={}) {
 const call=(account,data)=>{
   const selector=data.slice(0,10),id=data.slice(10);
   const fixed={
    [p.address]:{'0x6e82e1bd':word(p.resident),'0x24e4013a':word(p.catalogue),'0x650b43df':'0x37b2f2cd7141c9fb8db3f7df7e6a3e566645c8523e1b4246c53bdae096eaa895'},
    [p.resident]:{'0x31fe680d':word(p.address)},[p.catalogue]:{'0xd61d4599':p.catalogueHash,'0x054f7d9c':word(1)},
    [desk]:{'0x8da5cb5b':word(collector),'0xfc0c546a':word(46630)+word(p.address).slice(2)+word(2).slice(2)}};
   if(!id)return fixed[account]?.[selector];
   assert.equal(id,word(2).slice(2),'Reader must address candidate #2');
   return (account===p.address?{'0x6352211e':word(collector),'0x94847323':word(desk),'0x4bf138e5':word(2),
     '0x3cd5b89f':word(0),'0xe80bb492':hash('7')}:{'0x6352211e':word(desk),'0xb45a3c0e':word(1)})[selector];
 };
 return async(method,params)=>{
   if(overrides[method])return overrides[method](params);
   switch(method){
    case 'eth_chainId':return '0xb626';
    case 'eth_blockNumber':return '0x19';
    case 'eth_getBlockByNumber':return {number:params[0],hash:params[0]==='0xa'?p.blockHash:hash('d')};
    case 'eth_getTransactionByHash':return {hash:p.deploymentTx,blockHash:p.blockHash,to:null,input:'0x6301'};
    case 'eth_getTransactionReceipt':return {status:'0x1',blockNumber:'0xa',blockHash:p.blockHash,contractAddress:p.address,transactionHash:p.deploymentTx};
    case 'eth_getCode':return ({[p.address]:'0x6001',[p.resident]:'0x6002',[desk]:'0x6003'})[params[0]];
    case 'eth_call':return call(params[0].to,params[0].data);
    case 'eth_getLogs':return [{
      address:p.address,blockNumber:'0xb',logIndex:'0x2',blockHash:hash('d'),transactionHash:hash('e'),removed:false,data:'0x',
      topics:['0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef',word(zero),word(collector),word(2)]}];
    default:throw Error('Unexpected method '+method);
   }
 };
}
const fixture=(rpc)=>async(_url,{body})=>{
 const {id,method,params}=JSON.parse(body);return Response.json({id,result:await rpc(method,params)});
};
function db(){
 const rows=new Map();
 return {load:async(_chain,contract)=>rows.get(contract)??null,
  commit:async(index,revision)=>{assert.equal(revision,rows.get(index.contract)?.revision??0);rows.set(index.contract,{index,revision:revision+1});return true;}};
}
test('unconfigured and malformed profiles never enable collection discovery',async()=>{
 for(const env of [{},config,{...config,STRATA_PUBLIC_MINT_PROFILE_JSON:'{}'}]){
  const service=configuredOwnership(env,db(),fixture(chain()));
  const health=await service.health();
  assert.equal(health.length,env===config?1:0);
  assert.equal((await service.discover(mintId,collector)).state,env===config?'unavailable':'not-configured');
 }
});
test('canonical receipt gates indexing; #2 is discovered and its locked pair is independently confirmed',async()=>{
 const store=db(),rpc=chain();
 const pinnedCalls=[];
 const service=configuredOwnership(config,store,fixture(async(method,args)=>{
  if((method==='eth_call'||method==='eth_getCode')&&typeof args[1]==='object')pinnedCalls.push(args[1]);
  return rpc(method,args);
 }));
 assert.equal((await service.refresh(mintId)).state,'updated');
 const snapshot=await service.discover(mintId,collector);
 assert.equal(snapshot.chainId,46630);assert.equal(snapshot.contract,p.address);
 assert.equal(snapshot.assets[0].tokenId,'2');
 const url=new URL(base+'/pair');url.search=new URLSearchParams({collection:mintId,tokenId:'2',block:snapshot.block});
 const pair=await (await ownershipHttp(new Request(url),service)).json();
 assert(pinnedCalls.length>=10);assert(pinnedCalls.every(tag=>tag.requireCanonical===true&&tag.blockHash===snapshot.blockHash));
 assert.equal(pair.state,'verified-pair');assert.equal(pair.desk,desk);assert.equal(pair.residentOwner,desk);
 assert.equal(pair.owner,collector);assert.equal(pair.deskController,collector);assert.equal(pair.locked,true);
 assert.equal(pair.mintKeyCommitment,word(0));assert.equal(pair.currentKeyCommitment,hash('7'));assert.equal(pair.blockHash,snapshot.blockHash);
 assert.equal((await service.pair(mintId,'1',snapshot.block)).state,'not-indexed');
 assert.equal((await service.pair(mintId,'2','11')).state,'unavailable');
 const failed=configuredOwnership(config,store,fixture(chain({eth_getBlockByNumber:async([number])=>({number,hash:hash('f')})})));
 await assert.rejects(failed.pair(mintId,'2',snapshot.block),/reorganized/);
 for(const partial of [{creationDataSha256:hash('f')},{codeHash:hash('f')},{blockHash:hash('f')},{resident:address('9')}]){
   await assert.rejects(verifyMintIdentity({...p,...partial},rpc,'13'));
 }
});
test('refresh accepts just the configured profile and verified workflow identity',async()=>{
 const store=db(),rpc=fixture(chain());
 const url=base+'/refresh?collection='+mintId;
 const req=(body,headers={})=>new Request(url,{method:'POST',headers,body:JSON.stringify(body)});
 const job={id:mintId,contract:p.address,deploymentTx:p.deploymentTx,checkpoint:null};
 assert.equal((await refreshPublicMint(req(job),config,store)).status,403);
 const headers={'x-strata-identity':'Bearer test'};
 assert.equal((await refreshPublicMint(req(job,headers),config,store,async()=>false,rpc)).status,403);
 const auth=async(_req,digest,_cache,publicMint)=>publicMint===true&&/^[a-f0-9]{64}$/.test(digest);
 assert.equal((await refreshPublicMint(req({...job,contract:address('f')},headers),config,store,auth,rpc)).status,409);
 assert.equal((await refreshPublicMint(req(job,headers),config,store,auth,rpc)).status,200);
 assert.equal((await refreshPublicMint(req(job,headers),config,store,auth,rpc)).status,409);
});

test('public reads use the keyless endpoint, bound calls per isolate and pause on 429',async()=>{
 const original=Date.now(),period=(Math.floor(original/60000)+3)*60000;
 for(let i=0;i<300;i++)takePublicMintRead(period);
 assert.throws(()=>takePublicMintRead(period),/budget/);
 takePublicMintRead(period+60000);
 const logged=[];
 const api=configuredOwnership({...config,STRATA_PUBLIC_MINT_RPC_URL:'https://private.invalid'},db(),async(url)=>{
   logged.push(url);return new Response(null,{status:429});
 });
 await assert.rejects(api.refresh(mintId),/RPC unavailable/);
 await assert.rejects(api.refresh(mintId),/budget/);
 assert.deepEqual(logged,['https://rpc.testnet.chain.robinhood.com/']);
});
