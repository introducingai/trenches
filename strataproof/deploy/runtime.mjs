import assert from 'node:assert/strict';
import { createPublicKey, verify, webcrypto } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const [major, minor, patch] = process.versions.node.split('.').map(Number);
assert(major > 24 || (major === 24 && (minor > 22 || (minor === 22 && patch >= 3))),
  'StrataProof requires Node 24.22.3 or newer.');
const vectors = JSON.parse(await readFile(new URL('../engine/fixtures/acvp-vectors.json', import.meta.url), 'utf8'));
const test = vectors.find(v => v.expected && v.context.length > 0);
assert(test, 'Missing ML-DSA-65 positive vector with context.');
const pk = Buffer.from(test.pk, 'hex');
const message = Buffer.from(test.message, 'hex');
const signature = Buffer.from(test.signature, 'hex');
const context = Buffer.from(test.context, 'hex');
const spki = Buffer.concat([Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex'), pk]);
const key = createPublicKey({ key: spki, format: 'der', type: 'spki' });
assert(verify(null, message, { key, context }, signature), 'Native ML-DSA verification failed.');
const publicKey = await webcrypto.subtle.importKey('raw-public', pk, 'ML-DSA-65', false, ['verify']);
assert(await webcrypto.subtle.verify({ name: 'ML-DSA-65', context }, publicKey, signature, message),
  'WebCrypto ML-DSA verification failed.');
console.log('StrataProof workers are compatible with Node ' + process.versions.node + ' / OpenSSL ' + process.versions.openssl + '.');
