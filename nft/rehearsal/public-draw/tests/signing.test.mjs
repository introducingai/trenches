import assert from 'node:assert/strict';
import {before,test} from 'node:test';
import {readFile} from 'node:fs/promises';
import ganache from 'ganache';
import {getAddress} from 'ethers';
import {registry,registryCode} from '../../../scripts/registry.mjs';
import {buildPublicManifest} from '../manifest.mjs';
import {createDrawController,inspectDraw} from '../operator/controller.mjs';

let manifest;
before(async()=>{
  manifest=process.env.TRENCH_DRAW_TEST_MANIFEST ?
    JSON.parse(await readFile(process.env.TRENCH_DRAW_TEST_MANIFEST,'utf8')) : await buildPublicManifest();
});
function store(){
  const rows=new Map();
  return {getItem:k=>rows.get(k)??null,setItem:(k,v)=>rows.set(k,String(v)),removeItem:k=>rows.delete(k)};
}
async function setup(t){
  const provider=ganache.provider({chain:{chainId:46630,networkId:46630,hardfork:'shanghai'},logging:{quiet:true},wallet:{deterministic:true}});
  t.after(()=>provider.disconnect());
  const rpc=(method,params=[])=>provider.request({method,params});
  await rpc('evm_setAccountCode',[registry,registryCode]);
  const accounts=(await rpc('eth_accounts')).map(getAddress);
  const state={account:accounts[0],chainId:'0xb626',mode:'normal',sent:[]};
  const wallet={request:async ({method,params=[]})=>{
    if(method==='eth_accounts')return [state.account];
    if(method==='eth_chainId')return state.chainId;
    if(method==='eth_sendTransaction' && state.mode==='reject')throw Object.assign(Error('User rejected request'),{code:4001});
    const result=await rpc(method,params);
    if(method==='eth_sendTransaction'){
      state.sent.push({request:params[0],hash:result});
      if(state.mode==='lost')throw Error('Wallet response lost');
    }
    return result;
  }};
  const storage=store();
  const controller=()=>createDrawController({wallet,manifest,storage});
  return {controller,state,rpc,accounts,storage};
}
test('a rejected or changed wallet cannot send a deployment on behalf of the original issuer',async t=>{
  const {controller,state,accounts}=await setup(t);
  const c=controller();
  state.chainId='0x1';
  await assert.rejects(c.prepareDeployment(),/testnet/);
  state.chainId='0xb626';
  const address=await c.prepareDeployment();
  const {action}=await c.next(address);
  state.account=accounts[1];
  await assert.rejects(c.send(address,action),/account changed/i);
  state.account=accounts[0]; state.mode='reject';
  await assert.rejects(c.send(address,action),e=>e.code===4001);
  assert.equal(c.getPending(address),null);
  assert.equal(state.sent.length,0);
});

test('double review submissions and an interrupted page cannot duplicate a deployment',async t=>{
  const {controller,state,rpc}=await setup(t);
  const c=controller(), address=await c.prepareDeployment();
  const {action}=await c.next(address);
  state.mode='lost';
  const outcomes=await Promise.allSettled([c.send(address,action),c.send(address,action)]);
  assert.equal(outcomes.filter(x=>x.status==='fulfilled').length,0);
  assert.equal(state.sent.length,1);
  assert.equal(state.sent[0].request.to??null,null);
  assert.equal(BigInt(state.sent[0].request.value),0n);
  const restored=controller();
  const next=await restored.next(address);
  assert.equal(next.state.phase,'artwork');assert.ok(next.action.id.startsWith('page'));
  assert.equal(restored.getPending(address),null);
  assert.equal(restored.getLatest(address).hash,state.sent[0].hash);
  assert.equal(next.state.creation.hash,state.sent[0].hash);
  assert.equal(state.sent.length,1);
  const observed=await inspectDraw({rpc,manifest,address});
  assert.equal(observed.creation.hash,state.sent[0].hash);
  assert.equal(observed.blockHash,next.state.blockHash);
  const invalid='0x'+'ab'.repeat(32);
  await assert.rejects(inspectDraw({rpc,manifest,address,deploymentHash:invalid}),/published four-pair contract/);
});

test('issuer can recover a deployment preview after an unrelated transaction spends its nonce',async t=>{
  const {controller,state,accounts,rpc}=await setup(t);
  const c=controller(), old=await c.prepareDeployment();
  const unrelated=await rpc('eth_sendTransaction',[{from:accounts[0],to:accounts[1],value:'0x0'}]);
  assert.equal(Number((await rpc('eth_getTransactionReceipt',[unrelated])).status),1);
  const stopped=await c.next(old);
  assert.equal(stopped.action,null);
  const replacement=await c.recoverDeployment();
  assert.notEqual(replacement,old);
  const fresh=await c.next(replacement);
  assert.equal(fresh.action.id,'deploy');assert.equal(fresh.action.nonce,1);
  assert.equal(state.sent.length,0);
});
