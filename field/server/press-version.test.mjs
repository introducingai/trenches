import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {originalRound as issueLegacyRoom} from '../web/original-game.mjs';
import {localPress, pressRequest} from './press.mjs';

const sha256 = text => '0x' + createHash('sha256').update(text).digest('hex');

// These two hashes pin the compact JSON bytes of the first public v1 receipt
// and its whole HTTP envelope. The field suite runs without the NFT package.
const id = 'fa0eb92a-b051-4104-b3aa-3ae9fe8a6c63';
const receiptHash = '0xcd795f74317d29d45a1eb8323ffed91c549da262fbe2cdba9177946e0330254c';
const envelopeHash = '0xe80fae25181b16c8d6b894f91164523c199e7e8979547f79dcbc784956615e3e';

test('the current press settles an already-issued unversioned SQLite room to its exact public v1 receipt', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const press = localPress(db);
  const origin = 'http://field.test';
  const result = () => pressRequest(new Request(origin + '/api/press/results/' + id), press);
  assert.equal((await result()).status, 404);

  const room = issueLegacyRoom({
    seed: 2813732683599844,
    editionIds: [1737, 1250, 3, 944],
    brief: 'Correct the official version with one small edit.',
    rule: 'Make the chart the villain.',
    motif: 'banner'
  });
  assert.equal(Object.hasOwn(room, 'version'), false);
  const key = 'archived-ballot-capability';
  db.prepare('INSERT INTO press_games(seq,id,capability,opened,round) VALUES(1,?,?,?,?)')
    .run(id, sha256(key), Date.now(), JSON.stringify(room));

  const vote = () => pressRequest(new Request(origin + '/api/press/vote', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Origin: origin},
    body: JSON.stringify({id, key, picks: ['A', 'C', 'B']})
  }), press);
  const settled = await vote();
  assert.equal(settled.status, 200);
  const bytes = await settled.text();
  const envelope = JSON.parse(bytes);
  assert.equal(envelope.record.schema, 'trenches/press-result/1');
  assert.deepEqual(envelope.record.winners, ['C']);
  assert.equal(sha256(JSON.stringify(envelope.record)), receiptHash);
  assert.equal(envelope.receiptSha256, receiptHash);
  assert.equal(sha256(bytes), envelopeHash);
  assert.equal(db.prepare('SELECT result FROM press_games WHERE id=?').get(id).result, bytes);
  assert.equal(await (await result()).text(), bytes);
  assert.equal(await (await vote()).text(), bytes);
});
