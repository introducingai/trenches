// Byte-for-byte differential test on a deterministic, in-process Shanghai EVM.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import ganache from 'ganache';
import solc from 'solc';
import { BrowserProvider, ContractFactory, getBytes, id, keccak256, sha256 } from 'ethers';

const root = new URL('../', import.meta.url);
const require = createRequire(import.meta.url);
const read = path => readFileSync(new URL(path, root));
const json = path => JSON.parse(read(path));
const cases = [...json('vectors/original-110.json'), ...json('vectors/probes-2.json')];
const python = process.argv[2] ?? 'python3';
const runner = fileURLToPath(new URL('tests/check_reader.py', root));
const outputs = JSON.parse(execFileSync(python, ['-I', '-B', runner, '--emit'], { maxBuffer: 4 * 1024 * 1024 }));
assert.equal(outputs.length, cases.length);

const sources = {};
for (const name of ['RecipePressV2.sol', 'MarketPageV2.sol', 'OriginalCuts.sol']) {
  sources[name] = { content: read('evm/' + name).toString() };
}
const settings = {
  viaIR: true,
  optimizer: { enabled: true, runs: 200 },
  evmVersion: 'shanghai',
  metadata: { bytecodeHash: 'none' },
  outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object'] } },
};
assert.ok(solc.version().startsWith('0.8.30+commit.73712a01'));
const input = JSON.stringify({ language: 'Solidity', settings, sources });
const compiled = JSON.parse(solc.compile(input, {
  import: name => ({ contents: readFileSync(require.resolve(name), 'utf8') }),
}));
assert.deepEqual((compiled.errors ?? []).filter(error => error.severity === 'error'), []);
const artifact = compiled.contracts['RecipePressV2.sol'].RecipePressV2;
const binding = json('spec/profile-binding.json');
const rpc = ganache.provider({
  logging: { quiet: true },
  wallet: { deterministic: true },
  chain: { hardfork: 'shanghai', chainId: 31337 },
});
const provider = new BrowserProvider(rpc, undefined, { cacheTimeout: -1 });
provider.pollingInterval = 10;

try {
  const signer = await provider.getSigner(0);
  // The archived fixture deployed the press at nonce 1. Its creation address
  // determines the page address embedded in the press runtime.
  await (await signer.sendTransaction({ to: await signer.getAddress(), value: 0 })).wait();
  const factory = new ContractFactory(artifact.abi, artifact.evm.bytecode.object, signer);
  const press = await factory.deploy();
  const receipt = await press.deploymentTransaction().wait();
  const state = { blockTag: receipt.blockNumber };
  const page = await press.marketPage(state);
  assert.equal(press.target, binding.press);
  assert.equal(page, binding.page);
  assert.equal(keccak256(await provider.getCode(press.target, state.blockTag)), binding.pressRuntimeKeccak);
  assert.equal(keccak256(await provider.getCode(page, state.blockTag)), binding.pageRuntimeKeccak);
  assert.equal(sha256(read('spec/Winning-Print-Press-V2.txt')), binding.part6Sha256);

  let successes = 0;
  for (const [index, row] of cases.entries()) {
    const expected = outputs[index];
    assert.equal(expected.name, row.name);
    if (row.error) {
      const selector = id(row.error + '()').slice(0, 10);
      assert.equal(expected.error, selector, row.name);
      await assert.rejects(press.render(row.recipe, state), error => error.data === selector, row.name);
    } else {
      const result = Buffer.from(getBytes(await press.render(row.recipe, state)));
      assert.deepEqual(result, Buffer.from(expected.svg, 'ascii'), row.name);
      assert.equal(result.length, row.sectionBytes, row.name);
      assert.equal(sha256(result), row.sectionSha256, row.name);
      successes++;
    }
  }
  // This diagnostic is additional to the 112 vector set.
  const tagAndBlockZero = '0x020002080000000014140307001400320141';
  await assert.rejects(press.render(tagAndBlockZero, state), error => error.data === '0x7b776f4c');
  console.log(`PASS ${successes} byte-for-byte SVG comparisons, ${cases.length - successes} exact custom-error comparisons.`);
  console.log('Combined invalid tag and zero block also returns InvalidRecipe().');
  console.log(`Verified renderer ${binding.pressRuntimeKeccak} and page ${binding.pageRuntimeKeccak}.`);
} finally {
  provider.destroy();
  await rpc.disconnect();
}
