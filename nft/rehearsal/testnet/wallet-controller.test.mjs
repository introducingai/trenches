import assert from 'node:assert/strict';
import {before, test} from 'node:test';
import {BrowserProvider, getAddress, ZeroAddress} from 'ethers';
import ganache from 'ganache';
import {registry, registryCode} from '../../scripts/registry.mjs';
import {buildWalletManifest} from './build-wallet-manifest.mjs';
import {createCanaryController} from './wallet-controller.mjs';
import {readPair} from './read.mjs';

let manifest;
before(async () => { manifest = await buildWalletManifest(); });

function memoryStorage() {
  const values = new Map();
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: key => values.delete(key)
  };
}

async function setUp(t) {
  const chain = ganache.provider({chain: {chainId: 46630, hardfork: 'shanghai'}, logging: {quiet: true}, wallet: {deterministic: true}});
  t.after(() => chain.disconnect());
  const rpc = (method, params = []) => chain.request({method, params});
  await rpc('evm_setAccountCode', [registry, registryCode]);
  const [issuer, recipient] = (await rpc('eth_accounts')).map(getAddress);
  const sent = [];
  const selection = {account: issuer, chainId: '0xb626'};
  const wallet = {request: async ({method, params = []}) => {
    if (method === 'eth_accounts' || method === 'eth_requestAccounts') return [selection.account];
    if (method === 'eth_chainId') return selection.chainId;
    const result = await rpc(method, params);
    if (method === 'eth_sendTransaction') sent.push({transaction: params[0], hash: result});
    return result;
  }};
  const storage = memoryStorage();
  const reload = (store = storage) => createCanaryController({wallet, manifest, storage: store});
  return {chain, rpc, issuer, recipient, selection, wallet, sent, reload};
}

// Both a blocked status and a rejected operation are safe, user-visible failures.
async function cannotAdvance(operation) {
  let status;
  try { status = await operation(); } catch { return; }
  assert.ok(['blocked', 'pending', 'missing', 'complete'].includes(status.phase), 'Operation unexpectedly became signable');
}

test('wallet rejects wrong chain, its own address, zero and a contract recipient before any signature', async t => {
  const {reload, selection, issuer, recipient, sent, rpc} = await setUp(t);
  const controller = reload();
  selection.chainId = '0x1';
  await cannotAdvance(() => controller.start(recipient));
  selection.chainId = await rpc('eth_chainId');
  for (const invalid of [issuer, ZeroAddress, registry]) await cannotAdvance(() => controller.start(invalid));
  assert.equal(sent.length, 0);
  assert.equal((await controller.start(recipient)).phase, 'ready');
  selection.account = recipient;
  await cannotAdvance(() => controller.sendNext('deploy'));
  assert.equal(sent.length, 0);
});

test('a wallet cancellation is reversible and a lost response can be recovered using its mined hash', {timeout: 90_000}, async t => {
  const {reload, recipient, wallet, sent} = await setUp(t);
  const request = wallet.request;
  let intercept = 'cancel';
  wallet.request = async input => {
    if (input.method !== 'eth_sendTransaction') return request(input);
    if (intercept === 'cancel') throw Object.assign(new Error('Request rejected'), {code: 4001});
    await request(input);
    throw Error('Wallet disconnected after submission');
  };
  const original = reload();
  const start = await original.start(recipient);
  await assert.rejects(original.sendNext(start.step.id), /Request rejected/);
  assert.equal((await original.inspect()).phase, 'ready');
  assert.equal(sent.length, 0);
  intercept = 'disconnect';
  await assert.rejects(original.sendNext(start.step.id), /disconnected/);
  const resumed = reload();
  assert.equal((await resumed.inspect()).phase, 'pending');
  await assert.rejects(resumed.sendNext(start.step.id));
  const reconciled = await resumed.recover(sent[0].hash);
  assert.equal(reconciled.confirmed, 1);
  assert.equal(reconciled.transactions[0].hash, sent[0].hash);
  assert.equal(sent.length, 1);
});

test('checkpoint import verifies each receipt and removes a deployment orphaned by a reorg', {timeout: 90_000}, async t => {
  const {reload, recipient, rpc, sent} = await setUp(t);
  const controller = reload();
  const start = await controller.start(recipient);
  const snapshot = await rpc('evm_snapshot');
  const mined = await controller.sendNext(start.step.id);
  assert.equal(mined.confirmed, 1);
  const checkpoint = JSON.parse(controller.exportCheckpoint());
  checkpoint.transactions.push({...checkpoint.transactions[0], id: 'transfer'});
  const imported = reload(memoryStorage());
  const verified = await imported.importCheckpoint(JSON.stringify(checkpoint));
  assert.deepEqual(verified.transactions.map(tx => tx.id), ['deploy']);
  assert.equal(await rpc('evm_revert', [snapshot]), true);
  const afterReorg = await imported.inspect();
  assert.equal(afterReorg.confirmed, 0);
  assert.deepEqual(afterReorg.transactions, []);
  assert.equal(afterReorg.step.id, 'deploy');
  assert.equal(sent.length, 1);
});

test('thirteen separate wallet approvals survive a pending reload and produce a recoverable paired proof', {timeout: 600_000}, async t => {
  const {chain, reload, rpc, issuer, recipient, sent} = await setUp(t);
  let controller = reload();
  let status = await controller.start(recipient);
  const steps = new Set();
  for (let i = 0; i < 13; i++) {
    assert.equal(status.phase, 'ready', JSON.stringify(status));
    const id = status.step.id;
    assert.ok(!steps.has(id), 'Duplicate wallet step ' + id);
    steps.add(id);
    if (i === 1) await rpc('miner_stop');
    status = await controller.sendNext(id);
    assert.equal(sent.length, i + 1, 'One explicit wallet request per action');
    const {transaction, hash} = sent[i];
    assert.equal(BigInt(transaction.value ?? '0x0'), 0n);
    assert.equal(getAddress(transaction.from), issuer);
    if (i === 1) {
      assert.equal(await rpc('eth_getTransactionReceipt', [hash]), null);
      controller = reload();
      const pending = await controller.inspect();
      assert.equal(pending.phase, 'pending');
      await cannotAdvance(() => controller.sendNext(id));
      assert.equal(sent.length, i + 1, 'A pending transaction cannot be resubmitted');
      await rpc('evm_mine');
      await rpc('miner_start', [1]);
      status = await controller.inspect();
    }
  }
  assert.equal(status.phase, 'complete', JSON.stringify(status));
  assert.equal(status.confirmed, 13);
  const independent = new BrowserProvider(chain, undefined, {cacheTimeout: -1});
  t.after(() => independent.destroy());
  // The controller entered from the Trench. Independently start at its Resident.
  const result = await readPair(independent, status.proof.resident, 'resident');
  assert.equal(result.trench, status.address);
  assert.equal(result.controller, recipient);
  assert.deepEqual(result.records.map(r => r.metadataHash), manifest.records.map(r => r.metadataHash));
  const backup = await controller.exportCheckpoint();
  const imported = reload(memoryStorage());
  const recovered = await imported.importCheckpoint(backup);
  assert.equal(recovered.phase, 'complete');
  assert.deepEqual(recovered.transactions.map(tx => tx.hash), sent.map(tx => tx.hash));
  assert.equal(sent.length, 13);
  const receipts = await Promise.all(sent.map(tx => rpc('eth_getTransactionReceipt', [tx.hash])));
  t.diagnostic(`Disposable EVM measured ${receipts.reduce((sum, r) => sum + BigInt(r.gasUsed), 0n)} gas across ${sent.length} approvals`);
});
