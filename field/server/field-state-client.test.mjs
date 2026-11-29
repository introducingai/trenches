import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { fieldRequest } from './api.mjs';
import { localStore } from './local-store.mjs';
import { readFieldState } from '../web/field-state.mjs';

test('the Field view recovers a five-hour backlog through read-only state requests', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const store = localStore(db);
  let now = 0;
  const get = async (...args) => {
    assert.deepEqual(args, ['/api/state']);
    const response = await fieldRequest(new Request('https://field.test' + args[0]), store, () => now);
    const data = await response.json();
    if (response.ok) return data;
    throw Object.assign(new Error(data.error), { status: response.status, retryAfter: response.headers.get('Retry-After') });
  };
  await get('/api/state');
  now += 5 * 60 * 60 * 1000;
  const delays = [];
  const notices = [];
  const state = await readFieldState(get, {
    isCurrent: () => true, onRetry: error => notices.push(error.status), wait: async ms => delays.push(ms)
  });
  assert.equal(state.round, 301);
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM field_round').get().count, 300);
  assert.deepEqual(notices, [503]);
  assert.deepEqual(delays, [1000]);
});

test('a state poll bounds retries and stops if the view becomes inactive while waiting', async () => {
  const unavailable = Object.assign(new Error('busy'), { status: 503, retryAfter: '1' });
  let active = true;
  let calls = 0;
  const get = async () => { calls++; throw unavailable; };
  const options = { isCurrent: () => active, onRetry() {}, wait: async () => {} };
  await assert.rejects(readFieldState(get, options), unavailable);
  assert.equal(calls, 3);
  calls = 0;
  await assert.rejects(readFieldState(get, { ...options, wait: async () => { active = false; } }), unavailable);
  assert.equal(calls, 1);
});

test('other errors and unsupported retry intervals stay with the normal polling loop', async () => {
  for (const [status, retryAfter] of [[409,'1'], [503,null], [503,'0'], [503,'120'], [503,'invalid']]) {
    const error = Object.assign(new Error('unavailable'), { status, retryAfter });
    const fail = () => assert.fail('no short follow-up read should be scheduled');
    await assert.rejects(readFieldState(async () => { throw error; }, { isCurrent: () => true, onRetry: fail, wait: fail }), error);
  }
});
