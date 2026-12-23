// NIST ACVP-Server, ML-DSA-sigVer-FIPS204. Group 3 uses the external pure
// ML-DSA-65 interface. Vector data and verdicts come from these Git blobs:
// https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/1422a45a43c956461c7a7284ac0d97407c757846
// https://api.github.com/repos/usnistgov/ACVP-Server/git/blobs/9feb76ef191f386e4dc9b255219e5db2cf389159
// This runner verifies the native Node/OpenSSL implementation.
// To assess an EVM verifier, feed the same supported-context vectors to that contract.
import assert from 'node:assert/strict';
import { createPublicKey, createHash, verify } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';

const HEX = /^(?:[A-Fa-f0-9]{2})*$/;
function decode(value) {
  assert.equal(typeof value, 'string');
  assert.ok(HEX.test(value), 'malformed hex');
  return Buffer.from(value, 'hex');
}

// DER SubjectPublicKeyInfo: id-ml-dsa-65 (2.16.840.1.101.3.4.3.18),
// absent algorithm parameters, and a 1952-byte public key BIT STRING.
const spkiPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
const sibling = new URL('./acvp-vectors.json', import.meta.url);
const fixtureUrl = existsSync(sibling) ? sibling : new URL('../engine/fixtures/acvp-vectors.json', import.meta.url);
const rawFile = await readFile(fixtureUrl);
assert.equal(createHash('sha256').update(rawFile).digest('hex'),
  '264b2a409c3ccbc32655c4cf6057ff3068eb13f499b0226a3de056b5812adac3', 'Unexpected ACVP fixture');
const cases = JSON.parse(rawFile);
const expectedIds = Array.from({ length: 15 }, (_, i) => 31 + i);
assert.deepEqual(cases.map(v => v.tcId), expectedIds);
let accepted = 0;
for (const test of cases) {
  const pk = decode(test.pk), signature = decode(test.signature);
  const message = decode(test.message), context = decode(test.context);
  assert.equal(pk.length, 1952);
  assert.equal(signature.length, 3309);
  assert.ok(context.length <= 255);
  assert.equal(typeof test.expected, 'boolean');
  const key = createPublicKey({ key: Buffer.concat([spkiPrefix, pk]), format: 'der', type: 'spki' });
  const valid = verify(null, message, { key, context }, signature);
  assert.equal(valid, test.expected, 'NIST tcId ' + test.tcId);
  accepted += Number(valid);
}
assert.equal(accepted, 3);
console.log('ML-DSA-65 ACVP sigVer group 3 passed: 3 valid, 12 invalid (tcIds 31–45).');
console.log('Runtime: Node ' + process.version + ', OpenSSL ' + process.versions.openssl);
console.log('Vector fixture SHA-256: ' + createHash('sha256').update(rawFile).digest('hex'));
