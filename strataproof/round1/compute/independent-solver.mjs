// Solve this public S1 commission with a windowed substring dictionary and a forward shortest path.
// Only public reference pixels, clip metadata and the official final verifier are used from the supplied module.
import {writeFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

function check(condition,message) {
  if (!condition) throw Error(message);
}

function matches(bytes, frameSize, searchWindow) {
  const symbols = String.fromCharCode(...bytes);
  const lengths = new Uint8Array(bytes.length);
  const distances = new Uint16Array(bytes.length);
  // A length-at-a-time pass keeps only one dictionary in memory. The nearest
  // identical source is sufficient because every representable distance costs two bytes.
  for (let size=3; size<=64; size++) {
    const nearest = new Map();
    for (let p=0; p+size<=bytes.length; p++) {
      const fragment = symbols.slice(p,p+size);
      const q = nearest.get(fragment);
      if (q !== undefined && p-q <= searchWindow && (p%frameSize)+size <= frameSize) {
        lengths[p] = size;
        distances[p] = p-q;
      }
      nearest.set(fragment,p);
    }
  }
  return {lengths, distances};
}

function compress(pixels,spec,colors,window,dispatchPenalty) {
  const n=pixels.length, frame=spec.width*spec.height;
  check(n===frame*spec.frameCount && n<=32768, 'Unexpected corpus size');
  const {lengths,distances}=matches(pixels,frame,window);
  const cost = new Uint32Array(n+1).fill(0xffffffff);
  const token = new Uint8Array(n+1);
  const previous = new Int32Array(n+1);
  const wire = new Uint32Array(n+1);
  const count = new Uint32Array(n+1);
  cost[0]=0;
  for (let p=0; p<n; p++) {
    const cap=Math.min(64, frame-p%frame);
    let constant=0, temporal=0;
    while (constant<cap && pixels[p+constant]===pixels[p]) constant++;
    while (p>=frame && temporal<cap && pixels[p+temporal]===pixels[p-frame+temporal]) temporal++;
    for (let k=1; k<=cap; k++) {
      let op=0, price=1+k;
      if (k<=lengths[p] && price>3) {op=3;price=3;}
      if (k<=constant && price>2) {op=1;price=2;}
      if (k<=temporal) {op=2;price=1;}
      const next=p+k;
      // Use integer hundredths of one wire byte to keep comparisons exact.
      const objective=cost[p]+100*price+dispatchPenalty;
      if (objective < cost[next] || (dispatchPenalty > 0 && objective === cost[next] && count[p]+1 < count[next])) {
        cost[next]=objective;
        wire[next]=wire[p]+price;
        count[next]=count[p]+1;
        previous[next]=p;
        token[next]=(op<<6)+(k-1);
      }
    }
  }
  const palette = Uint8Array.from(colors.flatMap(c=>c.match(/../g).map(h=>parseInt(h,16))));
  const asset = new Uint8Array(8+palette.length+wire[n]);
  asset.set([83,80,1,spec.width,spec.height,spec.frameCount,spec.fps,colors.length]);
  asset.set(palette,8);
  let write = asset.length, backwards = n;
  while (backwards>0) {
    const start = previous[backwards], instruction=token[backwards], op=instruction>>6;
    if (op===0) {write-=backwards-start;asset.set(pixels.subarray(start,backwards),write);}
    if (op===1) asset[--write]=pixels[start];
    if (op===3) {
      const d=distances[start];
      asset[--write]=d&255;asset[--write]=d>>8;
    }
    asset[--write]=instruction;
    backwards=start;
  }
  check(write===8+palette.length,'Wrong encoding length');
  return {asset,commands:count[n]};
}

const flags={};
for(let i=2;i<process.argv.length;i+=2){
  const name=process.argv[i],value=process.argv[i+1];
  check(['--module','--window','--output','--weight'].includes(name) && value && !Object.hasOwn(flags,name),'Use --module FILE --window PIXELS --weight BYTES --output ENTRY.json');
  flags[name]=value;
}
const maxWindow=Number(flags['--window']??32768);
check(Number.isInteger(maxWindow)&&maxWindow>=1&&maxWindow<=32768,'Window must be 1 through 32768 pixels');
const weight = Number(flags['--weight']??0);
check(Number.isFinite(weight) && weight>=0 && weight<=64 && Math.abs(Math.round(weight*100)-weight*100)<0.000001, 'Weight must use at most 2 decimal places, from 0 through 64');
const moduleURL=flags['--module'] ? pathToFileURL(path.resolve(flags['--module'])) : new URL('../science/round-one.mjs',import.meta.url);
const {fixtureFrames,roundOneSpec,verifyEntry}=await import(moduleURL);
const start=performance.now();
let dispatches=0;
const entry={clips:roundOneSpec.clips.map(clip=>{
  const {asset,commands}=compress(fixtureFrames(clip.id),roundOneSpec,clip.colors,maxWindow,Math.round(weight*100));
  dispatches+=commands;
  return {id:clip.id,hex:Buffer.from(asset).toString('hex')};
})};
const verdict=await verifyEntry(entry);
if(flags['--output']) await writeFile(flags['--output'],JSON.stringify(entry)+'\n');
console.log(JSON.stringify({window:maxWindow,weight,dispatches,ms:Math.round(performance.now()-start),...verdict}));
