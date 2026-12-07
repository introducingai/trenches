// Improve the released per-row rule with a bounded, deterministic local search.
import {createHash} from 'node:crypto';
import {mkdir,readFile,rename,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {deflateSync,inflateSync,constants} from 'node:zlib';
import {codecDir,loadCorpus,sha256} from './corpus.mjs';
import {encoder} from './encode.mjs';
import {decodeStill} from './reader.mjs';

const strategies={default:constants.Z_DEFAULT_STRATEGY,filtered:constants.Z_FILTERED,rle:constants.Z_RLE};
export function options(args) {
  const values={};
  for(let i=0;i<args.length;i+=2) {
    const key=args[i],value=args[i+1];
    if(!['--trials','--seed','--out'].includes(key)||Object.hasOwn(values,key)||!value||value.startsWith('--')) throw Error('Use --trials 64 --seed NAME --out DIRECTORY');
    values[key]=value;
  }
  const trials=values['--trials']??'64',seed=values['--seed']??'strata-photo-1';
  if(!/^[1-9]\d{0,3}$/.test(trials)||Number(trials)>4096||!/^[-a-zA-Z0-9_.]{1,64}$/.test(seed)) throw Error('Use 1–4096 trials and a short alphanumeric seed');
  return {trials:Number(trials),seed,out:resolve(values['--out']??'still-refinement')};
}
function generator(seed) {
  let n=createHash('sha256').update(seed).digest().readUInt32BE(0)||1;
  return bound=>{n^=n<<13;n^=n>>>17;n^=n<<5;return (n>>>0)%bound;};
}
export async function improve(clip,record,initial,seed,trials) {
  if(sha256(initial)!==record.bestPacketSha256) throw Error('The initial release packet changed');
  const profile=record.profile??{level:9,strategy:'default',color:0,layout:0,filter:0};
  const encode=encoder(clip.width,clip.height,clip.data);
  const {width,height}=clip,channels=profile.color===3?1:3;
  const alternatives=Array.from({length:5},(_,filter)=>inflateSync(encode({...profile,filter}).subarray(16)));
  const adaptive=encode({...profile,filter:5});
  let labels=profile.filter===5?Buffer.from(inflateSync(adaptive.subarray(16)).subarray(0,height)):Buffer.alloc(height,profile.filter);
  const header=Buffer.from(adaptive.subarray(0,16)),random=generator(seed+'/'+clip.id);
  const residual=Buffer.alloc(height+width*height*channels);
  function candidate(tags) {
    tags.copy(residual);
    const planes=profile.layout===1?channels:1;
    const rowLength=width*channels/planes,planeLength=rowLength*height;
    for(let plane=0;plane<planes;plane++) for(let y=0;y<height;y++) {
      const start=plane*planeLength+rowLength*y;
      alternatives[tags[y]].copy(residual,height+start,start,start+rowLength);
    }
    const body=deflateSync(residual,{level:profile.level,strategy:strategies[profile.strategy]});
    header.writeUInt32BE(body.length,12);
    return Buffer.concat([header,body]);
  }
  let best=initial, accepted=0;
  const repackTrials=Math.min(112,Math.floor(trials/2));
  for(let i=0;i<trials-repackTrials;i++) {
    const next=Buffer.from(labels);
    const n=1+random(Math.min(3,height));
    for(let j=0;j<n;j++) {
      const y=random(height); next[y]=(next[y]+1+random(4))%5;
    }
    const attempt=candidate(next);
    if(attempt.length<best.length) { labels=next;best=attempt;accepted++; }
  }
  // Vary DEFLATE block construction while preserving the exact residual stream.
  if(best[8]===1 && repackTrials>0) {
    const source=inflateSync(best.subarray(16));
    const frame=Buffer.from(best.subarray(0,16));
    const strategiesToTry=[constants.Z_RLE,constants.Z_HUFFMAN_ONLY,constants.Z_DEFAULT_STRATEGY,constants.Z_FILTERED];
    const windows=[9,11,13,15],memory=[3,4,5,6,7,8,9];
    for(let i=0;i<repackTrials;i++) {
      const job=(i*31)%112;
      const settings={level:9,strategy:strategiesToTry[job%4],memLevel:memory[Math.floor(job/4)%7],
        windowBits:windows[Math.floor(job/28)]};
      const body=deflateSync(source,settings);
      if(16+body.length<best.length) {
        frame.writeUInt32BE(body.length,12);
        best=Buffer.concat([frame,body]); accepted++;
      }
    }
  }
  const recovered=await decodeStill(best);
  if(recovered.width!==width||recovered.height!==height||sha256(recovered.rgb)!==clip.sha256) throw Error('Refinement failed pixel verification');
  return {best,accepted};
}
export async function refine(config) {
  const corpus=await loadCorpus(), report=JSON.parse(await readFile(join(codecDir,'results.json'),'utf8'));
  const receipts=[];
  await mkdir(config.out,{recursive:true});
  for(const photo of corpus) {
    const record=report.clips.find(c=>c.id===photo.id);
    const release=await readFile(join(codecDir,record.bestPacket));
    const {best,accepted}=await improve(photo,record,release,config.seed,config.trials);
    const target=join(config.out,photo.id+'.ssp'),tmp=target+'.'+process.pid+'.part';
    await writeFile(tmp,best); await rename(tmp,target);
    receipts.push({id:photo.id,seed:config.seed,trials:config.trials,accepted,releaseBytes:release.length,bytes:best.length,saved:release.length-best.length,packetSha256:sha256(best)});
  }
  return {verified:true,receipts};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {console.log(JSON.stringify(await refine(options(process.argv.slice(2))),null,2));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
