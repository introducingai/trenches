import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AbiCoder, BrowserProvider, Contract, ContractFactory, getAddress, keccak256, sha256 } from 'ethers';
import ganache from 'ganache';
import solc from 'solc';
import { registry, registryCode } from '../../scripts/registry.mjs';
import { buildAtlas, defaultFieldWebDir } from './compile-atlas.mjs';
import { compileBatch } from './compile-contract.mjs';

const sampleSeed = 'The Trenches / first shared atlas / sample 1';
const base64Prefix = 'data:application/json;base64,';
const svgPrefix = 'data:image/svg+xml;base64,';
const batchSize = 4;
const coder = AbiCoder.defaultAbiCoder();
const localTx = {gasLimit: 28_000_000};

// Rejection sampling before taking a remainder avoids favoring low catalogue IDs.
// A repeated ID consumes its counter and is discarded. Each cabinet has its own domain.
function sampleIds(kind, supply) {
  const ids = new Set();
  const limit = 2 ** 32 - (2 ** 32 % supply);
  for (let counter = 0; ids.size < batchSize; counter++) {
    const word = createHash('sha256').update(JSON.stringify([sampleSeed, kind, counter])).digest().readUInt32BE();
    if (word < limit) ids.add(1 + word % supply);
  }
  return [...ids];
}

function shuffled(ids, kind, seed) {
  const ordered = [...ids];
  for (let upper = ordered.length - 1; upper > 0; upper--) {
    const input = coder.encode(['bytes32', 'uint8', 'uint256'], [seed, kind, upper]);
    const j = Number(BigInt(keccak256(input)) % BigInt(upper + 1));
    [ordered[upper], ordered[j]] = [ordered[j], ordered[upper]];
  }
  return ordered;
}

function packIndexes(ids) {
  const bytes = Buffer.alloc(ids.length * 2);
  ids.forEach((id, i) => bytes.writeUInt16BE(id, i * 2));
  return bytes;
}

function pagesOf(fragments) {
  const pages = [];
  let page = [], size = 0;
  for (const fragment of fragments) {
    assert.ok(fragment.length > 0 && fragment.length <= 16_000);
    if (size + fragment.length > 20_000) {
      pages.push(page);
      page = []; size = 0;
    }
    page.push(fragment);
    size += fragment.length;
  }
  if (page.length) pages.push(page);
  return pages;
}

async function rejected(operation, label) {
  await assert.rejects(operation, error => error.code === 'CALL_EXCEPTION', label);
}

function checkRecord(uri, plate, record, recipe) {
  assert.ok(uri.startsWith(base64Prefix));
  const metadata = Buffer.from(uri.slice(base64Prefix.length), 'base64');
  const expected = Buffer.from(JSON.stringify(record(plate)));
  assert.equal(metadata.equals(expected), true, 'Recovered JSON differs from the cabinet');
  const parsed = JSON.parse(metadata);
  assert.ok(parsed.image.startsWith(svgPrefix));
  const svg = Buffer.from(parsed.image.slice(svgPrefix.length), 'base64');
  assert.equal(svg.equals(Buffer.from(plate.svg)), true, 'Recovered SVG differs from the cabinet');
  assert.equal(sha256(metadata), recipe.metadataHash);
  assert.equal(sha256(svg), recipe.imageHash);
  return {design: parsed.properties.edition, name: parsed.name, metadataHash: sha256(metadata),
    imageHash: sha256(svg), metadataBytes: metadata.length, imageBytes: svg.length};
}

