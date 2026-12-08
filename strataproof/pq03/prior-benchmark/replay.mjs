// Reproduce the three public control measurements using read-only Robinhood RPC.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {setTimeout as sleep} from 'node:timers/promises';
import {createMeter} from '../benchmark/meter.mjs';
import {checkAnchor, checkRuntime, readOnlyRPC} from '../benchmark/rpc.mjs';

const read = relative => readFile(new URL(relative, import.meta.url));
const load = async relative => JSON.parse(await read(relative));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const tag = n => '0x' + n.toString(16);
const args = process.argv.slice(2);
assert(args.length === 0 || (args.length === 1 && args[0] === '--original-block'),
  'Usage: node pq03/prior-benchmark/replay.mjs [--original-block]');
const originalBlock = args.includes('--original-block');
const amortizationCount = 16;

const studio = (await load('../studio/deployments.json')).deployments;
const prior = (await load('../prior-deploy/deployments.json')).deployments;
const historical = await load('../studio/public-preflight.json');
const corpus = await read('../corpus/vectors.json');
const corpusSha256 = sha256(corpus);
assert.equal(corpusSha256, 'd907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5');
const cases = JSON.parse(corpus).cases;
assert.equal(cases.filter(v => v.source === 'nist-acvp').length, 15);
assert.equal(cases.filter(v => v.source === 'captionist' && v.expected).length, 6);
assert.equal(cases.length, 21);
assert.deepEqual(studio.map(c => c.role).sort(), ['optimized', 'reference']);
assert.deepEqual(prior.map(c => c.role).sort(), ['keccak-helper', 'match-adapter', 'upstream-verifier']);
const contracts = [...studio, ...prior];
const last = contracts.reduce((a, b) => a.blockNumber > b.blockNumber ? a : b);
const deployedAnchor = {blockTag:tag(last.blockNumber), blockHash:last.blockHash};
const anchor = originalBlock ? {blockTag:historical.blockTag, blockHash:historical.blockHash} : deployedAnchor;
const rawRPC = readOnlyRPC(process.env.RH_TESTNET_RPC || 'https://rpc.testnet.chain.robinhood.com');
async function rpc(method, params) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await rawRPC(method, params);
    } catch (error) {
      if (attempt >= 3 || !/fetch failed|timed? ?out|timeout|HTTP (429|50[0234])/i.test(error.message)) throw error;
      await sleep(1000 * (2 ** attempt));
    }
  }
}
await checkAnchor(rpc, deployedAnchor);
await checkAnchor(rpc, anchor);

// At the original studio block the three new contracts had no code. Inject only
// their verified later runtimes: their constructor dependencies are immutable.
const codeSnapshots = {};
for (const contract of contracts) {
  const {address, runtimeSha256} = contract;
  await checkRuntime(rpc, address, runtimeSha256, deployedAnchor.blockTag);
  if (!originalBlock || contract.blockNumber <= historical.blockNumber) {
    await checkRuntime(rpc, address, runtimeSha256, anchor.blockTag);
  } else {
    assert.equal(await rpc('eth_getCode', [address, anchor.blockTag]), '0x');
    const code = await rpc('eth_getCode', [address, deployedAnchor.blockTag]);
    assert.equal(sha256(Buffer.from(code.slice(2), 'hex')), runtimeSha256);
    codeSnapshots[address.toLowerCase()] = {code, nonce:'0x1'};
  }
}
async function meterRpc(method, params) {
  assert.equal(method, 'eth_simulateV1');
  assert.equal(params[1], anchor.blockTag);
  const request = params[0].blockStateCalls[0];
  assert.deepEqual(Object.keys(request.stateOverrides), ['0x0000000000000000000000000000000000037063']);
  Object.assign(request.stateOverrides, codeSnapshots);
  return rpc(method, params);
}
const meter = createMeter({rpc:meterRpc, blockTag:anchor.blockTag});
const roles = [
  ['reference', 'Studio reference', 'stateless'],
  ['optimized', 'Studio SHAKE-256 port', 'stateless'],
  ['match-adapter', 'ZKNox ML-DSA-65 via Strata raw-key adapter', 'prepared'],
];
const entries = [];
for (const [id, name, keyMode] of roles) {
  const {address, runtimeSha256} = contracts.find(c => c.role === id);
  const rows = [];
  for (const vector of cases) {
    const {valid, verificationGas, setupGas, keySha256} = await meter.measureCase({address, keyMode, case:vector});
    assert.equal(valid, vector.expected, name + ' ' + vector.id);
    assert.equal(setupGas === 0, keyMode === 'stateless');
    rows.push({id:vector.id, keySha256, expected:vector.expected, valid, verificationGas, setupGas});
  }
  const prints = rows.filter(row => row.id.startsWith('captionist-'));
  const keys = new Map();
  for (const row of prints) {
    const setup = keys.get(row.keySha256);
    if (setup !== undefined) assert.equal(row.setupGas, setup, 'A repeated key must have the same cold setup cost');
    keys.set(row.keySha256, row.setupGas);
  }
  const total = field => prints.reduce((sum, row) => sum + row[field], 0);
  const numerator = amortizationCount * total('verificationGas') + total('setupGas');
  const denominator = prints.length * amortizationCount;
  const captionistSummary = {
    verifications:prints.length, distinctKeys:keys.size, meanVerificationGas:total('verificationGas') / prints.length,
    meanSetupGasPerScoredCase:total('setupGas') / prints.length, setupGasByKeySha256:Object.fromEntries(keys),
    adjustedNumerator:numerator, adjustedDenominator:denominator, meanGasPerVerificationAt16:numerator / denominator,
  };
  entries.push({id, name, keyMode, address, runtimeSha256, prizeEligible:false, matchedVerdicts:rows.length, captionistSummary, rows});
}
await checkAnchor(rpc, anchor);
await checkAnchor(rpc, deployedAnchor);
const best = Math.min(...entries.map(e => e.captionistSummary.adjustedNumerator));
const leaders = entries.filter(e => e.captionistSummary.adjustedNumerator === best);
const dependencies = contracts.map(({role,address,runtimeSha256,runtimeBytes,blockNumber,transactionHash,gasUsed}) => ({
  role, address, runtimeSha256, runtimeBytes, deploymentBlock:blockNumber, deploymentTransaction:transactionHash, deploymentGas:gasUsed,
  runtimeSource:codeSnapshots[address.toLowerCase()] ? 'later deployed code injected into original snapshot' : 'deployed at measurement block',
}));
const report = {
  schema:'strata.pq03.three-control-public-replay/1', chainId:46630,
  blockNumber:Number(BigInt(anchor.blockTag)), ...anchor,
  originalStudioPin:originalBlock, dependencies, corpusSha256, meterSourceSha256:sha256(await read('../benchmark/meter.mjs')),
  method:'eth_simulateV1, validation=false, separate simulated transactions in one block; transaction gasUsed includes calldata and intrinsic gas; verification includes the common meter.',
  amortizationCount, publicQualificationOnly:true, heldOutSignaturesDrawn:false, entries,
  incumbent:{entryId:leaders[0].id, tiedEntryIds:leaders.map(e => e.id), meanGasPerVerificationAt16:leaders[0].captionistSummary.meanGasPerVerificationAt16},
};
console.log(JSON.stringify(report, null, 2));
