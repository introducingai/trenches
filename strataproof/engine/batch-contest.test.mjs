import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {commissionFor, checkPlan, proposeBatch, verifyBatch} from './batch-contest.mjs';

const context = round => ({
  round, seed:createHash('sha256').update('strataproof-fixture-' + round).digest('hex')
});

test('eight rights across three controllers need exactly five modeled authorizations', () => {
  const ctx = context(1), result = verifyBatch(ctx,proposeBatch(ctx));
  assert.equal(result.ok,true);
  assert.deepEqual([result.evidence.optimum,result.evidence.unbatched,result.evidence.impressions],[5,10,8]);
  assert.match(result.evidence.scope,/unmeasured/);
});

test('a seeded dependency-aware search saves two calls over greedy packing', () => {
  const ctx = context(2), candidate = proposeBatch(ctx), verdict = verifyBatch(ctx,candidate);
  assert.deepEqual(verdict.evidence.entries.map(e => e.calls),[10,8]);
  const single = structuredClone(candidate);
  single.entries = [candidate.entries[0]];
  assert.match(verifyBatch(ctx,single).summary,/minimum of 8/);
  single.entries = [{solver:'outside-agent', schedule:candidate.entries[1].schedule}];
  assert.deepEqual(verifyBatch(ctx,single).evidence.optimalSolvers,['outside-agent']);
});

test('verifier binds the commission and independently rejects invalid external entries', () => {
  const ctx = context(1);
  const baseline = proposeBatch(ctx);
  assert.equal(verifyBatch(context(2),baseline).ok,false);
  assert.equal(verifyBatch(ctx,{...baseline, commissionHash:'a'.repeat(64)}).ok,false);
  assert.equal(verifyBatch(ctx,{...baseline,extra:'unexpected'}).ok,false);
  assert.equal(verifyBatch(ctx,{...baseline,entries:[baseline.entries[0],baseline.entries[0]]}).ok,false);
  for (const schedule of [
    [['guest-1']], [['to-studio','host-1']], [['host-1','host-1']], [['to-studio'],['host-1','studio-1']],
    [['to-studio'],['to-guest'],['guest-1'],['studio-1'],['studio-2'],['host-1'],['host-2'],['host-3'],['host-4']]
  ]) {
    assert.equal(verifyBatch(ctx,{...baseline,entries:[{solver:'external', schedule}]}).ok,false);
  }
});

test('limits and dependencies apply before any action in the batch', () => {
  const q = commissionFor(context(1));
  assert.throws(() => checkPlan({...q,batchLimits:{...q.batchLimits,studio:1}},
    [['to-studio'],['studio-1','studio-2']]),/oversized/);
  const tweaked = structuredClone(q);
  tweaked.tasks.find(t => t.id === 'host-2').after.push('host-1');
  assert.throws(() => checkPlan(tweaked,[['host-1','host-2']]),/premature/);
});

test('rounds reproduce both the exact objective and a legal full schedule across seeded workloads', () => {
  for (let round=1; round<=16; ++round) {
    const ctx = context(round), p = proposeBatch(ctx), verdict = verifyBatch(ctx,p);
    assert.deepEqual(p,proposeBatch(ctx));
    assert.equal(verdict.ok,true,verdict.summary);
    const q = commissionFor(ctx);
    for (const entry of p.entries) assert.ok(checkPlan(q,entry.schedule) >= verdict.evidence.optimum);
    assert.ok(verdict.evidence.optimum <= verdict.evidence.unbatched);
  }
});
