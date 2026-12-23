import { fileTypes, notes, pages } from '../server/assets.mjs';
import { readingPage } from '../server/reader.mjs';
import { readFile, mkdir, copyFile, readdir } from 'node:fs/promises';

import { build } from 'esbuild';

const assets = {};
for (const name of await readdir('web')) {
  const ext=name.split('.').at(-1);
  const type = fileTypes[ext];
  if (!type) throw new Error('Add an explicit content type for '+name);
  const bytes = await readFile('web/'+name);
  assets['/'+name] = type.startsWith('image/')
    ? [type,bytes.toString('base64'),'base64']
    : [type,bytes.toString('utf8')];
}
if (process.env.PRESS05_HTML) {
  const {field} = await import('../../preview/press05/install.mjs');
  await field(assets, process.env.PRESS05_HTML);
}
for (const [route, file] of Object.entries(pages)) {
  if (!assets[file]) throw new Error('Missing site page '+file);
  assets[route]=assets[file];
}
for (const [path,file] of Object.entries(notes)) {
  assets[path]=['text/html',readingPage(await readFile(file,'utf8'))];
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
// Follow the same ESM graph as Node, including immutable JSON packs. Adding
// a pack must not require another hand-written copy of its imports on Workers.
await build({
  stdin: {
    contents: "import {createWorker} from './server/worker.mjs'; export default createWorker(fieldAssets);",
    resolveDir: process.cwd(),
    sourcefile: 'field-worker.mjs'
  },
  banner: {js: 'const fieldAssets = '+JSON.stringify(assets)+';'},
  bundle: true,
  format: 'esm',
  platform: 'browser',
  target: 'es2022',
  outfile: 'dist/server/index.js'
});
