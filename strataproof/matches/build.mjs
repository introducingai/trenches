import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {publishVerifierMatch} from '../pq03/release.mjs';
import {publishPQAssets} from '../pq01/release.mjs';
import {buildPQ01Expression} from '../pq01/host/pack.mjs';
import {buildKyunHandlerExpression} from '../pq01/kyun/pack.mjs';
import {buildReceiptArchive} from '../pq01/receipts/pack.mjs';
import {summarizeKyunStatus} from './kyun-status.mjs';
import {buildFleetExpression} from './ops/pack.mjs';

const here=fileURLToPath(new URL('./',import.meta.url));
const root=path.dirname(path.resolve(here));
const read=(name)=>readFile(path.join(here,name));
const json=async name=>JSON.parse(await read(name));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const esc=text=>String(text).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const count=n=>new Intl.NumberFormat('en-US').format(n);
const prefix='/proof/matches';
const freezePin='4ef28af928c548de1a02d0a75f4ab793e87deb661c0a152e1443434d5920db38';
const corpusPin='2d5b2c9f49b2aabf80195b9b430186ae1cdeb7d8c06c62087037fa9ca2fbb272';
const sourceLabels={'studio-refine':'Studio Refine','plane-search':'Plane Search','reference-grid':'Reference grid'};

