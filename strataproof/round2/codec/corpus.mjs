import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';

export const codecDir = dirname(fileURLToPath(import.meta.url));
export const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
export async function loadCorpus() {
  const root = join(codecDir,'../photos');
  const manifest = JSON.parse(await readFile(join(root,'manifest.json'),'utf8'));
  if (!Array.isArray(manifest.clips) || !manifest.clips.length) throw Error('No photo fixtures');
  const ids = new Set();
  return Promise.all(manifest.clips.map(async c => {
    if (!/^[a-z0-9-]+$/.test(c.id) || ids.has(c.id)) throw Error('Invalid fixture ID');
    ids.add(c.id);
    const {width,height} = c;
    if (![width,height].every(v=>Number.isInteger(v)&&v>0&&v<=4096) || width*height>1048576) throw Error('Invalid fixture dimensions');
    if (!c.rgb || c.rgb.includes('..') || c.rgb.startsWith('/')) throw Error('Invalid fixture path');
    const rgb = await readFile(join(root,c.rgb));
    if (rgb.length!==width*height*3 || sha256(rgb)!==c.sha256) throw Error('Photo pixel digest mismatch: '+c.id);
    return {...c,data:rgb};
  }));
}
