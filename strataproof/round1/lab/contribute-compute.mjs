import {createHash, randomUUID} from 'node:crypto';
import {readFile, writeFile, link, unlink, rename, mkdir} from 'node:fs/promises';
import {hostname} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {performance} from 'node:perf_hooks';
import {setImmediate as yieldToSignals} from 'node:timers/promises';
import {createPredictorContest, encodePredictorArchive} from './predictor-engine.mjs';
import {decodeArchive} from './predictor-reader.mjs';
import {heldOutClip} from './holdout.mjs';

const directory=dirname(fileURLToPath(import.meta.url));
const endpoint='https://strataproof.z3c4.chatgpt.site/api/proof/round-1/predictors';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const readJSON=async file=>JSON.parse(await readFile(file,'utf8'));
const trainingTie=(a,b)=>a.training.bytes-b.training.bytes||a.holdout.bytes-b.holdout.bytes||a.programSha256.localeCompare(b.programSha256,'en');
const help='node lab/contribute-compute.mjs [--seconds 30] [--trials 10000] [--seed studio-1] [--shard 0/4] [--state ./strata-work.json] [--publish NAME] [--corpus ./science/round-one.mjs]';
const flagNames=new Set(['seconds','trials','seed','shard','state','publish','corpus']);
export function parseOptions(args) {
  const values={};
  for(let i=0;i<args.length;i+=2){
    const name=args[i]?.slice(2),value=args[i+1];
    if(!args[i].startsWith('--')||!flagNames.has(name)||Object.hasOwn(values,name)||!value||value.startsWith('--')) throw Error(help);
    values[name]=value;
  }
  function limit(value,ceiling) {
    if(!/^[1-9][0-9]*$/.test(String(value))||Number(value)>ceiling)throw Error('Invalid search limit. '+help);
    return Number(value);
  }
  const seconds=limit(values.seconds??30,3600),trials=limit(values.trials??1000000,1000000);
  const seed=values.seed??'strata-1',shard=values.shard??'0/1';
  if(!/^[A-Za-z0-9_.-]{1,80}$/.test(seed)||!/^\d{1,5}\/[1-9]\d{0,4}$/.test(shard))throw Error('Use a short alphanumeric seed and zero-based shard INDEX/COUNT.');
  const [index,count]=shard.split('/').map(Number);
  if(index>=count || count>65536 || shard!==index+'/'+count)throw Error('Use a zero-based shard smaller than its count.');
  if(values.publish!==undefined&&!/^[a-zA-Z0-9][a-zA-Z0-9 _.-]{0,39}$/.test(values.publish))throw Error('Public name must be 1–40 characters.');
  return {seconds,trials,seed,index,count,shard,state:resolve(values.state??'strata-work.json'),
    corpus:resolve(values.corpus??join(directory,'../science/round-one.mjs')),publish:values.publish};
}
function randomFor(seed,index) {
  const digest=createHash('sha256').update('strata-predictor-search/1\n'+seed+'\n'+index).digest();
  let state=digest.readUInt32LE(0);
  return range=>{state=(state+0x6d2b79f5)>>>0;let x=state;x=Math.imul(x^(x>>>15),x|1);x^=x+Math.imul(x^(x>>>7),x|61);return ((x^(x>>>14))>>>0)%range;};
}
const leaves=['left','up','corner','frameLeft','frameUp','frameCorner','frame','zero','firstFrame'];
function generate(seed,index) {
  const random=randomFor(seed,index), pick=items=>items[random(items.length)];
  // Budgets count emitted tokens. Subexpression stacks have at most one slot per level plus operands.
  function expr(budget,depth=0) {
    if(budget<3 || depth===2 || random(6)===0)return [pick(leaves)];
    const options=budget>=5?['ifEq','median','binary','binary']:budget===4?['median','binary']:['binary'];
    const op=pick(options),arity=op==='ifEq'?4:op==='median'?3:2;
    const alloc=Array(arity).fill(1);
    for(let left=budget-1-arity;left>0;left--)alloc[random(arity)]++;
    const terms=alloc.flatMap(size=>expr(size,depth+1));
    return [...terms,op==='binary'?pick(['min','max','add','sub','xor','avg']):op];
  }
  function spatial() {
    const pairs=[['left','corner'],['up','corner'],['left','up'],['up','zero'],['left','zero']];
    if(random(3)===0)return expr(5);
    const pair=pick(pairs);
    return [...pair,pick(['left','up','corner','zero']),pick(['left','up','corner','zero']),'ifEq'];
  }
  const mode=random(6);
  if(mode===0)return expr(15);
  if(mode===1)return ['firstFrame','zero','frame',...expr(10),'ifEq'];
  if(mode===2)return ['firstFrame','zero','frame',...spatial(),'ifEq'];
  const pairs=[['left','frameLeft'],['up','frameUp'],['corner','frameCorner'],['frameLeft','frameUp'],['left','up']];
  const temporal=[...pick(pairs),'frame',...expr(mode===5?5:3),'ifEq'];
  if(mode===3)return temporal;
  const front=spatial();
  const use=3+temporal.length+front.length<=15?front:[pick(['up','left','corner'])];
  return ['firstFrame','zero',...temporal,...use,'ifEq'];
}
export function programAt(seed,index) {
  const code=generate(seed,index);
  let depth=0;
  for(const t of code){
    const arity=t==='ifEq'?4:t==='median'?3:leaves.includes(t)?0:2;
    depth+=1-arity;
    if(depth>8)return ['firstFrame','zero','frame',leaves[index%leaves.length],'ifEq'];
  }
  return code;
}
async function atomic(file,value) {
  const temp=file+'.'+process.pid+'.'+randomUUID()+'.tmp';
  try {await writeFile(temp,JSON.stringify(value,null,2)+'\n',{flag:'wx',mode:0o600});await rename(temp,file);}
  finally {await unlink(temp).catch(()=>{});}
}
async function acquire(file) {
  const lock=file+'.lock',owner={host:hostname(),pid:process.pid,id:randomUUID()};
  const temporary=lock+'.'+owner.id;
  await writeFile(temporary,JSON.stringify(owner),{flag:'wx',mode:0o600});
  try {
    try{await link(temporary,lock);}
    catch(error){
      if(error.code!=='EEXIST')throw error;
      const previous=await readJSON(lock);
      if(previous.host!==owner.host || !Number.isSafeInteger(previous.pid)||previous.pid<=0)throw Error('Another host owns this checkpoint. Use a separate state file for each shard.');
      try{process.kill(previous.pid,0);throw Error('Another process is using this checkpoint.');}
      catch(error){if(error.code!=='ESRCH')throw error;}
      // Serialize stale-lock recovery. Only the winner may remove the observed dead holder.
      const recovering=lock+'.'+previous.id+'.recovery';
      try{await link(temporary,recovering);}
      catch(error){if(error.code==='EEXIST')throw Error('Checkpoint recovery in progress. Try again.');throw error;}
      try{
        if((await readJSON(lock)).id!==previous.id)throw Error('Checkpoint owner changed. Try again.');
        await unlink(lock);await link(temporary,lock);
      }finally{await unlink(recovering).catch(()=>{});}
    }
  }finally{await unlink(temporary).catch(()=>{});}
  return async()=>{if((await readJSON(lock)).id===owner.id)await unlink(lock);};
}
async function publishCandidate(name,state) {
  const score=state.best;if(!score)return {sent:false,reason:'No qualifying candidate.'};
  const get=await fetch(endpoint,{redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!get.ok)throw Error('Public leaderboard unavailable ('+get.status+').');
  const board=await get.json();
  if(board.work?.referenceCorpus!==state.identity.corpus||board.work?.exampleReceipt?.readerSha256!==state.identity.reader)
    throw Error('Live rules differ from this kit. Refresh before publishing.');
  const entries=board.entries??[];
  const prior=entries.find(e=>e.id===score.programSha256);
  if(prior)return {sent:false,reason:'The candidate already has a public entry.',entry:prior.id};
  const covers=e=>e.training.bytes<=score.training.bytes&&e.holdout.bytes<=score.holdout.bytes;
  if(covers(board.work.exampleReceipt)||entries.some(e=>covers(e.score)))return {sent:false,reason:'An existing public entry matches or improves both byte counts.'};
  if(entries.length>=board.limit && trainingTie(score,entries[entries.length-1].score)>=0)
    return {sent:false,reason:'This entry would fall outside the published ranking.'};
  const response=await fetch(endpoint+'/submit',{method:'POST',redirect:'error',signal:AbortSignal.timeout(12000),
    headers:{'content-type':'application/json'},body:JSON.stringify({candidate:score.candidate,publish:true,contributor:name})});
  const reply=await response.json();
  if(!response.ok)throw Error('Public submission returned '+response.status+': '+(reply.error||'unavailable'));
  return {sent:true,accepted:reply.accepted,duplicate:reply.duplicate??false,reason:reply.reason??null,id:reply.entry?.id??score.programSha256};
}
export async function runSearch(options) {
  await mkdir(dirname(options.state),{recursive:true});
  const release=await acquire(options.state);
  let stop=false;
  const onStop=()=>{stop=true;};
  process.on('SIGINT',onStop);process.on('SIGTERM',onStop);
  try {
    const corpus=await import(pathToFileURL(options.corpus));const s=corpus.roundOneSpec;
    const readerSource=await readFile(join(directory,'predictor-reader.mjs'),'utf8');
    const reference=await readJSON(join(directory,'predictors.json'));
    if(reference.exampleReceipt.readerSha256!==sha(readerSource)||reference.referenceCorpus!==s.corpusSha256) throw Error('Incompatible corpus or reader.');
    const training=s.clips.map(c=>({id:c.id,width:s.width,height:s.height,frames:s.frameCount,fps:s.fps,indices:corpus.fixtureFrames(c.id),
      paletteRGB:Uint8Array.from(c.colors.flatMap(hex=>hex.match(/../g).map(x=>parseInt(x,16))))}));
    const holdout=[heldOutClip()];
    const judge=createPredictorContest({readerSource,training,holdout,decodeArchive});
    const baseline=reference.exampleReceipt.training.baselineBytes;
    const identity={format:'strata.predictor.search/1',seed:options.seed,shard:options.shard,corpus:s.corpusSha256,reader:sha(readerSource),
      rules:sha(await readFile(join(directory,'predictor-engine.mjs'))),generator:sha(programAt.toString()+generate.toString()+randomFor.toString()+leaves.join(' ')),fourth:reference.exampleReceipt.holdout.bundleSha256};
    let state;
    try{state=await readJSON(options.state);}
    catch(error){if(error.code!=='ENOENT')throw error;state={identity,sampled:0,checked:0,best:null,sampleIndex:null};}
    if(JSON.stringify(identity)!==JSON.stringify(state.identity)||!Number.isSafeInteger(state.sampled)||state.sampled<0||!Number.isSafeInteger(state.checked)||state.checked<0||state.checked>state.sampled)throw Error('Checkpoint belongs to different rules, seed or shard, or has invalid counts.');
    if(state.best) {
      if(!Number.isSafeInteger(state.sampleIndex)||state.sampleIndex<options.index||state.sampleIndex>=options.index+options.count*state.sampled||
        (state.sampleIndex-options.index)%options.count!==0||JSON.stringify(programAt(options.seed,state.sampleIndex))!==JSON.stringify(state.best.candidate.program)){
        throw Error('Checkpoint candidate does not match its generator index.');
      }
      const verified=await judge(state.best.candidate);
      if(!eligible(verified)||verified.training.bytes!==state.best.training.bytes||verified.holdout.bytes!==state.best.holdout.bytes)throw Error('Checkpoint result failed replay.');
      state.best=verified;
    }
    function eligible(score){
      const example=reference.exampleReceipt;
      return score.training.bytes<baseline && score.holdout.bytes<=example.holdout.baselineBytes &&
        (score.training.bytes!==example.training.bytes || score.holdout.bytes!==example.holdout.bytes);
    }
    const initial=state.sampled,checkpointMs=2000,start=performance.now(),deadline=start+options.seconds*1000;
    let nextWrite=start+checkpointMs;
    while(!stop && state.sampled-initial<options.trials && performance.now()<deadline){
      const index=options.index+options.count*state.sampled;
      if(!Number.isSafeInteger(index))throw Error('Shard index capacity reached.');
      const candidate={program:programAt(options.seed,index)};
      const size=encodePredictorArchive(candidate,training,readerSource).length;
      if(size<baseline && (!state.best||size<=state.best.training.bytes)){
        const score=await judge(candidate);state.checked++;
        if(eligible(score)&&(!state.best||trainingTie(score,state.best)<0)){state.best=score;state.sampleIndex=index;}
      }
      state.sampled++;
      if(performance.now()>=nextWrite){await atomic(options.state,state);nextWrite=performance.now()+checkpointMs;}
      if((state.sampled&15)===0)await yieldToSignals();
    }
    await atomic(options.state,state);
    const summary={seed:options.seed,shard:options.shard,elapsedSeconds:Number(((performance.now()-start)/1000).toFixed(2)),
      sampledThisRun:state.sampled-initial,totalSampled:state.sampled,independentlyChecked:state.checked,nextIndex:options.index+options.count*state.sampled,
      checkpoint:options.state,best:state.best,winningIndex:state.sampleIndex,
      scope:'Search uses both published corpora. Fresh private evaluation is required to establish generality.'};
    if(options.publish&&!stop)summary.publication=await publishCandidate(options.publish,state);
    return summary;
  } finally {process.off('SIGINT',onStop);process.off('SIGTERM',onStop);await release();}
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  if(process.argv[2]==='--help')console.log(help);
  else runSearch(parseOptions(process.argv.slice(2))).then(x=>console.log(JSON.stringify(x,null,2))).catch(error=>{console.error(error.message);process.exitCode=1;});
}
