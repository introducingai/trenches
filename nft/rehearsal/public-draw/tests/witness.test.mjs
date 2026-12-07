import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {sha256} from 'ethers';
import {previewDraw} from '../witness/observe.mjs';

const pinnedCommitment = '0x855e71c2f0326c454fda4c770ba6fee7925b96d3810e84b73f2043f0cc771421';
const bytes = name => readFileSync(new URL('../witness/'+name,import.meta.url));

test('the published preview replays from its pre-release commitment and exact signed pulse', () => {
  const raw = bytes('commitment.json');
  const commitment = JSON.parse(raw);
  const receipt = JSON.parse(bytes('receipt.json'));
  assert.equal(sha256(raw), pinnedCommitment);
  assert.equal(receipt.commitmentSha256, pinnedCommitment);
  assert.equal(receipt.chainId, commitment.chainId);
  assert.equal(receipt.round, commitment.round);
  assert.equal(receipt.networkHash, commitment.networkHash);
  assert.equal(sha256(receipt.signature), receipt.randomness);
  assert.ok(Date.parse(receipt.verification.timestampUTC) >= Date.parse(commitment.scheduledUTC));
  const replay = previewDraw(commitment, receipt.randomness);
  assert.equal(replay.seed, receipt.seed);
  assert.deepEqual(replay.pairs, receipt.pairs);
  for (const [key, pool] of [['trench',commitment.trenchIds],['resident',commitment.residentIds]]) {
    assert.deepEqual(new Set(replay.pairs.map(pair => pair[key])), new Set(pool));
  }
});
