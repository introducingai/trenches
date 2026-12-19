// Read-only qualification reference, Node 24 with OpenSSL 3.5 or later.
import assert from 'node:assert/strict';
import {createHash, createPublicKey, verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';

const corpusSha256 = 'd907198299623c174a578f2da4808f36d4c5471374226e14135434514bb77bb5';
const raw = await readFile(new URL('./vectors.json', import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'), corpusSha256);
const {schema, cases} = JSON.parse(raw);
assert.equal(schema, 'strata.pq03.corpus/1');
const ids = [
  ...Array.from({length: 15}, (_, i) => 'nist-' + (i + 31)),
  ...Array.from({length: 6}, (_, i) => 'captionist-' + (i + 1))
];
assert.deepEqual(cases.map(test => test.id), ids);
const derPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
function decode(hex) {
  assert.match(hex, /^(?:[0-9a-f]{2})*$/);
  return Buffer.from(hex, 'hex');
}
function flipFirstBit(input) {
  const altered = input.length ? Buffer.from(input) : Buffer.alloc(1);
  altered[0] ^= 1;
  return altered;
}
const counts = {'nist-acvp': {accepted: 0, rejected: 0}, captionist: {accepted: 0, rejected: 0}};
let changedInputsRejected = 0;
for (const row of cases) {
  const pk = decode(row.pk), signature = decode(row.signature);
  const message = decode(row.message), context = decode(row.context);
  assert.equal(pk.length, 1952);
  assert.equal(signature.length, 3309);
  assert.ok(context.length <= 255);
  const key = createPublicKey({format: 'der', type: 'spki', key: Buffer.concat([derPrefix, pk])});
  const verdict = verify(null, message, {key, context}, signature);
  assert.equal(verdict, row.expected, row.id);
  counts[row.source][verdict ? 'accepted' : 'rejected']++;
  if (verdict) {
    assert.equal(verify(null, flipFirstBit(message), {key, context}, signature), false, row.id + ' changed message');
    assert.equal(verify(null, message, {key, context: flipFirstBit(context)}, signature), false, row.id + ' changed context');
    changedInputsRejected += 2;
  }
}
assert.deepEqual(counts, {'nist-acvp': {accepted: 3, rejected: 12}, captionist: {accepted: 6, rejected: 0}});
assert.equal(changedInputsRejected, 18);
console.log(JSON.stringify({
  schema: 'strata.pq03.corpus-reference/1', suite: 'ML-DSA-65', interface: 'external-pure',
  implementation: 'Node crypto.verify / OpenSSL', node: process.versions.node, openssl: process.versions.openssl,
  corpusSha256, expectedVerdictsMatched: cases.length, suites: counts, changedInputsRejected
}, null, 2));