export async function rehearse(fieldWebDir = defaultFieldWebDir) {
  const sourceUrl = file => pathToFileURL(resolve(fieldWebDir, file)).href;
  const {supply, trenchPlate, record} = await import(sourceUrl('pair-profile.mjs'));
  const {anatomyPlate} = await import(sourceUrl('resident-anatomy.mjs'));
  assert.equal(supply, 4000);
  const trenchIds = sampleIds('trench', supply), residentIds = sampleIds('resident', supply);
  const atlas = await buildAtlas(fieldWebDir, {trenchIds, residentIds});
  const pages = pagesOf(atlas.fragments);
  const {BatchArt: artifact} = compileBatch();
  const chain = ganache.provider({logging: {quiet: true},
    chain: {chainId: 31337, hardfork: 'shanghai', time: new Date('2026-01-01T00:00:00Z')},
    miner: {timestampIncrement: 1}, wallet: {deterministic: true}});
  const rpc = new BrowserProvider(chain, undefined, {cacheTimeout: -1});
  rpc.pollingInterval = 20;
  const transactions = [];
  async function track(step, group, request) {
    const receipt = await (await request).wait();
    assert.equal(receipt.status, 1);
    transactions.push({step, group, hash: receipt.hash, blockNumber: receipt.blockNumber,
      gasUsed: Number(receipt.gasUsed)});
    return receipt;
  }
  try {
    await chain.request({method: 'evm_setAccountCode', params: [registry, registryCode]});
    assert.equal(keccak256(await rpc.getCode(registry)), keccak256(registryCode));
    const issuer = await rpc.getSigner(0);
    const holders = await Promise.all(trenchIds.map((_, i) => rpc.getSigner(i + 1)));
    const buyer = await rpc.getSigner(batchSize + 1);
    const factory = new ContractFactory(artifact.abi, artifact.evm.bytecode.object, issuer);
    const deployed = await factory.deploy(batchSize, localTx);
    await track('deploy', 'setup', deployed.deploymentTransaction());
    const pair = new Contract(deployed.target, artifact.abi, issuer);
    const resident = new Contract(await pair.resident(), [
      'function tokenURI(uint256 id) view returns(string)', 'function ownerOf(uint256 id) view returns(address)',
      'function locked(uint256 id) view returns(bool)', 'function trench() view returns(address)',
      'function transferFrom(address,address,uint256)'
    ], issuer);
    assert.equal(await resident.trench(), pair.target);
    await rejected(() => pair.seal.staticCall(), 'cannot seal incomplete catalogues');
    await rejected(() => pair.reserve.staticCall(), 'cannot reserve before seal');
    await rejected(() => pair.mint.staticCall(1), 'cannot mint before reveal');
    for (const [i, page] of pages.entries()) {
      await track('atlas-page-' + i, 'setup', pair.addPage(page.map(fragment => fragment.length), Buffer.concat(page), localTx));
    }
    assert.equal(Number(await pair.fragmentCount()), atlas.fragments.length);
    let referencedBytes = 0;
    let expectedCatalogueHash = keccak256(coder.encode(['string', 'uint8'], ['trenches/batch-art/1', batchSize]));
    for (const [kind, cabinet] of atlas.records.entries()) {
      for (const recipe of cabinet) {
        expectedCatalogueHash = keccak256(coder.encode(['bytes32', 'uint8', 'uint16', 'bytes32', 'bytes32'],
          [expectedCatalogueHash, kind, recipe.design, recipe.metadataHash, recipe.imageHash]));
        const lists = [recipe.prefix, recipe.svg, recipe.suffix];
        for (const index of lists.flat()) referencedBytes += atlas.fragments[index].length;
        await track('recipe-' + kind + '-' + recipe.design, 'setup', pair.addRecord(kind, recipe.design,
          ...lists.map(packIndexes), recipe.metadataHash, recipe.imageHash, localTx));
      }
    }
    await track('seal', 'setup', pair.seal(localTx));
    await rejected(() => pair.addPage.staticCall([1], '0x00'), 'cannot alter the sealed atlas');
    await rejected(() => pair.reveal.staticCall(), 'cannot reveal before seats close');
    for (const [i, holder] of holders.entries()) {
      await track('reserve-' + (i + 1), 'reservations', pair.connect(holder).reserve(localTx));
      assert.equal(await pair.holders(i + 1), holder.address);
      await rejected(() => pair.connect(holder).reserve.staticCall(), 'cannot reserve twice');
    }
    await rejected(() => pair.reveal.staticCall(), 'cannot reveal the future block early');
    const targetBlock = Number(await pair.revealBlock());
    await chain.request({method: 'evm_mine', params: []});
    assert.equal(await rpc.getBlockNumber(), targetBlock);
    await track('reveal', 'reveal', pair.connect(buyer).reveal(localTx));
    await rejected(() => pair.reveal.staticCall(), 'cannot redraw a revealed batch');
    const targetBlockHash = (await rpc.getBlock(targetBlock)).hash;
    const catalogueHash = await pair.catalogueHash();
    assert.equal(catalogueHash, expectedCatalogueHash);
    const seed = keccak256(coder.encode(['uint256','address','bytes32','bytes32'],
      [31337, pair.target, catalogueHash, targetBlockHash]));
    assert.equal(await pair.seed(), seed);
    const orders = [shuffled(trenchIds, 0, seed), shuffled(residentIds, 1, seed)];
    const rows = [];
    for (let i = 0; i < batchSize; i++) {
      const tokenId = i + 1;
      const assigned = [...(await pair.designIds(tokenId))].map(Number);
      assert.deepEqual(assigned, orders.map(order => order[i]));
      rows.push({tokenId, assigned, holder: holders[i].address});
    }
    for (const row of [...rows].reverse()) {
      const receipt = await track('mint-' + row.tokenId, 'totalMint', pair.connect(buyer).mint(row.tokenId, localTx));
      row.mintGas = Number(receipt.gasUsed);
      assert.equal(await pair.ownerOf(row.tokenId), row.holder);
      row.desk = await pair.deskOf(row.tokenId);
      assert.equal(await resident.ownerOf(row.tokenId), row.desk);
    }
    assert.equal(Number(await pair.minted()), batchSize);
    assert.equal(new Set(rows.map(row => row.desk)).size, batchSize);
    await rejected(() => pair.mint.staticCall(1), 'cannot mint a seat twice');
    const first = rows[0];
    await rejected(() => resident.transferFrom.staticCall(first.desk, buyer.address, first.tokenId), 'Resident remains locked');
    const sold = await track('transfer-' + first.tokenId, 'transfer',
      pair.connect(holders[0]).transferFrom(first.holder, buyer.address, first.tokenId, localTx));
    const pairs = [];
    for (const row of rows) {
      const {tokenId, holder, desk, mintGas} = row;
      const account = new Contract(desk, ['function owner() view returns(address)',
        'function token() view returns(uint256,address,uint256)'], rpc);
      const expectedOwner = row === first ? buyer.address : holder;
      const block = {blockTag: sold.blockNumber};
      assert.equal(await pair.ownerOf(tokenId, block), expectedOwner);
      assert.equal(await resident.ownerOf(tokenId, block), desk);
      assert.equal(await resident.locked(tokenId, block), true);
      assert.equal(await account.owner(block), expectedOwner);
      assert.deepEqual([...(await account.token(block))], [31337n, pair.target, BigInt(tokenId)]);
      const [trenchId, residentId] = row.assigned;
      const trench = checkRecord(await pair.tokenURI(tokenId, block), trenchPlate(trenchId, 3), record,
        atlas.records[0].find(recipe => recipe.design === trenchId));
      const residentRecord = checkRecord(await resident.tokenURI(tokenId, block), anatomyPlate(residentId, 'gen0-v2'), record,
        atlas.records[1].find(recipe => recipe.design === residentId));
      for (const [kind, recovered] of [trench, residentRecord].entries()) {
        const onchain = [...await pair.artHashes(kind, tokenId, block)];
        assert.deepEqual(onchain, [recovered.metadataHash, recovered.imageHash]);
      }
      pairs.push({tokenId, holder, desk, controllerAfterTransfer: expectedOwner, mintGas, trench, resident: residentRecord});
      console.error('Recovered both cabinet artworks and verified custody for seat', tokenId);
    }
    const gas = Object.fromEntries(['setup','reservations','reveal','totalMint','transfer'].map(group => [
      group, transactions.filter(tx => tx.group === group).reduce((sum, tx) => sum + tx.gasUsed, 0)
    ]));
    gas.total = transactions.reduce((sum, tx) => sum + tx.gasUsed, 0);
    gas.publicCanary = 36_225_501;
    gas.publicCanaryMint = 728_582;
    return {schema:'trenches/shared-atlas-rehearsal/1', environment:'disposable local EVM', chainId:31337,
      compiler:solc.version(), evmVersion:'shanghai', trenchContract:pair.target, residentContract:getAddress(resident.target),
      catalogue:{sampleSeed,supply,trenchIds,residentIds,hash:catalogueHash},
      draw:{seed,targetBlock,targetBlockHash}, atlas:{uniqueFragments:atlas.fragments.length,
        storedBytes:atlas.fragments.reduce((sz,fr) => sz + fr.length,0), referencedBytes, pages:pages.length},
      gas,pairs,transfer:{tokenId:first.tokenId,from:first.holder,to:buyer.address,blockNumber:sold.blockNumber,isolationVerified:true},
      transactions};
  } finally {
    rpc.destroy();
    await chain.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , fieldWebDir, destination] = process.argv;
  const receipt = JSON.stringify(await rehearse(fieldWebDir ? resolve(fieldWebDir) : defaultFieldWebDir), null, 2) + '\n';
  if (destination) writeFileSync(resolve(destination), receipt);
  else process.stdout.write(receipt);
}
