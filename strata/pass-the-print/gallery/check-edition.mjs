import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const [path] = process.argv.slice(2);
if (!path) throw new Error('Usage: node gallery/check-edition.mjs EDITION.html');
const edition = await readFile(path, 'utf8');
const source = edition.match(/<script id="edition-source" type="application\/octet-stream">([A-Za-z0-9+/=]+)<\/script>/)?.[1];
assert.ok(source, 'Edition download source missing');
const template = Buffer.from(source, 'base64').toString('utf8');
assert.equal(template.split('__SELF_SOURCE__').length, 2);
assert.equal(template.replace('__SELF_SOURCE__', () => source), edition, 'Host download must exactly reproduce the edition');
const files = JSON.parse(edition.match(/<script type="application\/json" id="evidence">(.*?)<\/script>/s)[1]);
for (const [file, base64] of Object.entries(files)) {
  const reference = await readFile(new URL('../bundle/' + file, import.meta.url));
  assert.ok(reference.equals(Buffer.from(base64, 'base64')), 'Published bytes differ for ' + file);
}
console.log('Embedded evidence and exact offline handoff verified.');
