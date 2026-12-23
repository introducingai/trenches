import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { mkdtemp, mkdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { projection } from './projection.mjs';

let root, server, url;
before(async () => {
  root = await mkdtemp(join(tmpdir(), 'strataproof-http-'));
  server = projection(root);
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  url = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await new Promise(resolve => server.close(resolve));
  await rm(root, {recursive:true,force:true});
});
test('boards and content-addressed receipts are public, read-only and separately cached', async () => {
  assert.equal((await fetch(url + '/healthz')).status, 200);
  assert.equal((await fetch(url + '/results.json')).status, 503);
  const payload = '{"round":1}';
  const sha = createHash('sha256').update(payload).digest('hex');
  await mkdir(join(root, 'receipts'));
  await writeFile(join(root,'results.json'), '{"completedRounds":1}');
  await writeFile(join(root,'receipts',sha + '.json'), payload);
  for (const name of ['/results.json','/api/board.json']) {
    const res = await fetch(url + name);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.equal((await res.json()).completedRounds, 1);
  }
  const receipt = await fetch(url + '/receipts/' + sha + '.json');
  assert.equal(await receipt.text(), payload);
  assert.match(receipt.headers.get('cache-control'), /immutable/);
  const head = await fetch(url + '/receipts/' + sha + '.json', {method:'HEAD'});
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.equal((await fetch(url + '/results.json', {method:'POST'})).status, 405);
  assert.equal((await fetch(url + '/receipts/' + 'f'.repeat(64) + '.json')).status, 404);
  await symlink(join(root,'results.json'), join(root,'receipts','e'.repeat(64)+'.json'));
  assert.equal((await fetch(url + '/receipts/' + 'e'.repeat(64) + '.json')).status, 404);
  for (const path of ['/ledger.json','/receipts/../../state','/receipts/%2e%2e%2fetc%2fpasswd'])
    assert.equal((await fetch(url + path)).status, 404);
});
