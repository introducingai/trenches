import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {originalGameRound} from '../web/press-versions.mjs';
import {localPress, pressRequest} from './press.mjs';

const sha256 = text => '0x' + createHash('sha256').update(text).digest('hex');

// The first public v1 receipt and the v2 review-pack receipt pin the raw HTTP response
// as well as the underlying record. Both games were settled before v3 existed.
const archives = [
  {
    version: 1, id: 'fa0eb92a-b051-4104-b3aa-3ae9fe8a6c63', seed: 2813732683599844,
    editionIds: [1737,1250,3,944], motif: 'banner',
    brief: 'Correct the official version with one small edit.', rule: 'Make the chart the villain.',
    picks: ['A','C','B'], winner: 'C',
    receiptHash: '0xcd795f74317d29d45a1eb8323ffed91c549da262fbe2cdba9177946e0330254c',
    envelopeHash: '0xe80fae25181b16c8d6b894f91164523c199e7e8979547f79dcbc784956615e3e'
  },
  {
    version: 2, id: '4e7429df-31bf-423e-9e40-f82385ffc23d', seed: 2086303456731718,
    editionIds: [697,3106,3,852], motif: 'bowl',
    brief: 'Leave a place at the table for a missing regular.', rule: 'Every print must show a visible seam.',
    picks: ['B','C','A'], winner: 'B',
    receiptHash: '0xde1e721ff05ba1911ace96672fce0b3c39663bcd3def0ee9f27486338178cfba',
    envelopeHash: '0x33ad69744f21089eebe461aff6284f7ece204d1702e725eee5fb944b0b850a7e'
  }
];

for (const archive of archives) test('pending v'+archive.version+' room settles to the exact archived response', async t => {
  const {id, version, picks, winner, receiptHash, envelopeHash}=archive;
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const press = localPress(db);
  const origin = 'http://field.test';
  const result = () => pressRequest(new Request(origin + '/api/press/results/' + id), press);
  assert.equal((await result()).status, 404);

  const room = originalGameRound(version,archive);
  assert.equal(room.version??1,version);
  const key = 'archived-ballot-capability';
  db.prepare('INSERT INTO press_games(seq,id,capability,opened,round) VALUES(1,?,?,?,?)')
    .run(id, sha256(key), Date.now(), JSON.stringify(room));

  const vote = () => pressRequest(new Request(origin + '/api/press/vote', {
    method: 'POST',
    headers: {'Content-Type': 'application/json', Origin: origin},
    body: JSON.stringify({id, key, picks})
  }), press);
  const settled = await vote();
  assert.equal(settled.status, 200);
  const bytes = await settled.text();
  const envelope = JSON.parse(bytes);
  assert.equal(envelope.record.schema, 'trenches/press-result/'+version);
  assert.deepEqual(envelope.record.winners, [winner]);
  assert.equal(sha256(JSON.stringify(envelope.record)), receiptHash);
  assert.equal(envelope.receiptSha256, receiptHash);
  assert.equal(sha256(bytes), envelopeHash);
  assert.equal(db.prepare('SELECT result FROM press_games WHERE id=?').get(id).result, bytes);
  assert.equal(await (await result()).text(), bytes);
  assert.equal(await (await vote()).text(), bytes);
});
