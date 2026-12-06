// Freeze the v1 projection, paper interpreter, critics and everything they use.
// After publishing v1, introduce new runtime IDs for behavioral changes.
import {createHash} from 'node:crypto';
import {existsSync,readFileSync,realpathSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';

const web=new URL('../archive/theme-v1/',import.meta.url);
const manifest='theme-runtime-v1.json';
function snapshot(){
  const pending=['theme-replay-v1.mjs'],sources=new Map();
  while(pending.length){
    const file=pending.pop();
    if(sources.has(file))continue;
    const bytes=readFileSync(new URL(file,web));
    sources.set(file,createHash('sha256').update(bytes).digest('hex'));
    const js=bytes.toString('utf8');
    if(/\bimport\s*\(/.test(js))throw Error('V1 expects a static dependency closure.');
    for(const match of js.matchAll(/(?:\bfrom\s*|\bimport\s*)['"](\.\/[^'"]+)['"]/g)){
      const dependency=match[1].slice(2);
      if(!/^[a-z0-9-]+\.(mjs|json)$/.test(dependency))throw Error('Unknown runtime module '+dependency);
      if(dependency!==manifest)pending.push(dependency);
    }
  }
  return {schema:'trenches/theme-runtime/1',engine:'trenches/theme-engine/1',recipe:'trenches/vector-press/2',
    sourceSha256:Object.fromEntries([...sources].sort(([a],[b])=>a<b?-1:a>b?1:0))};
}
export function verifyThemeRuntime(){
  const current=snapshot();
  const pinned=JSON.parse(readFileSync(new URL(manifest,web),'utf8'));
  if(JSON.stringify(current)!==JSON.stringify(pinned))throw Error('The v1 theme sources differ from the archived runtime. Replay with the matching release.');
  return current;
}
if(process.argv[1]&&existsSync(process.argv[1])&&realpathSync(process.argv[1])===fileURLToPath(import.meta.url)){
  if(process.argv[2]==='--write')writeFileSync(new URL(manifest,web),JSON.stringify(snapshot(),null,2)+'\n');
  else if(process.argv[2]&&process.argv[2]!=='--check')throw Error('Use --check or --write');
  const pins=verifyThemeRuntime();
  console.log(pins.engine+' verified '+Object.keys(pins.sourceSha256).length+' source files including the v2 SVG renderer.');
}
