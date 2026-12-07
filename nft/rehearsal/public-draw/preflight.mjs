import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { getBytes, keccak256 } from 'ethers';

const officialRpc = 'https://rpc.testnet.chain.robinhood.com';
const readMethods = new Set(['eth_chainId','eth_getBlockByNumber','eth_getCode','eth_call','eth_estimateGas']);

function strippedRuntime(code, ranges) {
  const bytes = getBytes(code).slice();
  for (const refs of Object.values(ranges)) for (const {start,length} of refs) {
    assert.ok(start>=0 && start+length<=bytes.length, 'Public simulated runtime length differs from release');
    bytes.fill(0,start,start+length);
  }
  return keccak256(bytes);
}

// Accepts no signer, private key or signed transaction. Restricts the exact RPC methods.
export async function preflight(manifest, endpoint = officialRpc) {
  let id=0;
  async function rpc(method, params=[]) {
    assert.ok(readMethods.has(method));
    const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({id:++id,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(75_000)});
    if(!response.ok) throw Error(method+' HTTP '+response.status);
    const json=await response.json();
    if(json.error) throw Error(method+' '+json.error.message);
    return json.result;
  }
  const chainId=Number(await rpc('eth_chainId'));
  assert.equal(chainId,46630);
  assert.equal(manifest.chainId,chainId);
  const block=await rpc('eth_getBlockByNumber',['latest',false]);
  const tx={from:'0x000000000000000000000000000000000000dEa1',value:'0x0',data:manifest.contract.deployData};
  const [code,simulated,estimate]=await Promise.all([
    rpc('eth_getCode',[manifest.registry.address,block.number]),rpc('eth_call',[tx,block.number]),
    rpc('eth_estimateGas',[tx,block.number])]);
  assert.equal(keccak256(code),manifest.registry.codeHash);
  assert.equal(getBytes(simulated).length,getBytes(manifest.contract.runtimeCode.object).length);
  const runtime=manifest.contract.runtimeCode;
  const runtimeHash=strippedRuntime(runtime.object,runtime.immutableReferences);
  assert.equal(strippedRuntime(simulated,runtime.immutableReferences),runtimeHash);
  assert.equal((await rpc('eth_getBlockByNumber',[block.number,false])).hash,block.hash);
  const estimatedDeploymentGas=Number(BigInt(estimate));
  assert.ok(Number.isSafeInteger(estimatedDeploymentGas) && estimatedDeploymentGas>0);
  return {schema:'trenches/public-draw-preflight/1',network:'Robinhood Chain testnet',chainId,block:Number(block.number),
    blockHash:block.hash,blockTimestamp:Number(block.timestamp),creationHash:keccak256(tx.data),
    runtimeHashExcludingImmutables:runtimeHash,runtimeBytes:getBytes(simulated).length,
    registry:manifest.registry,estimatedDeploymentGas,broadcastTransactions:0};
}

if(process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const [, , input, output] = process.argv;
  if (!input) throw Error('Usage: node preflight.mjs MANIFEST_JSON [OUTPUT.json]');
  const result=JSON.stringify(await preflight(JSON.parse(readFileSync(resolve(input))),
    process.env.TRENCHES_TESTNET_RPC_URL || officialRpc),null,2)+'\n';
  if(output) writeFileSync(resolve(output),result); else process.stdout.write(result);
}
