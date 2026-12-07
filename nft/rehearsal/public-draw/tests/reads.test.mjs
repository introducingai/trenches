import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {ZeroAddress, keccak256} from 'ethers';
import {registry,registryCode} from '../../../scripts/registry.mjs';
import {fetchArchive,inspectDraw} from '../operator/controller.mjs';

const chainHash='04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3';
const vectors=JSON.parse(await readFile(new URL('../beacon/rounds.json',import.meta.url),'utf8'));
const manifest={chainId:46630,size:4,registry:{address:registry,codeHash:keccak256(registryCode)}};
const hash='0x'+'12'.repeat(32);

test('watching an absent draw uses pinned, read-only RPC queries without a wallet',async()=>{
  const calls=[];
  const rpc=async(method,params)=>{
    calls.push(method);
    if(method==='eth_chainId')return '0xb626';
    if(method==='eth_getBlockByNumber')return {number:'0x7b',hash,timestamp:'0x65000000'};
    if(method==='eth_getCode'){
      assert.equal(params[1],'0x7b');
      return params[0]===registry?registryCode:'0x';
    }
    assert.fail('Unexpected RPC method '+method);
  };
  const state=await inspectDraw({rpc,manifest,address:ZeroAddress});
  assert.equal(state.phase,'undeployed');
  assert.equal(state.block,123);
  assert.equal(state.blockHash,hash);
  assert.deepEqual(calls.sort(),['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_getCode'].sort());
});

test('a missing registry or wrong network blocks read-only inspection',async()=>{
  function rpc(chain,code){return async(method)=>{
    if(method==='eth_chainId')return chain;
    if(method==='eth_getBlockByNumber')return {number:'0x7b',hash,timestamp:'0x65000000'};
    if(method==='eth_getCode')return code;
    assert.fail(method);
  }}
  await assert.rejects(inspectDraw({rpc:rpc('0x1',registryCode),manifest,address:ZeroAddress}),/testnet/);
  await assert.rejects(inspectDraw({rpc:rpc('0xb626','0x'),manifest,address:ZeroAddress}),/registry/);
});

test('archive failover keeps the committed round and rejects an unrelated signature/hash pair',async()=>{
  const desired=vectors.find(x=>x.round===1_000_000);
  const other=vectors.find(x=>x.round===1_000_001);
  const trials=[other,{...desired,signature:other.signature},desired];
  const urls=[];
  const proof=await fetchArchive(desired.round,{chainHash},async(url,options)=>{
    assert.equal(options.credentials,'omit');
    assert.ok(url.endsWith('/'+chainHash+'/public/'+desired.round));
    urls.push(url);
    return new Response(JSON.stringify(trials.shift()),{status:200});
  });
  assert.equal(proof,'0x'+desired.signature.replace(/^0x/,''));
  assert.equal(new Set(urls).size,3);
  await assert.rejects(fetchArchive(desired.round,{chainHash},async()=>new Response('',{status:404})),/unavailable/);
});
