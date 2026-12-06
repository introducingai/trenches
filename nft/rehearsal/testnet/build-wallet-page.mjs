import {mkdir, copyFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildWalletManifest} from './build-wallet-manifest.mjs';

// Use the same pinned bundler as the Field app that serves these files.
const field = createRequire(new URL('../../../field/package.json', import.meta.url));
const {build} = field('esbuild');
const destination = process.argv[2];
if (!destination || process.argv.length !== 3) throw Error('Pass an output directory for the wallet page.');
const output = resolve(destination);
const ui = fileURLToPath(new URL('./ui/', import.meta.url));
await mkdir(output, {recursive: true});
const manifest = await buildWalletManifest();
await writeFile(join(output, 'manifest.json'), JSON.stringify(manifest) + '\n');
for (const name of ['index.html', 'style.css']) await copyFile(join(ui, name), join(output, name));
await build({
  entryPoints: [join(ui, 'app.mjs')],
  outfile: join(output, 'app.mjs'),
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  minify: true,
  legalComments: 'inline',
});
