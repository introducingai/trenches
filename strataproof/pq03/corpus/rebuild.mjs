// Recreate the qualification corpus from the two existing, pinned Strata fixtures.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';

async function fixture(file, digest) {
  const raw = await readFile(new URL('../../engine/fixtures/' + file, import.meta.url));
  assert.equal(createHash('sha256').update(raw).digest('hex'), digest, file);
  return JSON.parse(raw);
}
const nist = await fixture('acvp-vectors.json', '264b2a409c3ccbc32655c4cf6057ff3068eb13f499b0226a3de056b5812adac3');
const press = await fixture('press-vector.json', '857e7f31eaa20dd177eb7db73f70c1d6924871be10162f74201b2e0d06c79af6');
const cases = nist.map(test => ({
  id: 'nist-' + test.tcId, source: 'nist-acvp', pk: test.pk.toLowerCase(),
  message: test.message.toLowerCase(), context: test.context.toLowerCase(),
  signature: test.signature.toLowerCase(), expected: test.expected
}));
for (const [index, action] of press.actions.entries()) {
  cases.push({
    id: 'captionist-' + (index + 1), source: 'captionist',
    pk: Buffer.from(press.publicKeys[action.keyHash], 'base64').toString('hex'),
    message: action.signedDigest.slice(2).toLowerCase(), context: '',
    signature: Buffer.from(action.signature, 'base64').toString('hex'), expected: true
  });
}
const corpus = {schema: 'strata.pq03.corpus/1', cases};
await writeFile(new URL('./vectors.json', import.meta.url), JSON.stringify(corpus, null, 2) + '\n');
