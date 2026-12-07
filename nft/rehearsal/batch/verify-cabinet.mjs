import assert from 'node:assert/strict';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildAtlas, defaultFieldWebDir} from './compile-atlas.mjs';

// Check bounded, separate pools. This measures cabinet coverage, not chain gas.
export async function verifyCabinet(fieldWebDir = defaultFieldWebDir) {
  const moduleURL = name => pathToFileURL(resolve(fieldWebDir, name));
  const [{trenchPlate, record, supply}, {anatomyPlate}] = await Promise.all([
    import(moduleURL('pair-profile.mjs')), import(moduleURL('resident-anatomy.mjs'))
  ]);
  const imageHashes = [new Set(), new Set()];
  const maxImageBytes = [0, 0];
  const maxRecipeRefs = [0, 0];
  const poolSize = 32;
  for (let start = 1; start <= supply; start += poolSize) {
    const ids = Array.from({length: Math.min(poolSize, supply - start + 1)}, (_, index) => start + index);
    const {fragments, records} = await buildAtlas(fieldWebDir, {trenchIds: ids, residentIds: ids});
    const expand = indexes => Buffer.concat(indexes.map(id => fragments[id]));
    for (const [cabinet, rows] of records.entries()) {
      for (const [seat, recipe] of rows.entries()) {
        const id = ids[seat];
        assert.equal(recipe.design, id);
        const original = cabinet === 0 ? trenchPlate(id, 3) : anatomyPlate(id, 'gen0-v2');
        const svg = expand(recipe.svg);
        assert.deepEqual(svg, Buffer.from(original.svg), 'Image mismatch for ' + original.name);
        const json = Buffer.concat([expand(recipe.prefix), Buffer.from(svg.toString('base64')), expand(recipe.suffix)]);
        assert.deepEqual(json, Buffer.from(JSON.stringify(record(original))), 'Record mismatch for ' + original.name);
        imageHashes[cabinet].add(recipe.imageHash);
        maxImageBytes[cabinet] = Math.max(maxImageBytes[cabinet], svg.length);
        maxRecipeRefs[cabinet] = Math.max(maxRecipeRefs[cabinet], recipe.prefix.length + recipe.svg.length + recipe.suffix.length);
      }
    }
  }
  return {poolSize, pools: Math.ceil(supply / poolSize), cabinets: ['trench', 'resident'].map((kind, cabinet) => ({
    kind, recordsMatched: supply, distinctSVGHashes: imageHashes[cabinet].size,
    maxSVGBytes: maxImageBytes[cabinet], maxRecipeReferences: maxRecipeRefs[cabinet]
  }))};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  console.log(JSON.stringify(await verifyCabinet(process.argv[2]), null, 2));
}
