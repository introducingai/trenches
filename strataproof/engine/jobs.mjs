import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify as nativeVerify, webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { batchJob, proposeBatch, verifyBatch } from './batch-contest.mjs';

export const jobs = [
  {
    id: 'mldsa-conformance', title: 'ML-DSA signature conformance', dependsOn: [],
    question: 'Do these ML-DSA-65 signatures match the published verdicts and bind their messages and contexts?'
  },
  {
    id: 'edition-conservation', title: 'Edition conservation', dependsOn: [],
    question: 'Which balances and issued counts are reachable for a finite edition under delegation and issue?'
  },
  {
    id: 'settlement-baseline', title: 'Settlement and batching', dependsOn: ['mldsa-conformance', 'edition-conservation'],
    question: 'What did the five historical actions cost, and how many batches does a new fixed-holder allocation require?'
  },
  batchJob
];

const pins = {
  'acvp-vectors.json': '264b2a409c3ccbc32655c4cf6057ff3068eb13f499b0226a3de056b5812adac3',
  'settlement-baseline.json': 'a5f9fffc3d6395631a125e59673d6cb54c3b7b53723a269a917e3e4bc3104836',
  'press-vector.json': '857e7f31eaa20dd177eb7db73f70c1d6924871be10162f74201b2e0d06c79af6',
  'challenge.json': '0bc1d353d258ddc2ed436baf3e48ae0441798dcc660506c3821c33e6c723dd8a'
};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
async function fixture(name) {
  const bytes = await readFile(new URL('./fixtures/' + name, import.meta.url));
  assert.equal(sha(bytes), pins[name], 'Unexpected fixture ' + name);
  return JSON.parse(bytes);
}
function sample(context, label, bound) {
  // Bounded parameters, reproducible on any machine. These are public workload seeds.
  const digest = sha(context.seed + ':' + context.round + ':' + label);
  return Number.parseInt(digest.slice(0, 8), 16) % bound;
}
function validate(id, context) {
  assert(jobs.some(j => j.id === id), 'Unknown job');
  assert(Number.isSafeInteger(context.round) && context.round >= 1, 'Invalid round');
  assert.match(context.seed, /^[0-9a-f]{64}$/);
}
function header(id, context) {
  return { job: id, round: context.round, seed: context.seed };
}
function change(data, offset, context, label) {
  const result = Buffer.from(data.length ? data : [0]);
  result[offset] ^= 1 << sample(context, label, 8);
  return result;
}

const derPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
async function signatureCheck(pk, signature, reader) {
  assert.equal(pk.length, 1952);
  assert.equal(signature.length, 3309);
  if (reader === 'node') {
    const key = createPublicKey({ key: Buffer.concat([derPrefix, pk]), format: 'der', type: 'spki' });
    return (message, context) => nativeVerify(null, message, {key, context}, signature);
  }
  const key = await webcrypto.subtle.importKey('raw-public', pk, 'ML-DSA-65', false, ['verify']);
  return (message, context) => webcrypto.subtle.verify({name: 'ML-DSA-65', context}, key, signature, message);
}
async function signatureVerdicts(context, reader) {
  const vectors = await fixture('acvp-vectors.json');
  assert.deepEqual(vectors.map(v => v.tcId), Array.from({ length: 15 }, (_, i) => 31 + i));
  const cases = [];
  const variants = [];
  for (const v of vectors) {
    const pk = Buffer.from(v.pk, 'hex'), signature = Buffer.from(v.signature, 'hex');
    const message = Buffer.from(v.message, 'hex'), ctx = Buffer.from(v.context, 'hex');
    const check = await signatureCheck(pk, signature, reader);
    const accepted = await check(message, ctx);
    assert.equal(accepted, v.expected, 'Unexpected verdict for NIST case ' + v.tcId);
    cases.push({ id: v.tcId, accepted });
    if (!v.expected) continue;
    for (const field of ['message', 'context']) {
      const original = field === 'message' ? message : ctx;
      const label = v.tcId + '/' + field;
      const offset = sample(context, label + '/offset', Math.max(original.length, 1));
      const altered = change(original, offset, context, label + '/bit');
      const valid = await check(field === 'message' ? altered : message, field === 'context' ? altered : ctx);
      assert.equal(valid, false, 'Changed input accepted');
      variants.push({ id: v.tcId, field, offset, inputSha256: sha(altered), accepted: valid });
    }
  }
  const release = await fixture('press-vector.json');
  const releaseSignatures = [];
  assert.equal(release.actions.length, 6);
  for (const action of release.actions) {
    const key = Buffer.from(release.publicKeys[action.keyHash], 'base64');
    const check = await signatureCheck(key, Buffer.from(action.signature, 'base64'), reader);
    assert.match(action.signedDigest, /^0x[0-9a-f]{64}$/);
    const bytes = Buffer.from(action.signedDigest.slice(2), 'hex');
    assert.equal(await check(bytes, Buffer.alloc(0)), true, 'Published press signature rejected');
    const offset = sample(context, action.signedDigest + '/offset', bytes.length);
    const different = change(bytes, offset, context, action.signedDigest + '/bit');
    assert.equal(await check(different, Buffer.alloc(0)), false, 'Altered press digest accepted');
    releaseSignatures.push({digest:action.signedDigest, accepted:true, alteredDigestRejected:true});
  }
  return { ...header('mldsa-conformance', context), fixtureSha256:pins['acvp-vectors.json'], cases, variants,
    pressFixtureSha256:pins['press-vector.json'], releaseSignatures };
}

