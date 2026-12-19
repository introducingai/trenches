import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {roundOneSpec,verifyEntry,makeEntry} from './science/round-one.mjs';
import {measureMediaDispatches} from './server/exchange.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.dirname(here);
const out=path.resolve(process.argv[2]||path.join(root,'dist'));
const read=p=>readFile(path.join(here,p),'utf8');
const json=async p=>JSON.parse(await read(p));
const sha=b=>createHash('sha256').update(b).digest('hex');
execFileSync(process.execPath,['attestation/verify.mjs'],{cwd:here,stdio:'inherit'});
execFileSync(process.execPath,['round0/build.mjs',out],{cwd:root,stdio:'inherit'});
const workerPath=path.join(out,'server/index.js');
const old=await readFile(workerPath,'utf8');
const from='export default roundRoutes.withRoundZero(';
if(old.split(from).length!==2) throw Error('Unable to bind previous release');
const legacy=old.replace(from,'const roundZeroApp=roundRoutes.withRoundZero(');
async function scoped(file,name,exports) {
 const code=await read(file);
 if(/^\s*import\s/m.test(code)) throw Error('Browser module has a build-time dependency: '+file);
 return 'const '+name+'=(()=>{\n'+code.replace(/^export /gm,'')+'\nreturn {'+exports.join(',')+'};\n})();\n';
}
const codes=await Promise.all([
 scoped('science/round-one.mjs','motionCodec',['verifyEntry','fixtureFrames']),
 scoped('server/exchange.mjs','motionBoard',['createMediaExchange']),
 scoped('lab/predictor-reader.mjs','predictorReader',['decodeArchive']),
 scoped('lab/predictor-engine.mjs','predictorEngine',['createPredictorContest']),
 scoped('lab/holdout.mjs','predictorFixtures',['heldOutClip']),
 scoped('server/predictor-api.mjs','predictorAPI',['createPredictorDesk']),
 scoped('router.mjs','motionRoutes',['withMotionResearch'])
]);
const files=Object.create(null);
const types={'.mjs':'text/javascript; charset=utf-8','.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.md':'text/plain; charset=utf-8'};
function addJSON(url,value){files[url]={type:types['.json'],data:JSON.stringify(value)+'\n'};}
async function asset(url,file){files[url]={type:types[path.extname(file)],data:await read(file)};}
for (const ext of ['html','css','mjs']) await asset('/proof/round-one.'+ext,'web/round-one.'+ext);
await asset('/proof/round-1/cryptography.md','cryptography.md');
await asset('/proof/round-1/attestation.json','attestation/release-attestation.json');
await asset('/proof/media-codec.mjs','science/round-one.mjs');
for(const [url,file] of Object.entries({'evm':'evm/evidence.json','lab':'lab/lab.json','conventional':'bench/conventional.json',
  'work-fixtures':'bench/work-fixtures.json','token-reader':'adapter/evidence.json','optimum':'compute/in-house-entry.json',
  'deployments':'evm/challenger-deployments.json','fused':'evm/fused/fused-evidence.json',
  'fused-deployments':'evm/fused/fused-deployments.json','predictor-example':'lab/predictor-example.json'})) await asset('/proof/round-1/'+url+'.json',file);
const known=Object.create(null),anchorCosts=Object.create(null);
for(const [key,strategy] of [['baseline','literal'],['starter','starter'],['reference','search']]){
 const candidate=makeEntry(strategy);
 known[key]=await verifyEntry(candidate);anchorCosts[key]=measureMediaDispatches(candidate);
 addJSON('/proof/round-1/'+strategy+'.json',candidate);
}
const optimum=await json('compute/in-house-entry.json');
const receipt=await verifyEntry(optimum);
if(receipt.totalBytes!==2356) throw Error('Unexpected proven baseline');
const guest={name:'Published byte minimum',receipt,cost:measureMediaDispatches(optimum)};
addJSON('/proof/round-1/minimum.json',{totalBytes:receipt.totalBytes,clips:receipt.clips,digest:receipt.entrySha256,
 scope:'Exact byte minimum for these three clips in S1 v1. Independent exhaustive matching and dynamic programming in compute/check-minimum.py.'});
const predictorWork = await json('lab/predictors.json');
predictorWork.api={manifest:'/api/proof/round-1/predictors',check:{method:'POST',url:'/api/proof/round-1/predictors',body:{candidate:predictorWork.example}},
 publish:{method:'POST',url:'/api/proof/round-1/predictors/submit',body:{candidate:predictorWork.example,publish:true,contributor:'Your public label'}}};
addJSON('/proof/round-1/predictors.json',predictorWork);
const readerSource=await read('lab/predictor-reader.mjs');
if (sha(readerSource)!==predictorWork.exampleReceipt.readerSha256) throw Error('Predictor reader does not match receipt');
const archive=path.join(out,'downloads/strataproof-round-1.tar.gz');
await mkdir(path.dirname(archive),{recursive:true});
execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner',
 '--exclude=__pycache__','--exclude=node_modules','--transform=s,^,strataproof-round-1/,',
 '-czf',archive,'-C',here,'README.md','research-agenda.md','cryptography.md','science','compute','bench','lab','evm','adapter','attestation']);
const kit=await readFile(archive);
files['/downloads/strataproof-round-1.tar.gz']={type:'application/gzip',data:kit.toString('base64'),binary:true,name:path.basename(archive)};
files['/proof/round-1/kit.sha256']={type:'text/plain; charset=utf-8',data:sha(kit)+'  '+path.basename(archive)+'\n'};
const config={work:roundOneSpec,...known,anchorCosts,guest};
const tail = `
const motionConfig=${JSON.stringify(config)};
const exchange=motionBoard.createMediaExchange({...motionConfig,verifyEntry:motionCodec.verifyEntry});
let scorePredictor;
function judge(candidate) {
  if (!scorePredictor) {
    const spec=motionConfig.work;
    const training=spec.clips.map(c=>({id:c.id,width:spec.width,height:spec.height,frames:spec.frameCount,fps:spec.fps,
      paletteRGB:Uint8Array.from(c.colors.join('').match(/../g),s=>parseInt(s,16)),indices:motionCodec.fixtureFrames(c.id)}));
    scorePredictor=predictorEngine.createPredictorContest({readerSource:${JSON.stringify(readerSource)},training,
      holdout:[predictorFixtures.heldOutClip()],decodeArchive:predictorReader.decodeArchive});
  }
  return scorePredictor(candidate);
}
const predictors=predictorAPI.createPredictorDesk({work:${JSON.stringify(predictorWork)},judge});
export default motionRoutes.withMotionResearch({base:roundZeroApp,exchange,predictors,files:${JSON.stringify(files)}});
`;
await writeFile(workerPath,legacy+'\n'+codes.join('')+tail);
console.log('Round 1 release '+sha(kit));
