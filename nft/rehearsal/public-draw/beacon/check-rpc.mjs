import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {readFileSync} from 'node:fs';
import {Interface, keccak256, sha256} from 'ethers';
import {compileBeaconProbe} from './probe.mjs';

const endpoint = 'https://rpc.testnet.chain.robinhood.com';
const beaconId = '04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3';
const relay = 'https://api.drand.sh/'+beaconId;
const router = '0x29FF07D37ad8920f52f09A91A19979fBb841f6eb';
const routerAbi = new Interface(['function proveRound(bytes signature,uint64 roundNumber)']);
const curl = promisify(execFile);
async function getJson(url, payload) {
  const args = ['--silent','--show-error','--fail','--max-time','35','--retry','2'];
  if (payload) args.push('-H','Content-Type: application/json','--data-binary','@-');
  if (!payload) return JSON.parse((await curl('curl',[...args,url],{maxBuffer:1024*1024})).stdout);
  const result = curl('curl',[...args,url],{maxBuffer:1024*1024});
  result.child.stdin.end(JSON.stringify(payload));
  return JSON.parse((await result).stdout);
}
const request = (id,method,params)=>({jsonrpc:'2.0',id,method,params});
const [head, info] = await Promise.all([
  getJson(endpoint,[request('chain','eth_chainId',[]),request('block','eth_getBlockByNumber',['latest',false])]),
  getJson(relay+'/info')
]);
const byId = results => new Map(results.map(row=>[row.id,row]));
const hs = byId(head);
assert.equal(Number(hs.get('chain').result),46630);
const block = hs.get('block').result;
assert.equal(info.hash,beaconId);
assert.equal(info.schemeID,'bls-bn254-unchained-on-g1');
assert.equal(info.period,3);
assert.equal(info.genesis_time,1727521075);
assert.equal(info.public_key,'07e1d1d335df83fa98462005690372c643340060d205306a9aa8106b6bd0b3820557ec32c2ad488e4d4f6008f89a346f18492092ccc0d594610de2732c8b808f0095685ae3a85ba243747b1b2f426049010f6b73a0cf1d389351d5aaaa1047f6297d3a4f9749b33eb2d904c9d9ebf17224150ddd7abd7567a9bec6c74480ee0b');
const recentRound = Math.floor((Number(block.timestamp)-info.genesis_time-60)/info.period)+1;
const recent = await getJson(relay+'/public/'+recentRound);
assert.equal(recent.round,recentRound);
const data = compileBeaconProbe();
const libraryCall = (id,round,signature) => request(id,'eth_call',[{gas:'0x989680',data:data(round,signature)},block.number]);
const routerCall = (id,round,signature) => request(id,'eth_call',[{gas:'0x989680',to:router,
  data:routerAbi.encodeFunctionData('proveRound',[signature,round])},block.number]);
const fixture = JSON.parse(readFileSync(new URL('./rounds.json',import.meta.url),'utf8'))[0];
const checks = [request('code','eth_getCode',[router,block.number])];
for (const [id,vector] of [['historical',fixture],['recent',recent]]) {
  const sig = '0x'+vector.signature;
  assert.equal(sha256(sig),'0x'+vector.randomness);
  checks.push(libraryCall(id,vector.round,sig),routerCall(id+'Router',vector.round,sig));
}
const wrongRound = recent.round+1;
const signature = '0x'+recent.signature;
checks.push(libraryCall('wrongRound',wrongRound,signature),routerCall('wrongRoundRouter',wrongRound,signature),
  libraryCall('tampered',recent.round,'0x'+'00'.repeat(64)));
const results = byId(await getJson(endpoint,checks));
for (const [id,vector] of [['historical',fixture],['recent',recent]]) {
  assert.equal(results.get(id).result,'0x'+vector.randomness);
  assert.equal(results.get(id+'Router').result,'0x');
}
for (const id of ['wrongRound','wrongRoundRouter','tampered']) {
  assert.match(results.get(id).error?.message ?? '',/revert/i);
}
const code = results.get('code').result;
assert.equal(keccak256(code),'0xba49e13547b2a9df26ead3a039df18a9823c300bd1f9ccc8dd79fdaad953904a',
  'The public comparison router code has changed');
console.log(JSON.stringify({chainId:46630,rpc:endpoint,block:Number(block.number),blockHash:block.hash,
  blockTimestamp:Number(block.timestamp),beaconId,scheme:info.schemeID,genesisTime:info.genesis_time,period:info.period,
  relay,verifiedRounds:[fixture,recent],probe:'constructor eth_call',comparisonRouter:router,
  comparisonRuntimeHash:keccak256(code),wrongRoundRejected:true,tamperedProofRejected:true},null,2));