function editionParameters(context) {
  return { cap: 5 + sample(context, 'model-cap', 6), branches: 2 + sample(context, 'model-branches', 3) };
}
function summarizeStates(context, parameters, states, transitions) {
  const sorted = [...states].sort();
  const histogram = Array(parameters.cap + 1).fill(0);
  for (const key of sorted) histogram[Number(key.split(',').at(-1))]++;
  return { ...header('edition-conservation', context), ...parameters,
    states: sorted.length, transitions, statesByIssued: histogram, stateSetSha256: sha(sorted.join('\n') + '\n') };
}
function exploreEdition(context) {
  const p = editionParameters(context);
  const start = Array(p.branches + 1).fill(0);
  start[0] = p.cap;
  const queue = [start], seen = new Set([start.join(',')]);
  let transitions = 0;
  function visit(from, src, dst, quantity) {
    const next = [...from];
    next[src] -= quantity;
    next[dst] += quantity;
    assert(next.every(v => v >= 0) && next.reduce((a, b) => a+b, 0) === p.cap);
    const key = next.join(',');
    transitions++;
    if (!seen.has(key)) { seen.add(key); queue.push(next); }
  }
  for (let i = 0; i < queue.length; i++) {
    const state = queue[i];
    for (let src = 0; src < p.branches; src++) {
      if (!state[src]) continue;
      visit(state, src, p.branches, 1);
      for (let dst = 0; dst < p.branches; dst++) {
        if (dst === src) continue;
        for (let q = 1; q <= state[src]; q++) visit(state, src, dst, q);
      }
    }
  }
  return summarizeStates(context, p, seen, transitions);
}
function enumerateEdition(context) {
  // Every nonnegative composition is reachable by distributing from the root
  // and issuing there. Enumerate compositions independently of the BFS steps.
  const p = editionParameters(context), states = [];
  let transitions = 0;
  function compositions(remaining, values) {
    if (values.length === p.branches) {
      states.push([...values, remaining].join(','));
      for (const n of values) if (n) transitions += 1 + (p.branches - 1) * n;
      return;
    }
    for (let n = 0; n <= remaining; n++) compositions(remaining - n, [...values, n]);
  }
  compositions(p.cap, []);
  return summarizeStates(context, p, states, transitions);
}

function bestBatchCount(allowance, limit) {
  const cost = [0];
  for (let n = 1; n <= allowance; n++) {
    let best = Infinity;
    for (let q = 1; q <= Math.min(limit, n); q++) best = Math.min(best, 1 + cost[n-q]);
    cost.push(best);
  }
  return cost[allowance];
}

