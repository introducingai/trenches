// Search only local pixels and publish no data. Shards partition all fixed profiles.
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadCorpus,sha256} from './corpus.mjs';
import {decodeStill} from './reader.mjs';
import {profiles,rawPacket,grayOnly,encoder} from './encode.mjs';

export function parseOptions(args) {
  const flags = {};
  for (let i=0;i<args.length;i+=2) {
    const key=args[i], value=args[i+1];
    if (!['--out','--shard','--trials','--start'].includes(key) || !value || value.startsWith('--') || Object.hasOwn(flags,key)) throw Error('Use --out DIRECTORY [--shard i/n] [--trials N] [--start N]');
    flags[key]=value;
  }
  const shard=flags['--shard']??'0/1';
  if (!/^(0|[1-9]\d{0,3})\/[1-9]\d{0,3}$/.test(shard)) throw Error('Invalid shard i/n');
  const [i,n]=shard.split('/').map(Number);
  if (n>profiles.length || i>=n) throw Error('Invalid shard bounds');
  const input=flags['--trials']??String(profiles.length), start=flags['--start']??'0';
  if (!/^[1-9]\d{0,3}$/.test(input) || Number(input)>profiles.length || !/^(0|[1-9]\d{0,3})$/.test(start) || Number(start)>=profiles.length) throw Error('Invalid search limit');
  return {out:resolve(flags['--out']??'still-entry'),i,n,trials:Number(input),start:Number(start)};
}
export function selectedProfiles(options) {
  // A permutation lets short budgets sample different families; 97 is coprime to 432.
  // Keyed by fixed job index, different shards divide the same permutation.
  const selected=[];
  for (let ordinal=options.start; selected.length<options.trials; ordinal++) {
    const j=options.i+options.n*ordinal;
    if (j>=profiles.length) break;
    const index=(97*j + 4)%profiles.length;
    selected.push({j,index,profile:profiles[index]});
  }
  return selected;
}
export async function solveClip(clip,selected) {
  const encode=encoder(clip.width,clip.height,clip.data),gray=grayOnly(clip.data);
  const baseline=rawPacket(clip.width,clip.height,clip.data);
  let best=baseline,winner=null,tried=0;
  for(const choice of selected) {
    const p=choice.profile;
    if (p.color===3 && (!gray || p.layout===1)) continue;
    const packet=encode(p);
    tried++;
    if (packet.length < best.length || (packet.length===best.length && winner && choice.index<winner.index)) {
      best=packet; winner=choice;
    }
  }
  const result=await decodeStill(best);
  if(result.width!==clip.width || result.height!==clip.height || sha256(result.rgb)!==clip.sha256) throw Error('Encoder failed independent pixel verification');
  return {baseline,best,winner,tried};
}
export async function search(options) {
  const photos=await loadCorpus(), selected=selectedProfiles(options), results=[];
  await mkdir(options.out,{recursive:true});
  for (const clip of photos) {
    const {best,winner,tried}=await solveClip(clip,selected);
    await writeFile(join(options.out,clip.id+'.ssp'),best);
    results.push({id:clip.id,bytes:best.length,pixelSha256:clip.sha256,tried,profile:winner?.profile??null});
  }
  return {searched:selected.length,shard:options.i+'/'+options.n,results};
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try { console.log(JSON.stringify(await search(parseOptions(process.argv.slice(2))),null,2)); }
  catch(error) { console.error(error.message); process.exitCode=1; }
}
