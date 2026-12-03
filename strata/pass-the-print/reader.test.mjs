import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { cp, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { digest, jsonBytes, ORIGINAL, signedBytes, verifyCandidate } from './reader.mjs';
import { generate } from './make-fixture.mjs';

const reference = fileURLToPath(new URL('./bundle/', import.meta.url));
const pin = '0b4f1d414da56fcad5623b7aea34a6c4fa10d831d6850eeebadd9f9e88114d3b';
const read = (dir, name) => readFile(join(dir, name));

async function newDirectory(t) {
  const parent = await mkdtemp(join(tmpdir(), 'strata-print-'));
  t.after(() => rm(parent, { recursive: true, force: true }));
  return join(parent, 'bundle');
}

async function copyFixture(t) {
  const dir = await newDirectory(t);
  await cp(reference, dir, { recursive: true });
  return dir;
}

test('pinned checkpoint, original SVG and authorized revision match the frozen exhibit', async () => {
  assert.equal(digest(await read(reference, 'checkpoint.json')), pin);
  const result = await verifyCandidate(reference, pin, 'b');
  assert.equal(result.originalSha256, ORIGINAL);
  assert.notEqual(result.svgSha256, ORIGINAL);
  assert.equal(result.svgSha256, digest(await read(reference, 'revision.svg')));
  assert.equal(result.revision, 1);
});

test('retired-key candidate has a genuine ECDSA signature yet fails the successor policy', async () => {
  const checkpoint = JSON.parse(await read(reference, 'checkpoint.json'));
  const legacy = createPublicKey({ key: Buffer.from(checkpoint.legacySpki, 'base64'), type: 'spki', format: 'der' });
  const message = signedBytes('revision', await read(reference, 'revision.json'));
  assert.equal(verify('sha256', message, { key: legacy, dsaEncoding: 'ieee-p1363' },
    await read(reference, 'candidate-a.sig')), true);
  await assert.rejects(verifyCandidate(reference, pin, 'a'), /successor authorization/);
});

test('a supplied trusted checkpoint pin is required', async () => {
  await assert.rejects(verifyCandidate(reference, '', 'b'), /external checkpoint/);
  await assert.rejects(verifyCandidate(reference, 'a'.repeat(64), 'b'), /fingerprint mismatch/);
  await assert.rejects(verifyCandidate(reference, pin, '../b'), /Unknown candidate/);
});

for (const [file, message] of [
  ['original.svg', /Historical SVG/],
  ['revision.svg', /Revision does not match/],
  ['checkpoint.json', /Checkpoint fingerprint/],
  ['handoff.json', /Handoff does not match/],
  ['revision.json', /Revision does not match/],
  ['handoff.old.sig', /legacy approval/],
  ['handoff.new.sig', /successor approval/],
  ['candidate-b.sig', /successor authorization/]
]) {
  test('rejects single-byte modification of ' + file, async t => {
    const dir = await copyFixture(t);
    const bytes = await read(dir, file);
    bytes[bytes.length - 1] ^= 1;
    await writeFile(join(dir, file), bytes);
    await assert.rejects(verifyCandidate(dir, pin, 'b'), message);
  });
}

for (const [field, value] of [
  ['epoch', 0], ['revision', 2], ['work', 'other'], ['handoffSha256', 'a'.repeat(64)],
  ['baseSvgSha256', 'a'.repeat(64)], ['type', 'strata.print.recovery.v1'], ['successorSpki', 'unexpected']
]) {
  test('rejects unauthorized revision schema or lineage: ' + field, async t => {
    const dir = await copyFixture(t);
    const record = JSON.parse(await read(dir, 'revision.json'));
    record[field] = value;
    await writeFile(join(dir, 'revision.json'), jsonBytes(record));
    await assert.rejects(verifyCandidate(dir, pin, 'b'), /Revision does not match/);
  });
}

test('rejects a signature from a different operation', async t => {
  const dir = await copyFixture(t);
  await writeFile(join(dir, 'candidate-b.sig'), await read(dir, 'handoff.new.sig'));
  await assert.rejects(verifyCandidate(dir, pin, 'b'), /successor authorization/);
});

test('rejects duplicate keys and malformed checkpoint key algorithms', async t => {
  const dir = await copyFixture(t);
  const bytes = await read(dir, 'checkpoint.json');
  const duplicate = Buffer.from(bytes.toString().replace('{"type":', '{"epoch":0,"type":'));
  await writeFile(join(dir, 'checkpoint.json'), duplicate);
  await assert.rejects(verifyCandidate(dir, digest(duplicate), 'b'), /Checkpoint does not match/);
  const record = JSON.parse(bytes);
  record.successorSpki = record.legacySpki;
  const invalid = jsonBytes(record);
  await writeFile(join(dir, 'checkpoint.json'), invalid);
  await assert.rejects(verifyCandidate(dir, digest(invalid), 'b'), /key algorithm/);
});

test('a new rehearsal uses new public keys and preserves previously published fixtures on retry', async t => {
  const dir = await newDirectory(t);
  const originalFile = join(reference, 'original.svg');
  const newPin = await generate(originalFile, dir);
  assert.notEqual(newPin, pin);
  const results = await Promise.allSettled(['a', 'b'].map(candidate => verifyCandidate(dir, newPin, candidate)));
  assert.equal(results.filter(result => result.status === 'fulfilled').length, 1);
  await assert.rejects(generate(originalFile, dir), { code: 'EEXIST' });
  assert.equal(digest(await read(dir, 'checkpoint.json')), newPin);
});
