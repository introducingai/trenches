import test from 'node:test';
import assert from 'node:assert/strict';
import {handleProblems} from './problems.mjs';

class Bucket {
  objects = new Map();
  revision = 0;
  archiveFailure = false;
  async get(key) {
    const item = this.objects.get(key);
    return item ? {etag: item.etag, json: async () => JSON.parse(item.text)} : null;
  }
  async put(key, text, {onlyIf}) {
    if (key.includes('/brief/') && this.archiveFailure) throw Error('temporarily unavailable');
    const current = this.objects.get(key);
    if (onlyIf.etagDoesNotMatch === '*' && current) return null;
    if (onlyIf.etagMatches && (!current || current.etag !== onlyIf.etagMatches)) return null;
    const item = {etag: String(++this.revision), text};
    this.objects.set(key, item);
    return {etag: item.etag};
  }
}

const sample = {
  title: 'Trace a restored bridge',
  question: 'Can a reader verify which print layer changed?',
  technical: 'Each untouched layer must remain bound to its original index.',
  creative: 'An artist should be able to credit an earlier Captionist fragment.',
  baseline: 'Publish all layer hashes to two independent readers.',
  fixture: 'Eight numbered layers with two replacements in a single print.',
  acceptance: 'Both readers accept the same new root and reject a reordered layer.',
  publish: true
};
const base = 'https://strataproof.example/api/proof/problems';
const post = (bucket, body, headers = {}) => handleProblems(new Request(base, {
  method: 'POST', headers: {'content-type': 'application/json', ...headers},
  body: typeof body === 'string' ? body : JSON.stringify(body)
}), {BUCKET: bucket});
const read = (bucket, suffix = '') => handleProblems(new Request(base + suffix), {BUCKET: bucket});

test('publishes normalized briefs, archives by digest, and keeps limiter data private', async () => {
  const bucket = new Bucket();
  assert.deepEqual(await (await read(bucket)).json(), {problems: [], limit: 50});
  const res = await post(bucket, sample, {'cf-connecting-ip':'192.0.2.1'});
  assert.equal(res.status, 201);
  const {problem, duplicate} = await res.json();
  assert.equal(duplicate, false);
  assert.match(problem.id, /^[a-f0-9]{64}$/);
  assert.equal(problem.status, 'proposed');
  const second = await post(bucket, {...sample, technical: '  ' + sample.technical});
  assert.deepEqual(await second.json(), {problem, duplicate: true});
  assert.deepEqual(await (await read(bucket)).json(), {problems: [problem], limit: 50});
  assert.deepEqual(await (await read(bucket, '?id=' + problem.id)).json(), {problem});
  assert.ok([...bucket.objects.values()].every(item => !item.text.includes('192.0.2.1')));
});

test('requires public sharing, concrete fields, stream bounds and JSON media type', async () => {
  const bucket = new Bucket();
  for (const body of [{...sample, publish: false}, {...sample, extra: 'unwanted'}, {...sample, creative: 'no'}, {...sample, title: 'line\ntitle'}, '{']) {
    assert.equal((await post(bucket, body)).status, 400);
  }
  assert.equal((await post(bucket, ' '.repeat(16001))).status, 413);
  assert.equal((await post(bucket, sample, {'content-type': 'text/plain'})).status, 415);
  assert.equal((await post(bucket, sample, {origin: 'https://spam.example'})).status, 403);
  assert.equal(bucket.objects.size, 0);
});

test('concurrent distinct submissions survive and repeated entries converge', async () => {
  const bucket = new Bucket();
  const payloads = [sample, {...sample, title: 'A second proof study'}, {...sample, title: 'A third proof study'}, sample];
  const results = await Promise.all(payloads.map(b => post(bucket, b)));
  assert.deepEqual(results.map(r => r.status).sort(), [200, 201, 201, 201]);
  const {problems} = await (await read(bucket)).json();
  assert.equal(new Set(problems.map(entry => entry.id)).size, 3);
});

test('limits by edge IP and globally while allowing an idempotent retry at quota', async () => {
  const bucket = new Bucket();
  const headers = {'cf-connecting-ip': '192.0.2.3'};
  await post(bucket, sample, headers);
  for (let i = 1; i < 3; i++) assert.equal((await post(bucket, {...sample, title: 'Submission number ' + i}, headers)).status, 201);
  const limited = await post(bucket, {...sample, title: 'Submission number four'}, headers);
  assert.equal(limited.status, 429);
  assert.ok(Number(limited.headers.get('retry-after')) > 0);
  assert.equal((await post(bucket, sample, headers)).status, 200);
  for (let i = 3; i < 20; i++) assert.equal((await post(bucket, {...sample, title: 'Submission number ' + i})).status, 201);
  assert.equal((await post(bucket, {...sample, title: 'Submission number twenty'})).status, 429);
});

test('retry repairs interrupted archival write without counting the proposal twice', async () => {
  const bucket = new Bucket();
  bucket.archiveFailure = true;
  assert.equal((await post(bucket, sample)).status, 503);
  const [existing] = (await (await read(bucket)).json()).problems;
  assert.deepEqual((await (await read(bucket, '?id=' + existing.id)).json()).problem, existing);
  bucket.archiveFailure = false;
  assert.equal((await post(bucket, sample)).status, 200);
  assert.equal((await (await read(bucket)).json()).problems.length, 1);
  assert.ok([...bucket.objects.keys()].some(k => k.endsWith(existing.id + '.json')));
});

test('archives the oldest retained brief before trimming a full board', async () => {
  const bucket = new Bucket();
  await post(bucket, sample);
  const [indexKey, object] = [...bucket.objects.entries()].find(([key]) => key.endsWith('index.json'));
  const state = JSON.parse(object.text);
  const original = state.problems[0];
  const oldestId = 'd'.repeat(64);
  state.problems = Array.from({length: 50}, (_, i) => ({...original, id: i === 49 ? oldestId : i.toString(16).padStart(64,'0')}));
  bucket.objects.set(indexKey, {...object, text: JSON.stringify(state)});
  assert.equal((await post(bucket, {...sample, title:'A new space on the board'})).status, 201);
  const {problems} = await (await read(bucket)).json();
  assert.equal(problems.length, 50);
  assert.ok(!problems.some(p => p.id === oldestId));
  assert.equal((await (await read(bucket, '?id=' + oldestId)).json()).problem.id, oldestId);
});

test('reports unsupported methods, missing storage and absent IDs explicitly', async () => {
  assert.equal((await handleProblems(new Request(base), {})).status, 503);
  assert.equal((await handleProblems(new Request(base,{method:'DELETE'}), {BUCKET:new Bucket()})).status, 405);
  assert.equal((await read(new Bucket(), '?id=bad')).status, 400);
  assert.equal((await read(new Bucket(), '?id=' + '0'.repeat(64))).status, 404);
});
