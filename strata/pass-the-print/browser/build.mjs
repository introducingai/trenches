import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('.', import.meta.url));
const result = await build({absWorkingDir:root, entryPoints:['browser-reader.mjs'],
  bundle:true, format:'iife', platform:'browser', target:'es2022', minify:true,
  legalComments:'none', charset:'ascii', write:false, metafile:true});
const packages = [...new Set(Object.keys(result.metafile.inputs)
  .map(path=>path.match(/^node_modules\/(@[^/]+\/[^/]+)\//)?.[1]).filter(Boolean))].sort();
const notices = await Promise.all(packages.map(async name=>{
  const dir = new URL('./node_modules/'+name+'/',import.meta.url);
  const {version} = JSON.parse(await readFile(new URL('package.json',dir),'utf8'));
  const license = await readFile(new URL('LICENSE',dir),'utf8');
  return name+' '+version+'\n'+license.trim();
}));
const licenseBanner='/*! Bundled third-party notices\n'+notices.join('\n\n')+'\n*/';
const output = result.outputFiles[0].text + '\n' + licenseBanner + '\n';
if (/<\/script[\s>]/i.test(output)) throw Error('Unsafe inline script terminator');
const dist = new URL('./dist/', import.meta.url);
await mkdir(dist,{recursive:true});
await writeFile(new URL('reader.js',dist),output);
await writeFile(new URL('THIRD-PARTY.txt',dist),notices.join('\n\n')+'\n');
console.log(output.length+' bytes; '+packages.join(', '));
