import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {extname, join, resolve} from 'node:path';

const [priorPath, bundleDir, browserPath, outputPath] = process.argv.slice(2);
if (![priorPath, bundleDir, browserPath, outputPath].every(Boolean)) {
  throw new Error('Usage: node build.mjs PREVIOUS_EDITION.html|ARCHIVE_RENDERER.js BUNDLE_DIR BROWSER_READER.js OUTPUT.html');
}
assert.notEqual(resolve(priorPath), resolve(outputPath), 'Use a new output filename for the handoff edition.');
const local = filename => readFile(new URL(filename, import.meta.url), 'utf8');
const fileNames = ['checkpoint.json', 'handoff.json', 'revision.json', 'original.svg', 'revision.svg',
  'handoff.old.sig', 'handoff.new.sig', 'candidate-a.sig', 'candidate-b.sig'];
const [prior, browser, template, ui, buffers] = await Promise.all([
  readFile(priorPath, 'utf8'), readFile(browserPath, 'utf8'), local('edition.html'), local('interface.js'),
  Promise.all(fileNames.map(name => readFile(join(bundleDir, name))))
]);
const files = Object.fromEntries(fileNames.map((name, i) => [name, buffers[i].toString('base64')]));
const original = buffers[fileNames.indexOf('original.svg')];
assert.equal(createHash('sha256').update(original).digest('hex'), 'f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab');
let renderSource = prior;
if (extname(priorPath).toLowerCase() === '.html') {
  assert.ok(prior.includes(original.toString('utf8')), 'Archived edition original differs from the rehearsal bundle.');
  const snippets = [...prior.matchAll(/<script>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1]).filter(code => code.includes('window.replaySpecimen ='));
  assert.equal(snippets.length, 1, 'Expected the one self-contained archived renderer.');
  renderSource = snippets[0];
}
assert.ok(renderSource.includes('replaySpecimen'), 'Archived renderer must export window.replaySpecimen.');
assert.ok(browser.includes('strataVerify'));
for (const executable of [browser, renderSource, ui]) assert.doesNotMatch(executable, /<\/script[\s>]/i);

let document = template;
const replacements = [
  ['/*__REPLAY_JS__*/', renderSource],
  ['/*__BROWSER_JS__*/', browser],
  ['/*__INTERFACE_JS__*/', ui],
  ['__FILES_JSON__', JSON.stringify(files)],
  ['__ORIGINAL_B64__', files['original.svg']],
  ['__REVISION_B64__', files['revision.svg']]
];
for (const [key, value] of replacements) {
  assert.equal(document.split(key).length, 2, 'Missing or duplicated marker ' + key);
  document = document.replace(key, () => value);
}
// Thread one frozen copy of the unfilled release into itself. Any host can
// reissue the original HTML byte for byte after the visitor changes the page.
const sourceSlot = '__SELF_SOURCE__';
assert.equal(document.split(sourceSlot).length, 2, 'Expected one frozen edition slot.');
const source = Buffer.from(document).toString('base64');
document = document.replace(sourceSlot, () => source);
await writeFile(outputPath, document);
console.log('Composed ' + outputPath + ' (' + Buffer.byteLength(document) + ' bytes).');
