import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {heldOutClip} from './holdout.mjs';
import {decodeArchive} from './predictor-reader.mjs';
import {predictorSchema,createPredictorContest,encodePredictorArchive} from './predictor-engine.mjs';

const dir=dirname(fileURLToPath(import.meta.url));
const [command,input,corpusArg]=process.argv.slice(2);
if(!['check','sample','search'].includes(command))throw Error('Usage: node predictor-cli.mjs check PROPOSAL.json [CORPUS.mjs] | sample RESULTS_DIRECTORY [CORPUS.mjs] | search OUTPUT.json [CORPUS.mjs]');
const path=corpusArg?resolve(corpusArg):resolve(dir,'../science/round-one.mjs');
const corpus=await import(pathToFileURL(path));const s=corpus.roundOneSpec;
const readerSource=await readFile(join(dir,'predictor-reader.mjs'),'utf8');
const training=s.clips.map(c=>({id:c.id,width:s.width,height:s.height,frames:s.frameCount,fps:s.fps,indices:corpus.fixtureFrames(c.id),
  paletteRGB:Uint8Array.from(c.colors.flatMap(v=>v.match(/../g).map(x=>parseInt(x,16))))}));
const holdout=[heldOutClip()];
const judge=createPredictorContest({readerSource,training,holdout,decodeArchive});
const example={program:['firstFrame','zero','frame','left','ifEq']};
if(command==='check'){
  const proposal=JSON.parse(await readFile(input,'utf8'));
  console.log(JSON.stringify(await judge(proposal),null,2));
} else if(command==='sample'){
  const output=resolve(input);await mkdir(output,{recursive:true});
  const result=await judge(example);
  await writeFile(join(output,'predictor-example.json'),JSON.stringify(example,null,2)+'\n');
  await writeFile(join(output,'predictors.json'),JSON.stringify({...predictorSchema,example,
    referenceCorpus:s.corpusSha256,exampleReceipt:result},null,2)+'\n');
  console.log(JSON.stringify(result,null,2));
} else {
  // This local optimizer ranks programs using only the public training set. The fourth
  // clip is evaluated once after selection. Add new candidate generators to this loop.
  let best=null,tried=0;const seen=new Set();const start=performance.now();
  function tryProgram(program){
    const id=JSON.stringify(program);
    if(seen.has(id))return;seen.add(id);
    const size=encodePredictorArchive({program},training,readerSource).length;
    tried++;
    if(!best||size<best.size||(size===best.size&&id<best.id))best={program,id,size};
  }
  const t=['zero','left','up','frame','corner','frameLeft','frameUp','frameCorner'];
  for(const a of t)tryProgram([a]);
  for(const a of t)for(const b of t)for(const op of ['min','max','xor'])tryProgram([a,b,op]);
  for(const [a,b] of [['left','frameLeft'],['up','frameUp'],['corner','frameCorner'],['left','up'],['frame','up'],['frame','left'],['firstFrame','zero']]){
    for(const c of t)for(const d of t)tryProgram([a,b,c,d,'ifEq']);
  }
  const candidate={program:best.program};
  const full=await judge(candidate);
  await writeFile(resolve(input),JSON.stringify(candidate,null,2)+'\n');
  console.log(JSON.stringify({tried,elapsedMs:Math.round(performance.now()-start),result:full},null,2));
}
