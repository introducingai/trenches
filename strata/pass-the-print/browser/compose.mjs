import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { renderRecipe } from '../../../field/web/original-press-v2.mjs';
import { ORIGINAL } from '../reader.mjs';

const local = name => fileURLToPath(new URL(name, import.meta.url));
const output = resolve(process.argv[2] || 'Pass-the-Print-Handoff.html');
const {checkpoint} = JSON.parse(await readFile(local('../../../field/web/sponsored-checkpoint-v4.json'), 'utf8'));
const original = await readFile(local('../bundle/original.svg'));
assert.ok(Buffer.from(renderRecipe(checkpoint.recipe)).equals(original), 'Archived recipe and starting artwork disagree');
assert.equal(checkpoint.svgSha256, '0x' + ORIGINAL);
assert.equal(createHash('sha256').update(original).digest('hex'), ORIGINAL);

const scratch = await mkdtemp(join(tmpdir(), 'strata-print-build-'));
try {
  const renderer = join(scratch, 'archive.js');
  await build({
    entryPoints: [local('../gallery/archive-entry.mjs')], outfile: renderer, bundle: true,
    platform: 'browser', format: 'iife', target: 'es2022', minify: true, charset: 'ascii',
    define: {
      ARCHIVE_RECIPE: JSON.stringify(checkpoint.recipe),
      ARCHIVE_SHA256: JSON.stringify(checkpoint.svgSha256),
      ARCHIVE_BYTES: String(original.length)
    }
  });
  execFileSync(process.execPath, [local('build.mjs')], {stdio:'inherit'});
  execFileSync(process.execPath, [local('../gallery/build.mjs'), renderer, local('../bundle'),
    local('dist/reader.js'), output], {stdio:'inherit'});
} finally {
  await rm(scratch, {recursive:true, force:true});
}
