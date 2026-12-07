import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { BrowserProvider, ContractFactory, sha256 } from 'ethers';
import ganache from 'ganache';
import { registry, registryCode } from '../../scripts/registry.mjs';
import { buildWalletManifest } from '../testnet/build-wallet-manifest.mjs';
import { defaultFieldWebDir } from './compile-atlas.mjs';

// Replay the former full-media contract four times using the exact designs, holders
// and single resale from a completed batch. The old contract has no reserve or reveal.
export async function compareStorage(batch, fieldWebDir = defaultFieldWebDir) {
  assert.equal(batch.schema, 'trenches/shared-atlas-rehearsal/1');
  assert.equal(batch.chainId, 31337);
  assert.equal(batch.pairs.length, 4);
  assert.deepEqual(batch.pairs.map(p => p.tokenId), [1, 2, 3, 4]);
  const web = name => pathToFileURL(resolve(fieldWebDir, name)).href;
  const {anatomyPlate} = await import(web('resident-anatomy.mjs'));
  const {trenchPlate, record} = await import(web('pair-profile.mjs'));
  const manifest = await buildWalletManifest();
  const chain = ganache.provider({logging: {quiet: true},
    chain: {chainId: 31337, hardfork: 'shanghai', time: new Date('2026-01-01T00:00:00Z')},
    miner: {timestampIncrement: 1}, wallet: {deterministic: true}});
  const rpc = new BrowserProvider(chain, undefined, {cacheTimeout: -1});
  rpc.pollingInterval = 20;
  const pairs = [], transactions = [];
  const localTx = {gasLimit: 28_000_000};
  async function track(tokenId, step, request) {
    const receipt = await (await request).wait();
    assert.equal(receipt.status, 1);
    const gasUsed = Number(receipt.gasUsed);
    transactions.push({tokenId, step, gasUsed, hash: receipt.hash});
    return gasUsed;
  }
  try {
    await chain.request({method: 'evm_setAccountCode', params: [registry, registryCode]});
    for (const pair of batch.pairs) {
      const {tokenId, trench, resident, holder} = pair;
      const signer = await rpc.getSigner(holder);
      const raw = [trenchPlate(trench.design, 3), anatomyPlate(resident.design, 'gen0-v2')]
        .map(plate => Buffer.from(JSON.stringify(record(plate))));
      const hashes = raw.map(value => sha256(value));
      assert.deepEqual(hashes, [trench.metadataHash, resident.metadataHash]);
      const factory = new ContractFactory(manifest.abi, manifest.bytecode, signer);
      const contract = await factory.deploy(trench.design, resident.design, hashes, raw.map(b => b.length), localTx);
      const deployment = await track(tokenId, 'deploy', contract.deploymentTransaction());
      let uploads = 0, pages = 0;
      for (const [kind, bytes] of raw.entries()) {
        for (let start = 0; start < bytes.length; start += manifest.pageSize) {
          const data = bytes.subarray(start, start + manifest.pageSize);
          uploads += await track(tokenId, 'upload', contract.append(kind, start / manifest.pageSize, data, localTx));
          pages++;
        }
      }
      const mint = await track(tokenId, 'mint', contract.mint(localTx));
      assert.equal(await contract.ownerOf(1), holder);
      const receiptHashes = await contract.pairArt();
      assert.deepEqual([...receiptHashes].slice(-2), hashes);
      let transfer = 0;
      if (tokenId === batch.transfer.tokenId) {
        assert.equal(batch.transfer.from, holder);
        transfer = await track(tokenId, 'transfer', contract.transferFrom(holder, batch.transfer.to, 1, localTx));
        assert.equal(await contract.ownerOf(1), batch.transfer.to);
      }
      // Each fixed contract issues token #1. id identifies the matching batch seat.
      pairs.push({id:tokenId, trench:trench.design, resident:resident.design, deployment, uploads, pages, mint, transfer});
      console.error('Measured full-media reference for seat', tokenId);
    }
    assert.equal(transactions.filter(tx => tx.step === 'transfer').length, 1);
    const gas = transactions.reduce((total, tx) => total + tx.gasUsed, 0);
    return {schema:'trenches/matched-full-media-baseline/1', environment:batch.environment, chainId:batch.chainId,
      pairs, gas, batch:batch.gas.total, difference:gas - batch.gas.total, transactions};
  } finally {
    rpc.destroy();
    await chain.disconnect();
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , receiptPath, outputPath, fieldWebDir] = process.argv;
  if (!receiptPath) throw Error('Usage: node compare-storage.mjs BATCH_RECEIPT [output.json] [field-web-dir]');
  const batch = JSON.parse(readFileSync(resolve(receiptPath), 'utf8'));
  const result = JSON.stringify(await compareStorage(batch, fieldWebDir), null, 2) + '\n';
  if (outputPath) writeFileSync(resolve(outputPath), result);
  else process.stdout.write(result);
}
