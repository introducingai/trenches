// Compare reviewed, unsigned creation data and proposed public pins to a mined Robinhood testnet creation.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateMintProfile,verifyMintIdentity,sha256Bytes} from '../server/public-mint-profile.mjs';

const [config,creationFile]=process.argv.slice(2);
assert(config&&creationFile,'Usage: node field/scripts/verify-public-mint.mjs PINS.json REVIEWED_CREATION.json');
const profile=validateMintProfile(JSON.parse(await readFile(config,'utf8')));
const creation=JSON.parse(await readFile(creationFile,'utf8'));
assert.equal(creation.to,null);
assert.equal(Number(creation.chainId),46630);
assert.equal(await sha256Bytes(creation.data),profile.creationDataSha256.toLowerCase(),'Input differs from the reviewed mint build');
const endpoint=process.env.STRATA_PUBLIC_MINT_RPC_URL||'https://rpc.testnet.chain.robinhood.com';
assert.equal(new URL(endpoint).protocol,'https:');
async function rpc(method,params) {
  const response=await fetch(endpoint,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(15000)});
  assert(response.ok,method+' HTTP '+response.status);
  const answer=await response.json();
  assert(answer.id===1&&answer.result!=null,method+' unavailable');
  return answer.result;
}
const tip=BigInt(await rpc('eth_blockNumber',[])), block=tip-12n;
assert(block>=BigInt(profile.deploymentBlock),'Waiting for twelve successor blocks');
const pinned=await rpc('eth_getBlockByNumber',['0x'+block.toString(16),false]);
await verifyMintIdentity(profile,rpc,block);
assert.equal((await rpc('eth_getBlockByNumber',[pinned.number,false])).hash,pinned.hash);
console.log(JSON.stringify({profile,verifiedBlock:block.toString(),verifiedBlockHash:pinned.hash},null,2));
