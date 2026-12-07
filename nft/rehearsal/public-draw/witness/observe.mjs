import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {readFileSync, writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {promisify} from 'node:util';
import {AbiCoder, id, keccak256, sha256, toUtf8Bytes} from 'ethers';
import {compileBeaconProbe} from '../beacon/probe.mjs';

const run = promisify(execFile);
const rpcUrl = 'https://rpc.testnet.chain.robinhood.com';
const coder = AbiCoder.defaultAbiCoder();
const read = name => readFileSync(new URL(name, import.meta.url), 'utf8');

async function getJson(url, body) {
  const args = ['--fail-with-body','--silent','--show-error','--max-time','30'];
  if (body) args.push('-H','Content-Type: application/json','--data-binary',JSON.stringify(body));
  const {stdout} = await run('curl',[...args,url],{maxBuffer:1024*1024});
  return JSON.parse(stdout);
}

async function rpc(method, params) {
  const reply = await getJson(rpcUrl,{jsonrpc:'2.0',id:1,method,params});
  if (reply.error) throw Error(method + ' failed: ' + reply.error.message);
  return reply.result;
}

async function archive(commitment) {
  const attempts = [];
  for (const host of ['api.drand.sh','api2.drand.sh','api3.drand.sh']) {
    try {
      const url = 'https://' + host + '/' + commitment.networkHash + '/public/' + commitment.round;
      const record = await getJson(url);
      assert.equal(record.round, commitment.round);
      assert.match(record.signature, /^[0-9a-f]{128}$/i);
      assert.equal(sha256('0x'+record.signature), '0x'+record.randomness);
      return record;
    } catch (err) { attempts.push(host + ': ' + err.message); }
  }
  throw Error('The committed round is unavailable. Retry the same round. ' + attempts.join(' / '));
}

// This publishing preview uses its own domain. An NFT batch binds the actual
// sale address and reservation close to its draw inside PublicDraw.sol.
export function previewDraw(commitment, randomness) {
  const seed = keccak256(coder.encode(['bytes32','uint256','bytes32','uint64','bytes32'],
    [id(commitment.seedDomain),commitment.chainId,commitment.catalogueRoot,commitment.round,randomness]));
  const orders = [commitment.trenchIds,commitment.residentIds].map((pool, kind) => {
    const ids = [...pool];
    for (let i=ids.length-1; i>0; i--) {
      const word=keccak256(coder.encode(['bytes32','uint8','uint256'],[seed,kind,i]));
      const j=Number(BigInt(word)%BigInt(i+1));
      [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
  });
  return {seed,pairs:orders[0].map((trench,i)=>({seat:i+1,trench,resident:orders[1][i]}))};
}

async function observe(commitment, blockTag) {
  const batch = JSON.parse(read('../../batch/receipt.json'));
  assert.deepEqual(commitment.trenchIds,batch.catalogue.trenchIds);
  assert.deepEqual(commitment.residentIds,batch.catalogue.residentIds);
  assert.equal(commitment.catalogueRoot,batch.catalogue.hash);
  assert.equal(Date.parse(commitment.scheduledUTC)/1000,1727521075+3*(commitment.round-1));
  assert.equal(commitment.networkHash,'04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3');
  assert.equal(commitment.chainId,46630);
  assert.equal(Number(await rpc('eth_chainId',[])),commitment.chainId);
  const pulse = await archive(commitment);
  const block = await rpc('eth_getBlockByNumber',[blockTag,false]);
  assert.ok(block && Number(block.timestamp)*1000>=Date.parse(commitment.scheduledUTC));
  const signature = '0x'+pulse.signature;
  const payload = compileBeaconProbe()(commitment.round,signature);
  const randomness = await rpc('eth_call',[{data:payload,gas:'0x1312d00'},block.number]);
  assert.equal(randomness,sha256(signature),'Robinhood verifier did not accept the exact drand signature');
  assert.equal((await rpc('eth_getBlockByNumber',[block.number,false])).hash,block.hash);
  return {schema:'trenches/public-beacon-observation/1',scope:'Published preview, read-only Robinhood testnet verification; no minted NFTs',
    commitmentSha256:sha256(toUtf8Bytes(read('commitment.json'))),chainId:commitment.chainId,round:commitment.round,
    networkHash:commitment.networkHash,signature,randomness,verification:{rpc:rpcUrl,method:'eth_call',block:Number(block.number),
      blockHash:block.hash,timestampUTC:new Date(Number(block.timestamp)*1000).toISOString(),callDataKeccak256:keccak256(payload)},
    ...previewDraw(commitment,randomness)};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const [mode,path] = process.argv.slice(2);
  if (!['record','verify'].includes(mode) || !path) throw Error('Usage: node observe.mjs record|verify receipt.json');
  const baseline = mode==='verify' ? JSON.parse(readFileSync(path,'utf8')) : null;
  const blockTag = baseline ? '0x'+baseline.verification.block.toString(16) : 'latest';
  const result = await observe(JSON.parse(read('commitment.json')),blockTag);
  if (mode==='record') writeFileSync(path,JSON.stringify(result,null,2)+'\n');
  else assert.deepEqual(result,baseline,'Public observation differs');
  console.log('Verified round',result.round,'at Robinhood testnet block',result.verification.block,JSON.stringify(result.pairs));
}
