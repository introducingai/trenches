import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildAtlas, defaultFieldWebDir, maxFragmentBytes} from './compile-atlas.mjs';

const field = process.env.TRENCHES_CABINET_WEB || defaultFieldWebDir;
const trenchIds = [3132, 17, 541], residentIds = [744, 17, 541];
const hash = bytes => '0x' + createHash('sha256').update(bytes).digest('hex');

test('shared fragments reproduce the pinned canary and four more cabinet records byte for byte', async () => {
  const [{record, trenchPlate}, {anatomyPlate}, {fragments, records}] = await Promise.all([
    import(pathToFileURL(resolve(field, 'pair-profile.mjs'))),
    import(pathToFileURL(resolve(field, 'resident-anatomy.mjs'))),
    buildAtlas(field, {trenchIds, residentIds})
  ]);
  const originals = [trenchIds.map(id => trenchPlate(id, 3)), residentIds.map(id => anatomyPlate(id, 'gen0-v2'))];
  const join = refs => Buffer.concat(refs.map(index => fragments[index]));
  for (const [kind, rows] of records.entries()) {
    for (const [index, recipe] of rows.entries()) {
      const original = originals[kind][index];
      const svg = join(recipe.svg);
      assert.equal(recipe.design, original.properties.edition);
      assert.deepEqual(svg, Buffer.from(original.svg));
      assert.equal(recipe.imageHash, hash(svg));
      const json = Buffer.concat([join(recipe.prefix), Buffer.from(svg.toString('base64')), join(recipe.suffix)]);
      assert.equal(recipe.metadataHash, hash(json));
      assert.equal(json.toString(), JSON.stringify(record(original)));
      if (index === 0) {
        const file = new URL('../testnet/' + ['trench','resident'][kind] + '.json', import.meta.url);
        assert.deepEqual(json, await readFile(file), 'Match the publicly minted Gen 0 specimen');
      }
    }
  }
  assert.equal(new Set(fragments.map(hash)).size, fragments.length);
  assert.ok(fragments.every(part => part.length > 0 && part.length <= maxFragmentBytes));
  const [first, second, third] = records[1];
  const sharedWith = recipe => first.svg.filter(id => fragments[id].length > 2000 && recipe.svg.includes(id));
  assert.ok(sharedWith(second).length > 0 && sharedWith(third).length > 0, 'Portraits reuse real artwork fragments');
});

test('atlas rejects out-of-range, empty or duplicated design selections', async () => {
  for (const ids of [[], [1, 1], [0], [4001], [1.5], ['1']]) {
    await assert.rejects(buildAtlas(field, {trenchIds: ids, residentIds: [1]}), /distinct edition IDs/);
    await assert.rejects(buildAtlas(field, {trenchIds: [1], residentIds: ids}), /distinct edition IDs/);
  }
});
