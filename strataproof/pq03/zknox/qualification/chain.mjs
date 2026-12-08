// All network methods below are read-only. The only code override is the shared PQ-03 test meter.
import assert from 'node:assert/strict';
import {createPublicKey, verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {parseArgs} from 'node:util';
import {setTimeout as pause} from 'node:timers/promises';
import {createMeter} from '../../benchmark/meter.mjs';

const {AbiCoder, Interface, getAddress, getBytes, hexlify, id, keccak256, sha256, toQuantity, zeroPadValue} =
  createRequire(new URL('../package.json', import.meta.url))('ethers');
const {values} = parseArgs({options:{block:{type:'string'}, witness:{type:'boolean',default:false}}});
const base = path => new URL(path, import.meta.url);
const json = async path => JSON.parse(await readFile(base(path), 'utf8'));
const [manifest, artifact, bench, pressArtifact, corpus] = await Promise.all([
  '../../prior-deploy/deployments.json', '../artifact.json', '../../../pq01/adoption/benchmark/robinhood.json',
  '../../../pq01/adoption/contract/artifact.json', '../../corpus/vectors.json'
].map(json));
const endpoint = process.env.RH_TESTNET_RPC || 'https://rpc.testnet.chain.robinhood.com';
const methods = new Set(['eth_chainId', 'eth_getBlockByNumber', 'eth_getTransactionByHash', 'eth_getTransactionReceipt', 'eth_getCode', 'eth_call', 'eth_simulateV1']);
let serial = 0;
async function rpc(method, params = []) {
  assert(methods.has(method));
  const id = ++serial;
  for (let attempt = 0; ; attempt++) {
    const response = await fetch(endpoint, {method:'POST', headers:{'content-type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0', id, method, params}), signal:AbortSignal.timeout(45000)});
    if (!response.ok) {
      if (attempt < 3 && [429, 502, 503, 504].includes(response.status)) {
        const seconds = Number(response.headers.get('retry-after')) || 3 * 2 ** attempt;
        await pause(Math.min(seconds, 60) * 1000);
        continue;
      }
      throw Error(method + ' HTTP ' + response.status);
    }
    const data = await response.json();
    assert.equal(data.id, id);
    if (data.error || data.result == null) throw Error(method + ' ' + JSON.stringify(data.error || 'missing result'));
    return data.result;
  }
}
assert.equal(Number(await rpc('eth_chainId')), 46630);
const snapshot = await rpc('eth_getBlockByNumber', [values.block ? toQuantity(BigInt(values.block)) : 'latest', false]);
const tag = {blockHash:snapshot.hash, requireCanonical:true};
const coder = AbiCoder.defaultAbiCoder();
async function mined(hash) {
  const [receipt, tx] = await Promise.all([rpc('eth_getTransactionReceipt', [hash]), rpc('eth_getTransactionByHash', [hash])]);
  const block = await rpc('eth_getBlockByNumber', [receipt.blockNumber, false]);
  assert.equal(block.hash, receipt.blockHash);
  assert.equal(block.transactions[Number(receipt.transactionIndex)], hash);
  assert.equal(tx.hash, hash);
  assert.equal(tx.blockHash, receipt.blockHash);
  assert.equal(tx.transactionIndex, receipt.transactionIndex);
  assert.equal(receipt.transactionHash, hash);
  assert.equal(receipt.status, '0x1');
  assert(BigInt(receipt.blockNumber) <= BigInt(snapshot.number));
  return {tx, receipt};
}
async function view(address, api, name, args = []) {
  const data = api.encodeFunctionData(name, args);
  const result = await rpc('eth_call', [{to:address, data}, tag]);
  return api.decodeFunctionResult(name, result)[0];
}
const components = Object.fromEntries(manifest.deployments.map(c => [c.role, c]));
const helper = components['keccak-helper'].address;
const upstream = components['upstream-verifier'].address;
const adapter = components['match-adapter'].address;
const materializations = [
  ['keccak-helper', artifact.components.helper, {}],
  ['upstream-verifier', artifact.components.verifier, {25:helper}],
  ['match-adapter', artifact.components.adapter, {47:upstream, 49:helper}],
];
const runtimes = [];
for (const [role, compiled, bindings] of materializations) {
  const item = components[role];
  const {tx, receipt} = await mined(item.transactionHash);
  const suffix = item.constructorDependency ? coder.encode(['address'], [item.constructorDependency]).slice(2) : '';
  assert.equal(tx.to, null);
  assert.equal(getAddress(receipt.contractAddress), item.address);
  assert(tx.input === compiled.bytecode + suffix, role + ' constructor input');
  const bytes = getBytes(compiled.runtimeTemplate);
  assert.deepEqual(Object.keys(compiled.immutableReferences).sort(), Object.keys(bindings).sort());
  for (const [symbol, refs] of Object.entries(compiled.immutableReferences)) {
    for (const {length, start} of refs) {
      assert.equal(length, 32);
      assert(bytes.slice(start, start + length).every(x => x === 0));
      bytes.set(getBytes(zeroPadValue(bindings[symbol], length)), start);
    }
  }
  const code = await rpc('eth_getCode', [item.address, tag]);
  assert(code === hexlify(bytes), role + ' full runtime mismatch');
  runtimes.push({role, address:item.address, transactionHash:tx.hash, bytes:bytes.length, runtimeKeccak256:keccak256(code)});
}
const pressApi = new Interface(pressArtifact.abi);
const registry = new Interface(artifact.components.adapter.abi);
const verifierApi = new Interface(artifact.components.verifier.abi);
const select = name => bench.transactions.find(t => t.step === name).transactionHash;
const [setup, creation, opening] = await Promise.all(['keySetup', 'deployPress', 'open'].map(x => mined(select(x))));
assert.equal(creation.tx.to, null);
assert.equal(getAddress(creation.receipt.contractAddress), bench.press);
assert.equal(getAddress(setup.tx.to), adapter);
assert.equal(getAddress(opening.tx.to), bench.press);
const [key] = registry.decodeFunctionData('prepareKey', setup.tx.input);
const [header, openKey, signature] = pressApi.decodeFunctionData('open', opening.tx.input);
assert.equal(openKey, key);
const controller = keccak256(key);
assert.equal(controller, bench.controllerKeyHash);
assert(creation.tx.input === pressArtifact.bytecode + pressApi.encodeDeploy([bench.edition, controller, 16n]).slice(2));
const pressCode = await rpc('eth_getCode', [bench.press, tag]);
assert(pressCode === pressArtifact.deployedBytecode);
runtimes.push({role:'prepared-press', address:bench.press, transactionHash:creation.tx.hash, bytes:getBytes(pressCode).length, runtimeKeccak256:keccak256(pressCode)});
assert.equal(await view(bench.press, pressApi, 'VERIFIER'), adapter);
assert.equal(await view(adapter, registry, 'upstream'), upstream);
assert.equal(await view(adapter, registry, 'helper'), helper);
assert.equal(await view(upstream, verifierApi, 'f1600Helper'), helper);
const digest = keccak256(coder.encode(
  ['bytes32','bytes32','uint256','address','bytes32','bytes32','uint16','tuple(uint64,uint64,uint48,uint48,uint8,bytes32)'],
  [id('StrataPressOpenV1'), id('strata.pq01.expiring-press.zknox.v2'), 46630, bench.press, bench.edition, controller, 16, header]
));
assert.equal(opening.receipt.logs.length, 1);
const event = pressApi.parseLog(opening.receipt.logs[0]);
assert.equal(getAddress(opening.receipt.logs[0].address), bench.press);
assert.equal(event.name, 'Opened');
assert.equal(event.args[3], digest);
assert.equal(digest, bench.openingDigest);
const spkiPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
const pk = createPublicKey({format:'der', type:'spki', key:Buffer.concat([spkiPrefix, getBytes(key)])});
assert.equal(pk.asymmetricKeyType, 'ml-dsa-65');
for (const [context, expected] of [['0x', true], ['0x01', false]]) {
  assert.equal(verify(null, getBytes(digest), {key:pk, context:Buffer.from(getBytes(context))}, getBytes(signature)), expected);
  assert.equal(await view(adapter, registry, 'verifyRaw', [key, digest, context, signature]), expected);
}
assert.equal(await view(adapter, registry, 'verifyPrepared', [sha256(key), digest, signature]), true);
if (values.witness) {
  console.log(JSON.stringify({tx:opening.tx.hash, pk:key, digest, signature}));
} else {
  const meter = createMeter({rpc, blockTag:snapshot.number});
  const accepted = [], rejected = [];
  for (const vector of corpus.cases) {
    const {valid} = await meter.measureCase({address:adapter, keyMode:'prepared', case:vector});
    assert.equal(valid, vector.expected, vector.id);
    (valid ? accepted : rejected).push(vector.id);
  }
  assert.equal(accepted.length, 9);
  assert.equal(rejected.length, 12);
  assert.equal((await rpc('eth_getBlockByNumber', [snapshot.number, false])).hash, snapshot.hash);
  console.log(JSON.stringify({chainId:46630, blockNumber:Number(snapshot.number), blockHash:snapshot.hash,
    publicCorpus:{method:'eth_simulateV1 with the deployed adapter', accepted, rejected}, runtimeAndCreationBytesMatched:runtimes,
    pq01:{openingTx:opening.tx.hash, openingBlock:Number(opening.tx.blockNumber), digest, keyBytes:getBytes(key).length,
      signatureBytes:getBytes(signature).length, emptyContextOpenSslAndBothAdapterMethods:true, changedContextRejectedByOpenSslAndAdapter:true,
      node:process.versions.node, openssl:process.versions.openssl}}, null, 2));
}
