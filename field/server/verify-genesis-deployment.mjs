import assert from 'node:assert/strict';
import {genesisDeployments} from '../../storefront/public/deployment-registry.mjs';
import {genesisRecord} from './genesis-record.mjs';
const [d] = genesisDeployments;
const url = process.env.STRATA_GENESIS_RPC_URL || 'https://rpc.testnet.chain.robinhood.com';
async function read(method,params) {
  const response = await fetch(url,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:1,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(15000)});
  assert.ok(response.ok,method+' HTTP '+response.status);
  const data=await response.json();
  assert.ok(data.result,method+' missing result');
  return data.result;
}
assert.equal(Number(await read('eth_chainId',[])),d.chainId);
const [creation,opening]=await Promise.all([d.deploymentTx,d.openingTx].map(hash=>read('eth_getTransactionReceipt',[hash])));
for(const [receipt,hash] of [[creation,d.deploymentTx],[opening,d.openingTx]]) {
  assert.equal(receipt.transactionHash,hash);
  assert.equal(receipt.status,'0x1');
  assert.equal((await read('eth_getBlockByNumber',[receipt.blockNumber,false])).hash,receipt.blockHash);
}
assert.equal(Number(creation.blockNumber),d.deploymentBlock);
assert.equal(creation.contractAddress.toLowerCase(),d.trench.toLowerCase());
assert.equal(opening.to.toLowerCase(),d.trench.toLowerCase());
const response=await genesisRecord(new Request('https://field.example/api/ecosystem/genesis'),{STRATA_GENESIS_RPC_URL:url,STRATA_GENESIS_TRENCH:d.trench,STRATA_GENESIS_RESIDENT:d.resident});
assert.equal(response.status,200,'Genesis custody read');
console.log(await response.json());
