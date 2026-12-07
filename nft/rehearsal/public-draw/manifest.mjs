import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AbiCoder, ContractFactory, hexlify, keccak256 } from 'ethers';
import solc from 'solc';
import { buildAtlas, defaultFieldWebDir } from '../batch/compile-atlas.mjs';
import { registry, registryCode } from '../../scripts/registry.mjs';
import { compilePublicDraw } from './compile-contract.mjs';

const coder = AbiCoder.defaultAbiCoder();
const pinned = JSON.parse(readFileSync(new URL('../batch/receipt.json', import.meta.url)));
const chainHash = '04f1e9062b8a81f848fded9c12306733282b2727ecced50032187751166ec8c3';

function indexes(ids) {
  const encoded = Buffer.alloc(2 * ids.length);
  ids.forEach((id, i) => encoded.writeUInt16BE(id, 2 * i));
  return hexlify(encoded);
}

function packPages(fragments) {
  const pages = [];
  let parts = [], length = 0;
  function flush() {
    const data = hexlify(Buffer.concat(parts));
    const lengths = parts.map(fragment => fragment.length);
    pages.push({lengths, data, hash: keccak256(coder.encode(['uint16[]','bytes'], [lengths,data]))});
    parts = [];
    length = 0;
  }
  for (const fragment of fragments) {
    assert.ok(fragment.length > 0 && fragment.length <= 16_000);
    if (length + fragment.length > 20_000) flush();
    parts.push(fragment);
    length += fragment.length;
  }
  if (parts.length) flush();
  return pages;
}

export async function buildPublicManifest(fieldWebDir = defaultFieldWebDir) {
  const {trenchIds, residentIds, sampleSeed} = pinned.catalogue;
  const size = trenchIds.length;
  assert.equal(size, residentIds.length);
  const {fragments, records: cabinets} = await buildAtlas(fieldWebDir, {trenchIds,residentIds});
  const pages = packPages(fragments);
  const initialCatalogueHash = keccak256(coder.encode(['string','uint8'], ['trenches/batch-art/1',size]));
  let catalogueHash = initialCatalogueHash;
  const records = [];
  for (const [kind, rows] of cabinets.entries()) {
    for (const {design,name,metadataHash,imageHash,prefix,svg,suffix} of rows) {
      catalogueHash = keccak256(coder.encode(['bytes32','uint8','uint16','bytes32','bytes32'],
        [catalogueHash,kind,design,metadataHash,imageHash]));
      records.push({kind,design,name,metadataHash,imageHash,prefix:indexes(prefix),svg:indexes(svg),
        suffix:indexes(suffix),catalogueHashAfter:catalogueHash});
    }
  }
  assert.equal(catalogueHash, pinned.catalogue.hash, 'Cabinet differs from the verified shared artwork pool');
  assert.equal(pages.length, pinned.atlas.pages);
  assert.equal(fragments.length, pinned.atlas.uniqueFragments);
  const {PublicDraw: {abi, evm}, PublicDrawBeacon, BatchResident, CutAccount} = compilePublicDraw();
  const runtime = artifact => ({object:'0x'+artifact.evm.deployedBytecode.object,
    immutableReferences:artifact.evm.deployedBytecode.immutableReferences});
  const {data:deployData} = await new ContractFactory(abi,evm.bytecode.object).getDeployTransaction(size);
  return {
    schema: 'trenches/public-draw/1', chainId: 46630, size, compiler: solc.version(), evmVersion:'shanghai',
    registry: {address:registry, codeHash:keccak256(registryCode)},
    beacon: {verifierCodeHash:keccak256(runtime(PublicDrawBeacon).object),scheme:'bls-bn254-unchained-on-g1',chainHash,genesisTime:1727521075,period:3,
      minDelaySeconds:300,signatureBytes:64,relays:['https://api.drand.sh','https://api2.drand.sh','https://api3.drand.sh']},
    contract: {abi,deployData,runtimeCode:runtime({evm}),residentRuntimeCode:runtime(BatchResident),
      implementationRuntimeCode:runtime(CutAccount)},
    initialCatalogueHash,catalogueHash,sampleSeed,pages,records
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , output, field] = process.argv;
  if (!output) throw Error('Usage: node manifest.mjs OUTPUT.json [FIELD_WEB_DIRECTORY]');
  const manifest = await buildPublicManifest(field);
  writeFileSync(resolve(output),JSON.stringify(manifest)+'\n');
}
