'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const solc = require('solc');
const { AbiCoder, Interface, keccak256, toUtf8Bytes } = require('ethers');

const [fixtureFile, outFile] = process.argv.slice(2);
if (!fixtureFile || !outFile) throw new Error('Usage: node prepare.cjs fixture-1207.json calls.json');
const fixtureBytes = fs.readFileSync(fixtureFile);
const { spec, entries } = JSON.parse(fixtureBytes);
const fixtureSha256 = crypto.createHash('sha256').update(fixtureBytes).digest('hex');
if (fixtureSha256 !== '1e3b09301b6406924241548e55bd198b8a28b0b40e24a23d6c9b120883ddaf2d') throw new Error('Unexpected seed-1207 reference fixture digest');
const abi = AbiCoder.defaultAbiCoder();
const sources = Object.fromEntries(['Sha3.sol', 'Pq01Verifier.sol'].map(name =>
  [name, { content: fs.readFileSync(path.join(__dirname, name), 'utf8') }]));
const settings = { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: 'shanghai',
  metadata: { bytecodeHash: 'none' }, outputSelection: { '*': { '*': ['abi', 'evm.deployedBytecode.object'] } } };
const compiled = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings })));
for (const message of compiled.errors || []) {
  if (message.severity === 'error') throw new Error(message.formattedMessage);
}
const artifact = compiled.contracts['Pq01Verifier.sol'].Pq01Verifier;
const iface = new Interface(artifact.abi);
const adapter = '0x0000000000000000000000000000000000537101';
const verifier = '0xB758993b30a4Ac00dDd45592551a6d35C33388d6';
const verifierHash = '0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f';
const code = '0x' + artifact.evm.deployedBytecode.object;
const actionByN = new Map(spec.actions.map(a => [a.n, a]));
assert.equal(actionByN.size, spec.actions.length);
function manifestMember(action) {
  const publicKey = '0x' + spec.publicKeys[action.controller];
  const canonical = '0x' + Buffer.from(toUtf8Bytes(JSON.stringify(action, Object.keys(action).sort()))).toString('hex');
  const storageKey = keccak256(abi.encode(['uint256','uint256'], [action.n, 0]));
  const storageValue = keccak256(abi.encode(['bytes32','bytes32'], [keccak256(publicKey), keccak256(canonical)]));
  return { canonical, storageKey, storageValue };
}
const calls = [];
const manifest = {};
for (const action of spec.actions) {
  const { storageKey, storageValue } = manifestMember(action);
  manifest[storageKey] = storageValue;
}
const zero = '0x' + '00'.repeat(32);
const one = '0x' + '00'.repeat(31) + '01';
for (const name of ['merkle','per-action']) {
  const current = new Map();
  const seen = new Set();
  for (const b of entries[name].batches) {
    for (const [i, item] of b.items.entries()) {
      assert(!current.has(item.n));
      current.set(item.n,{ b, item, i });
    }
  }
  assert.equal(current.size, spec.actions.length);
  for (const action of spec.actions) {
    const { b, item, i } = current.get(action.n);
    assert.equal(action.controller, b.signer);
    const key = '0x'+spec.publicKeys[action.controller];
    const keyHash = keccak256(key);
    const root = '0x'+b.root;
    const { canonical, storageKey, storageValue } = manifestMember(action);
    const leaf = [item.n,item.index ?? 0,canonical,item.path.map(s => '0x'+s)];
    const consumedSlot = keccak256(abi.encode(['uint256','uint256'],[item.n,2]));
    const rootId = keccak256(abi.encode(['bytes32','bytes32'],[keyHash,root]));
    const rootSlot = keccak256(abi.encode(['bytes32','uint256'],[rootId,1]));
    const method = name === 'per-action' ? 'single' : seen.has(rootId) ? 'use' : 'openAndUse';
    assert(method !== 'openAndUse' || i === 0);
    const data = iface.encodeFunctionData(method,method === 'use' ? [keyHash,root,leaf] : [key,root,'0x'+b.sig,leaf]);
    const stateDiff = {[storageKey]:storageValue, [consumedSlot]: zero, [rootSlot]:method === 'use' ? one : zero};
    calls.push({ name, ordinal:item.n, method, signer:b.signer, pathLength:item.path.length, data, stateDiff, consumedSlot, rootSlot });
    seen.add(rootId);
  }
}
const firstOpening = calls.find(c => c.method === 'openAndUse' && c.pathLength);
const example = iface.parseTransaction({ data: firstOpening.data }).args;
const [exampleKey, exampleRoot, exampleSig, raw] = example;
function opening(key, root, sig, item) {
  return iface.encodeFunctionData('openAndUse', [key, root, sig, item]);
}
function changeByte(value) {
  const tail = (parseInt(value.slice(-2),16) ^ 1).toString(16).padStart(2,'0');
  return value.slice(0,-2) + tail;
}
const original = [raw.ordinal, raw.index, raw.action, Array.from(raw.siblings)];
const alteredPath = Array.from(raw.siblings);
alteredPath[0] = changeByte(alteredPath[0]);
const negativeCases = [
  { reason:'signature', label:'tampered ML-DSA signature', data:opening(exampleKey, exampleRoot, changeByte(exampleSig), original) },
  { reason:'path', label:'altered Merkle sibling', data:opening(exampleKey, exampleRoot, exampleSig, [raw.ordinal, raw.index, raw.action, alteredPath]) },
  { reason:'action or controller', label:'substituted canonical action', data:opening(exampleKey, exampleRoot, exampleSig,[raw.ordinal, raw.index, changeByte(raw.action), original[3]]) },
];
fs.writeFileSync(outFile, JSON.stringify({ format:'strata.pq01-evm-calls/1', adapter, verifier, verifierHash,
  fixtureSha256, actions: spec.actions.length, seed: spec.seed, solc: solc.version(), adapterHash: keccak256(code), code, manifest, calls, negativeCases }));
