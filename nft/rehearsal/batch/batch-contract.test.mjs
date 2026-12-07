import assert from 'node:assert/strict';
import test from 'node:test';
import {BrowserProvider, ContractFactory, sha256} from 'ethers';
import ganache from 'ganache';
import {registry, registryCode} from '../../scripts/registry.mjs';
import {compileBatch} from './compile-contract.mjs';

const svg = Buffer.from('<svg viewBox="0 0 1 1"><path d="M0 0L1 1"/></svg>');
const prefix = Buffer.from('{"image":"data:image/svg+xml;base64,');
const suffix = Buffer.from('"}');
const json = Buffer.concat([prefix, Buffer.from(svg.toString('base64')), suffix]);
const offsets = [prefix.length, svg.length, suffix.length];
const fragments = Buffer.concat([prefix, svg, suffix]);
const recipe = ['0x0000', '0x0001', '0x0002', sha256(json), sha256(svg)];
const rejects = (call, reason) => assert.rejects(call, error =>
  error.code === 'CALL_EXCEPTION' && error.reason === reason);

test('atlas admission verifies every span and digest before freezing both cabinets', async t => {
  const chain = ganache.provider({logging: {quiet: true}, chain: {chainId: 31337}, wallet: {deterministic: true}});
  const rpc = new BrowserProvider(chain, undefined, {cacheTimeout: -1});
  rpc.pollingInterval = 10;
  t.after(async () => { rpc.destroy(); await chain.disconnect(); });
  await chain.request({method: 'evm_setAccountCode', params: [registry, registryCode]});
  const [packer, holder] = await Promise.all([rpc.getSigner(0), rpc.getSigner(1)]);
  const {BatchArt} = compileBatch();
  const factory = new ContractFactory(BatchArt.abi, BatchArt.evm.bytecode.object, packer);
  const pair = await factory.deploy(2);
  await pair.waitForDeployment();

  await rejects(() => pair.connect(holder).addPage.staticCall(offsets, fragments), 'packing closed');
  await rejects(() => pair.addPage.staticCall([prefix.length], fragments), 'unreferenced page bytes');
  await rejects(() => pair.addPage.staticCall([prefix.length, 0], fragments), 'fragment bounds');
  await rejects(() => pair.addPage.staticCall([16_001], Buffer.alloc(16_001)), 'fragment bounds');
  await rejects(() => pair.addPage.staticCall([prefix.length, prefix.length], Buffer.concat([prefix, prefix])), 'duplicate fragment');
  await (await pair.addPage(offsets, fragments)).wait();
  await rejects(() => pair.addPage.staticCall([prefix.length], prefix), 'duplicate fragment');
  assert.equal(await pair.fragmentCount(), 3n);

  await rejects(() => pair.addRecord.staticCall(0, 7, '0x00', ...recipe.slice(1)), 'packed references');
  await rejects(() => pair.addRecord.staticCall(0, 7, '0x0003', ...recipe.slice(1)), 'unknown fragment');
  await rejects(() => pair.addRecord.staticCall(0, 7, ...recipe.slice(0, 4), sha256('0x')), 'SVG digest');
  await rejects(() => pair.addRecord.staticCall(0, 7, ...recipe.slice(0, 3), sha256('0x'), recipe[4]), 'metadata digest');
  for (const kind of [0, 1]) {
    await (await pair.addRecord(kind, 7, ...recipe)).wait();
    await rejects(() => pair.addRecord.staticCall(kind, 7, ...recipe), 'design');
    await (await pair.addRecord(kind, 8, ...recipe)).wait();
  }
  await (await pair.connect(holder).seal()).wait();
  await rejects(() => pair.addPage.staticCall([1], '0xff'), 'packing closed');
  await rejects(() => pair.addRecord.staticCall(0, 9, ...recipe), 'packing closed');
  await (await pair.reserve()).wait();
  await (await pair.connect(holder).reserve()).wait();

  // The rehearsal deliberately never offers an alternative seed for an expired target.
  const snapshot = await chain.request({method: 'evm_snapshot', params: []});
  for (let i = 0; i < 258; ++i) await chain.request({method: 'evm_mine', params: []});
  await rejects(() => pair.reveal.staticCall(), 'draw expired');
  assert.equal(await chain.request({method: 'evm_revert', params: [snapshot]}), true);
  await chain.request({method: 'evm_mine', params: []});
  await (await pair.reveal({gasLimit: 300_000})).wait();
  await (await pair.connect(holder).mint(1)).wait();
  assert.equal(await pair.ownerOf(1), await packer.getAddress());
  assert.equal(await pair.tokenURI(1), 'data:application/json;base64,' + json.toString('base64'));
  assert.deepEqual(Array.from(await pair.artHashes(0, 1)), [sha256(json), sha256(svg)]);
  const originalHolder = await packer.getAddress();
  await rejects(() => pair.transferFrom.staticCall(originalHolder, pair.target, 1), 'rehearsal recipient');
});