async function settlement(context, mathematicalReview) {
  const [receipt, brief] = await Promise.all([fixture('settlement-baseline.json'), fixture('challenge.json')]);
  assert.equal(brief.baseline.chainId, receipt.chainId);
  // The trial ties to the exact upstream work, including dependencies generated
  // for its edition size and slots. The orchestrator checks receipt lineage.
  const pq = context.inputs['mldsa-conformance'], law = context.inputs['edition-conservation'];
  assert(pq?.job === 'mldsa-conformance' && law?.job === 'edition-conservation', 'Missing verified dependencies');
  assert.equal(pq.round, context.round); assert.equal(law.round, context.round);
  assert.equal(pq.fixtureSha256, pins['acvp-vectors.json']);
  assert.equal(pq.pressFixtureSha256, pins['press-vector.json']);
  assert.equal(pq.releaseSignatures.length, 6);
  assert(pq.releaseSignatures.every(s => s.accepted && s.alteredDigestRejected));
  assert.equal(pq.cases.length, 15); assert.equal(pq.cases.filter(c => c.accepted).length, 3);
  assert.equal(pq.variants.length, 6); assert(pq.variants.every(v => !v.accepted));
  assert(law.cap >= 5 && law.cap <= 10 && law.branches >= 2 && law.branches <= 4);
  assert.match(law.stateSetSha256, /^[0-9a-f]{64}$/);
  const records = brief.baseline.transactionIndices.map(i => receipt.transactions[i]);
  const values = records.map(r => r.gasUsed);
  const totalGas = values.reduce((a,b) => a+b,0);
  const medianGas = [...values].sort((a,b) => a-b)[2];
  assert.equal(totalGas, brief.baseline.fullTraceGas);
  assert.equal(medianGas, brief.baseline.medianTransactionGas);
  const allowances = Array(law.branches).fill(0);
  for (let i = 0; i < law.cap; i++) allowances[sample(context,'holder/' + i, law.branches)]++;
  const limit = 1 + sample(context, 'policy-limit', law.cap);
  const counts = allowances.map(n => mathematicalReview ? Math.ceil(n / limit) : bestBatchCount(n,limit));
  return { ...header('settlement-baseline', context),
    receiptSha256: pins['settlement-baseline.json'], challengeSha256:pins['challenge.json'],
    cryptoFixtureSha256: pq.fixtureSha256, modelStateSetSha256: law.stateSetSha256,
    historical: {chainId:receipt.chainId, block:receipt.referenceBlock, signedOperations:values.length,
      totalGas, medianGas, transactionHashes:records.map(r => r.tx)},
    model: {allowances, editionCap:law.cap, maxPrintsPerSignedBatch:limit, batchesByHolder:counts,
      minimumIssueAuthorizations: counts.reduce((a,b) => a+b,0)} };
}

const producers = {
  'mldsa-conformance': ctx => signatureVerdicts(ctx, 'node'),
  'edition-conservation': exploreEdition,
  'settlement-baseline': ctx => settlement(ctx, false),
  'batch-scheduling': proposeBatch
};
export async function propose(jobId, context) {
  validate(jobId, context);
  return producers[jobId](context);
}
export async function verify(jobId, context, candidate) {
  validate(jobId, context);
  if (jobId === batchJob.id) return verifyBatch(context, candidate);
  let expected, summary, evidence;
  if (jobId === 'mldsa-conformance') {
    expected = await signatureVerdicts(context, 'webcrypto');
    summary = '15 NIST verdicts and 6 Captionist signatures verified; 12 altered inputs rejected.';
    evidence = {positive:3, negative:12, publishedPressSignatures:6, altered:12, fixture:expected.fixtureSha256,
      scope:'Native Node and WebCrypto share OpenSSL. Press checks cover the six pinned signed digests, including the valid signature on the refused ninth print.'};
  } else if (jobId === 'edition-conservation') {
    expected = enumerateEdition(context);
    summary = expected.states + ' reachable ledgers and ' + expected.transitions + ' transitions conserve ' + expected.cap + ' rights.';
    evidence = {states:expected.states, transitions:expected.transitions, cap:expected.cap, branches:expected.branches,
      scope:'Finite edition model verified by enumerating balance compositions. Contract bytecode and signer policy are outside the model.'};
  } else {
    expected = await settlement(context, true);
    summary = 'Five historical actions used ' + expected.historical.totalGas + ' gas. The new model needs ' + expected.model.minimumIssueAuthorizations + ' issue authorizations.';
    evidence = {historicalGas:expected.historical.totalGas, minimumIssueAuthorizations:expected.model.minimumIssueAuthorizations,
      scope:'Fixed ownership per branch and a hypothetical batch limit. Results give an authorization-count bound. No candidate gas saving has been measured.'};
  }
  // Strict structural comparison rejects missing, extra or altered claims.
  assert.deepEqual(candidate, expected, 'Candidate differs from the replay verdict');
  return {ok:true, summary, evidence};
}
