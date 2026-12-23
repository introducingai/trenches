import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,resolve,join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {gzipSync, gunzipSync} from 'node:zlib';
import {discover, baselineProfile, serializeProfile, readerSource, profileKey, profiles} from './profile-lab.mjs';
import {heldOutClip} from './holdout.mjs';

const here=dirname(fileURLToPath(import.meta.url));
const corpusPath=process.argv[2]?resolve(process.argv[2]):resolve(here,'../science/round-one.mjs');
const target=process.argv[3]?resolve(process.argv[3]):here;
const corpus=await import(pathToFileURL(corpusPath));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const train=corpus.roundOneSpec.clips.map(clip=>({
  id:clip.id, paletteRGB:Uint8Array.from(clip.colors.flatMap(color=>color.match(/../g).map(x=>parseInt(x,16)))),
  width:corpus.roundOneSpec.width,height:corpus.roundOneSpec.height,frames:corpus.roundOneSpec.frameCount,
  fps:corpus.roundOneSpec.fps,indices:corpus.fixtureFrames(clip.id)
}));
const inputHoldoutCommit=sha(await readFile(join(here,'holdout.mjs')));
const start=performance.now();
const results=discover(train);
// Selection ends here. No held-out pixels, lengths or results are inputs to the search.
const winner=results[0].profile;
const elapsedMs=Number((performance.now()-start).toFixed(3));
const heldout=[heldOutClip()];
const rendered=c=>corpus.rgbaFrames(c.indices,c.paletteRGB);
const clipReport=(c,expected)=>({id:c.id,width:c.width,height:c.height,frames:c.frames,fps:c.fps,rgbaSha256:expected});
const check=async (profile,clips,refs) => {
  const encoded=serializeProfile(profile,clips);
  // Only import our trusted template output; never execute reader text from a submitted bundle.
  const reader=await import('data:text/javascript;base64,'+Buffer.from(readerSource(profile)).toString('base64'));
  const decoded=reader.decode(encoded.bytes);
  if(decoded.length!==refs.length)throw Error('Clip count mismatch');
  for(const [j,clip] of decoded.entries()) {
    const c=clips[j];
    if(clip.id!==c.id||clip.width!==c.width||clip.height!==c.height||clip.frames!==c.frames||clip.fps!==c.fps||
      sha(clip.rgba)!==refs[j] || !Buffer.from(clip.rgba).equals(Buffer.from(rendered(c))))throw Error('Returned pixels/timing differ for '+c.id);
  }
  return {bytes:encoded.bytes.length,readerBytes:encoded.readerBytes,payloadAndFramingBytes:encoded.payloadAndFramingBytes,bundleSha256:sha(encoded.bytes)};
};
const known=corpus.roundOneSpec.clips.map(clip=>clip.rgbaSha256);
const unseen=heldout.map(clip=>sha(rendered(clip)));
for(const [i,p] of profiles().entries()) await check(p,train,known);
const trainBaseline=await check(baselineProfile,train,known),trainWinner=await check(winner,train,known);
const holdoutBaseline=await check(baselineProfile,heldout,unseen),holdoutWinner=await check(winner,heldout,unseen);
await mkdir(target,{recursive:true});
for(const [file,clips] of [['training.slab',train],['holdout.slab',heldout]]) {
  await writeFile(join(target,file),serializeProfile(winner,clips).bytes);
}
const gzipControl = clips => {
  const raw = serializeProfile(baselineProfile,clips).bytes;
  const output = gzipSync(raw,{level:9});
  if (!gunzipSync(output).equals(Buffer.from(raw))) throw Error('Gzip comparator failed');
  return output.length;
};
const report={
  schema:'strata.profile-discovery/1',trainingCount:train.length,trainingCorpusSha256:corpus.roundOneSpec.corpusSha256,
  candidates:results.length,selection:'Smallest complete training archive. Ties use reader size then ASCII profile key.',
  scope:'Offchain experimental format search. Reader code is portable UTF-8 JavaScript, executed locally. All archive bytes are counted, including the specialized reader, identifiers, palette, framing, timing and payload. EVM runtime bytes and gas require a separate port and measurement.',
  baseline:{profile:baselineProfile,description:'Exact bit-packed palette indices and a dedicated literal reader; the same container charges the reader once.'},
  best:{profile:winner,key:profileKey(winner),runnerUp:results[1],minimumWithin:'124 predeclared predictor, stride, residual and packet combinations on the training sample'},
  training:{baseline:trainBaseline,winner:trainWinner,bytesSaved:trainBaseline.bytes-trainWinner.bytes,clips:train.map((c,i)=>clipReport(c,known[i])),exactProfilesChecked:results.length},
  holdout:{baseline:holdoutBaseline,winner:holdoutWinner,bytesSaved:holdoutBaseline.bytes-holdoutWinner.bytes,clips:heldout.map((c,i)=>clipReport(c,unseen[i])),
    generatorSha256:inputHoldoutCommit,selectionAccess:'The runner selects and freezes the winning profile before constructing the held-out clip; no holdout score enters selection. This initially unseen clip is public for subsequent replays.'},
  conventionalControl:{format:'gzip level 9 of the entire literal archive',trainingBytes:gzipControl(train),holdoutBytes:gzipControl(heldout),
    requires:'External gzip inflater in addition to the included JavaScript reader. Its bytes and EVM gas are uncharged. These transport figures provide context; they are outside the self-contained profile ranking.'},
  measurement:{runtime:process.version,localTrainingSweepMs:elapsedMs,includes:'Candidate generation, encoding and serializing; independent verification timed separately.'},
  recommendedNext:'Preregister the search space and score on independently revealed external clips with at least one camera-like or grainy source. Compare a second decoder family, EVM deployment bytes/gas and per-frame read costs before proposing a standard revision.'
};
await writeFile(join(target,'lab.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({candidates:results.length,best:profileKey(winner),training:[trainBaseline.bytes,trainWinner.bytes],holdout:[holdoutBaseline.bytes,holdoutWinner.bytes],ms:elapsedMs}));