export async function publishMatchAssets(output) {
  const [result,corpus,review,problems]=await Promise.all([
    json('first/result.json'),json('first/corpus/manifest.json'),json('first/independent/replay.json'),json('problems.json')
  ]);
  const checked=JSON.parse(execFileSync('python3',['independent/verify_match.py','--kit','.','--freeze-sha256',freezePin,
    '--corpus-sha256',corpusPin,'--self-test'],{cwd:path.join(here,'first'),encoding:'utf8',env:{...process.env,PYTHONDONTWRITEBYTECODE:'1'}}));
  if(review.resultSha256!==hash(await read('first/result.json')) || !checked.verified ||
     review.scores['studio-refine']!==checked.scores['studio-refine'] || result.winnerIds.join()!=='studio-refine' ||
     review.freshProcessReplay.identicalPackets!==9 || review.verifierSha256!==hash(await read('first/independent/verify_match.py'))) {
    throw Error('Match release differs from its verified first-run evidence');
  }
  const assets={};
  function add(url,type,data,filename) {
    const binary=Buffer.isBuffer(data);assets[url]={type,body:binary?data.toString('base64'):data,binary,filename};
  }
  for(const [route,source] of Object.entries({'result.json':'first/result.json','replay.json':'first/independent/replay.json',
    'corpus.json':'first/corpus/manifest.json','freeze.json':'first/freeze.json','rules.json':'first/rules.json',
    'disclosure.json':'first/corpus/disclosure.json','problems.json':'problems.json'})) {
    add(prefix+'/'+route,'application/json; charset=utf-8',(await read(source)).toString());
  }
  const scored=result.entries.toSorted((a,b)=>a.scoreBytes-b.scoreBytes);
  const markup=(await read('web/index.html')).toString();
  const table=scored.map(row=>'<tr'+(result.winnerIds.includes(row.id)?' class="win"':'')+'><th scope="row">'+esc(sourceLabels[row.id])+'</th><td>'+count(row.packetBytes)+'</td><td>'+count(result.reader.bytes)+'</td><td>'+count(row.scoreBytes)+'</td></tr>').join('');
  const plates=[];
  for(const item of corpus.assets) {
    const url=prefix+'/photos/'+item.id+'.png';
    add(url,'image/png',await read('first/corpus/prior-art/'+item.id+'.png'));
    plates.push('<div><img src="'+url+'" width="'+item.width+'" height="'+item.height+'" alt="Held-out image selection from '+esc(item.title)+'"><span class="plate-name">'+esc(item.title)+'</span></div>');
  }
  const briefs=problems.problems.map(row=>'<article class="brief"><p class="note">'+esc(row.id)+' · '+esc(row.state)+'</p><h3>'+esc(row.title)+'</h3><p>'+esc(row.question)+'</p><details><summary>Entry and scoring</summary><p>'+esc(row.metric)+'</p><p>'+esc(row.next)+'</p><div class="links"><a href="'+esc(row.inputs)+'">Evidence and inputs</a><a href="'+esc(row.entry)+'">Work packet or entry point</a></div></details></article>').join('');
  const totals=review.conventionalFileBytes;
  const tokens={PLATES:plates.join(''),PROBLEMS:briefs,SCORES:table,PNG:count(totals.png),WEBP:count(totals.webp),JXL:count(totals.jxl),
    VERDICT:esc(sourceLabels[scored[0].id])+' won at '+count(scored[0].scoreBytes)+' bytes.',
    MARGIN:'It saved '+count(result.baselineScoreBytes-scored[0].scoreBytes)+' bytes against the reference grid and finished '+count(scored[1].scoreBytes-scored[0].scoreBytes)+' bytes ahead of '+esc(sourceLabels[scored[1].id])+'.'};
  add(prefix,'text/html; charset=utf-8',markup.replace(/%([A-Z]+)%/g,(_,name)=>{if(!(name in tokens))throw Error('Missing template field');return tokens[name];}));
  const formats={'desk.css':'text/css','desk.mjs':'text/javascript'};
  for(const [name,type] of Object.entries(formats))add(prefix+'/'+name,type+'; charset=utf-8',(await read('web/'+name)).toString());
  const doc=(await read('charter.md')).toString();
  const rendered=(await read('web/charter-body.html')).toString();
  if(!rendered.startsWith('<!-- '+hash(doc)+' -->'))throw Error('Rebuild charter-body.html from the current charter');
  add(prefix+'/charter.md','text/markdown; charset=utf-8',doc,'Strata-0.1-Working-Charter.md');
  add(prefix+'/charter','text/html; charset=utf-8','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Strata 0.1 working charter</title><link rel="stylesheet" href="'+prefix+'/desk.css"></head><body><main class="wrap charter"><nav><a href="'+prefix+'">Fleet matches</a><a href="'+prefix+'/charter.md">Download charter</a></nav>'+rendered+'</main></body></html>');
  add(prefix+'/press-replay','text/plain; charset=utf-8',(await read('ops/README.md')).toString()+'\nPortable kit: /downloads/strata-press-fleet.tar.gz\n');
  const downloadDir=path.resolve(output,'downloads');await mkdir(downloadDir,{recursive:true});
  const tarOptions=['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=__pycache__','--exclude=*.pyc'];
  for(const [name,cwd,files] of [['strata-first-match.tar.gz',here,['first']],['strata-press-fleet.tar.gz',root,['matches/ops','engine/batch-contest.mjs']]]) {
    const dest=path.join(downloadDir,name);
    execFileSync('tar',[...tarOptions,'-czf',dest,'-C',cwd,...files]);
    add('/downloads/'+name,'application/gzip',await readFile(dest),name);
  }
  await publishPQAssets(root,downloadDir,add);
  const workerPath=path.join(output,'server/index.js');
  const old=await readFile(workerPath,'utf8'), marker='export default (()=>{';
  const pos=old.lastIndexOf(marker);if(pos<0)throw Error('Missing photography app');
  const rootApp=old.slice(0,pos)+old.slice(pos).replace(marker,'const studioBase = (()=>{');
  const runtime=(await read('router.mjs')).toString().replace("import {summarizeKyunStatus} from './kyun-status.mjs';",summarizeKyunStatus.toString()).replace('export function','function');
  const verifierMatch=await publishVerifierMatch(root,downloadDir,add);
  const archiveFactory=await buildReceiptArchive(root,assets,add);
  await writeFile(workerPath,rootApp+'\n'+runtime+'\nconst matchApp=withMatchDesk(studioBase,'+JSON.stringify(assets)+','+await buildFleetExpression(root)+','+await buildPQ01Expression()+','+await buildKyunHandlerExpression(root)+','+JSON.stringify(JSON.parse(await readFile(path.join(root,'pq01/kyun/publisher.json'),'utf8')).publisherSpki)+','+verifierMatch+');\nexport default '+archiveFactory+'(matchApp);\n');
}
