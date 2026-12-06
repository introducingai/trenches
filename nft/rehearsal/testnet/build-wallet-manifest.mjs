import assert from 'node:assert/strict';
import {readFileSync, writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {ContractFactory, keccak256, sha256} from 'ethers';
import solc from 'solc';
import {registry, registryCode} from '../../scripts/registry.mjs';

const sourceName = 'nft/rehearsal/testnet/PairArtCanary.sol';
const compiler = '0.8.30+commit.73712a01.Emscripten.clang';
const require = createRequire(import.meta.url);
const pageSize = 16_000;
const specimens = [
  {kind: 'trench', design: 3132, artworkVersion: 3,
    metadataHash: '0x59cbc5fb985d5de331d361ba1724ee522131b43f67de885d532cc94dd2f404b7'},
  {kind: 'resident', design: 744, artworkVersion: 2,
    metadataHash: '0x9cb8886dcbec4dcd266be7bca840a8122e9140e5a54fb8a68bb2fedfb4559a05'}
];

function compileCanary() {
  assert.equal(solc.version(), compiler, 'Solidity compiler changed');
  const source = name => readFileSync(name.startsWith('@') ? require.resolve(name) : new URL('../../../' + name, import.meta.url), 'utf8');
  const output = JSON.parse(solc.compile(JSON.stringify({
    language: 'Solidity', sources: {[sourceName]: {content: source(sourceName)}},
    settings: {viaIR: true, evmVersion: 'shanghai', optimizer: {enabled: true, runs: 200},
      outputSelection: {'*': {'*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object', 'evm.deployedBytecode.immutableReferences']}}}
  }), {import: name => ({contents: source(name)})}));
  for (const error of output.errors ?? []) if (error.severity === 'error') throw Error(error.formattedMessage);
  return output.contracts[sourceName].PairArtCanary;
}

function readSpecimen(specimen) {
  const bytes = readFileSync(new URL(specimen.kind + '.json', import.meta.url));
  assert.equal(sha256(bytes), specimen.metadataHash, 'Catalogue artwork has changed');
  const metadata = bytes.toString('utf8');
  const {properties, image, name} = JSON.parse(metadata);
  assert.equal(properties.edition, specimen.design);
  if (specimen.kind === 'trench') assert.equal(properties.catalogueVersion, specimen.artworkVersion);
  else assert.equal(properties.profile, 'trenches/resident-anatomy-study/' + specimen.artworkVersion);
  assert.ok(image.startsWith('data:image/svg+xml;base64,'));
  return {...specimen, size: bytes.length, name, image, metadata};
}

export async function buildWalletManifest() {
  const {abi, evm} = compileCanary();
  const bytecode = '0x' + evm.bytecode.object;
  const records = specimens.map(readSpecimen);
  const factory = new ContractFactory(abi, bytecode);
  const {data: deployData} = await factory.getDeployTransaction(
    records[0].design, records[1].design, records.map(r => r.metadataHash), records.map(r => r.size)
  );
  assert.equal(keccak256(deployData), '0x7d00860010df8a0c1c52c128894f216d1623567263cc086b3656e00534c5aca4', 'Canary creation code or arguments changed');
  assert.equal(keccak256(registryCode), '0xda1d5b06e579f9e42e59b00fbc22939896ecb38dc8830d40de0a2508fecd6735', 'Registry runtime changed');
  const steps = 3 + records.reduce((count, r) => count + Math.ceil(r.size / pageSize), 0);
  assert.equal(steps, 13);
  return {
    schema: 'trenches/gen0-wallet-canary/1', chainId: 46630, registry, registryCodeHash: keccak256(registryCode),
    compiler, abi, bytecode, deployData,
    runtimeCode: {object: '0x' + evm.deployedBytecode.object, immutableReferences: evm.deployedBytecode.immutableReferences},
    records, pageSize, steps
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  if (process.argv.length !== 3) throw Error('Pass the destination manifest JSON path');
  const manifest = await buildWalletManifest();
  writeFileSync(process.argv[2], JSON.stringify(manifest) + '\n');
}
