import assert from 'node:assert/strict';
import test from 'node:test';
import { propose, verify } from './jobs.mjs';

const context = { round: 1, seed: 'a'.repeat(64), inputs: {} };

test('checks every reference case and public authorization, and rejects a changed verdict', async () => {
  const candidate = await propose('mldsa-conformance', context);
  const result = await verify('mldsa-conformance', context, candidate);
  assert.equal(result.ok, true);
  assert.equal(candidate.cases.filter(c => c.accepted).length, 3);
  assert.equal(candidate.variants.length, 6);
  assert.equal(candidate.releaseSignatures.filter(s => s.accepted && s.alteredDigestRejected).length, 6);
  const forged = structuredClone(candidate);
  forged.cases[0].accepted = !forged.cases[0].accepted;
  await assert.rejects(verify('mldsa-conformance', context, forged));
});

test('BFS agrees with composition counts for every supported capacity and slot count', async () => {
  const done = new Set();
  for (let n = 0; n < 500 && done.size < 18; n++) {
    const ctx = { ...context, seed: n.toString(16).padStart(64,'0') };
    const candidate = await propose('edition-conservation', ctx);
    const key = candidate.cap + '/' + candidate.branches;
    if (done.has(key)) continue;
    assert.equal((await verify('edition-conservation', ctx, candidate)).ok, true);
    assert.equal(candidate.statesByIssued.at(-1), 1);
    const forged = { ...candidate, transitions: candidate.transitions + 1 };
    await assert.rejects(verify('edition-conservation', ctx, forged));
    done.add(key);
  }
  assert.equal(done.size, 18);
});

test('benchmark requires verified-round dependencies and rejects altered gas, count or seed', async () => {
  const ctx = { ...context, inputs: {} };
  await assert.rejects(propose('settlement-baseline', ctx));
  for (const id of ['mldsa-conformance','edition-conservation']) {
    ctx.inputs[id] = await propose(id,ctx);
    assert.equal((await verify(id,ctx,ctx.inputs[id])).ok,true);
  }
  const c = await propose('settlement-baseline',ctx);
  assert.equal((await verify('settlement-baseline',ctx,c)).ok,true);
  assert.equal(c.historical.totalGas,87605498);
  for (const mutate of [
    v => {v.historical.totalGas--},
    v => {v.model.minimumIssueAuthorizations++},
    v => {v.seed = 'b'.repeat(64)}
  ]) {
    const changed = structuredClone(c);
    mutate(changed);
    await assert.rejects(verify('settlement-baseline',ctx,changed));
  }
});
