import assert from 'node:assert/strict';
import {pqCrypto} from '../host/crypto/vendor.mjs';
import {createEngine} from '../host/engine.mjs';
import {replay} from '../host/replay.mjs';

export async function reproduce(record,expectedSha256) {
  const verdict = await replay(record,expectedSha256);
  const engine = createEngine(pqCrypto);
  const spec = engine.createSpec(verdict.seed);
  let cursor = 0;
  for (const entry of record.evidence.entries) {
    for (const batch of entry.batches) {
      const candidate = engine.signPlan(spec,cursor++);
      assert.deepEqual(candidate,batch,'Frozen solver produced a different signed batch');
    }
  }
  assert.equal(cursor,spec.actions.length+engine.controllers.length);
  return {...verdict,regeneratedSignatures:cursor};
}
