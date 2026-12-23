import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {buildPQ03Match} from './match-pack.mjs';

const prefix='/proof/pq-03';
const jsonType='application/json; charset=utf-8';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function publishVerifierMatch(root,downloadDir,add) {
  const read=filename=>readFile(path.join(root,'pq03',filename));
  const {expression,rules}=await buildPQ03Match();
  const archivedRules=await read('archive/rules-v1.json');
  if(hash(archivedRules)!=='dd14816728deda0e5d5fd236385d8a1ec828185278d5ef07efcdb86f2bb2c8cf')throw Error('The original signed rules changed');
  add(prefix+'/rules.json',jsonType,archivedRules.toString());
  const v2=await read('archive/rules-v2.json');
  if(hash(v2)!=='172f7a723b459fb8e204f78fb0d7411c4b14cf16c82ed04335cacabcee69b048')throw Error('The signed version 2 rules changed');
  add(prefix+'/rules-v2.json',jsonType,v2.toString());
  add(prefix+'/rules-v3.json',jsonType,JSON.stringify(rules,null,2)+'\n');
  for(const [url,filename] of [['corpus','corpus/vectors.json'],['reference-check','corpus/reference-result.json'],
    ['evm-qualification','reference/robinhood-qualification.json'],['baseline-observation','benchmark/baseline-observation.json'],
    ['studio-deployments','studio/deployments.json'],['studio-preflight','studio/public-preflight.json'],['zknox-65-replay','prior-art/zknox-65-replay.json'],
    ['prior-art-deployments','prior-deploy/deployments.json'],['prior-art-benchmark','prior-benchmark/robinhood-comparison.json'],
    ['original-block-replay','prior-benchmark/original-block.json']]) {
    add(prefix+'/'+url+'.json',jsonType,(await read(filename)).toString('utf8'));
  }

  const markdown=file=>execFileSync('pandoc',['--from=gfm-raw_html','--to=html5','--wrap=none',path.join(root,'pq03',file)],{encoding:'utf8'});
  add(prefix+'/key-reuse.svg','image/svg+xml',(await read('prior-benchmark/key-reuse.svg')).toString());
  const operatorGuide=markdown('README.md')
    .replaceAll('href="https://strataproof.z3c4.chatgpt.site/','href="/')
    .replace('src="prior-benchmark/key-reuse.svg"','src="'+prefix+'/key-reuse.svg"')
    .replace('href="prior-benchmark/robinhood-comparison.json"','href="'+prefix+'/prior-art-benchmark.json"');
  const report=JSON.parse(await read('prior-benchmark/robinhood-comparison.json'));
  const historical=JSON.parse(await read('prior-benchmark/original-block.json'));
  const number=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
  const names={reference:'Studio reference',optimized:'Studio SHAKE-256','match-adapter':'ZKNox ML-DSA-65 via Strata adapter'};
  const expectedIds=Object.keys(names);
  if(report.chainId!==46630||report.amortizationCount!==16||report.publicQualificationOnly!==true||report.originalStudioPin!==false||
     report.entries.length!==3||!expectedIds.every(id=>report.entries.some(e=>e.id===id))||
     !historical.originalStudioPin||historical.blockNumber!==162363262)throw Error('Expected both three-way public qualification reports');
  const results=report.entries.map(entry=>{
    const m=entry.captionistSummary;
    const previous=historical.entries.find(e=>e.id===entry.id);
    const pin=rules.comparators.find(c=>c.address===entry.address.toLowerCase());
    if(!pin||pin.runtimeSha256!==entry.runtimeSha256||pin.keyMode!==entry.keyMode||
       entry.matchedVerdicts!==21||entry.rows.length!==21||entry.rows.some(r=>r.expected!==r.valid)||
       previous?.matchedVerdicts!==21||m.verifications!==6||m.distinctKeys!==3||
       !Number.isSafeInteger(m.adjustedNumerator)||m.adjustedDenominator!==96||
       !Number.isFinite(m.meanVerificationGas)||m.meanVerificationGas<=0||!Number.isFinite(m.meanSetupGasPerScoredCase)||
       (entry.keyMode==='prepared'?m.meanSetupGasPerScoredCase<=0:m.meanSetupGasPerScoredCase!==0)||
       m.meanGasPerVerificationAt16!==m.adjustedNumerator/96)throw Error('Incomplete three-way measurement: '+entry.id);
    return {...entry,label:names[entry.id]};
  }).sort((a,b)=>a.captionistSummary.adjustedNumerator-b.captionistSummary.adjustedNumerator);
  if(report.incumbent.meanGasPerVerificationAt16!==results[0].captionistSummary.meanGasPerVerificationAt16)throw Error('Public leader mismatch');
  const tableRows=results.map(entry=>{
    const m=entry.captionistSummary;
    return '<tr><th scope="row"><a href="https://explorer.testnet.chain.robinhood.com/address/'+entry.address+'">'+entry.label+'</a></th><td>'+number(m.meanVerificationGas)+'</td><td>'+number(m.meanSetupGasPerScoredCase)+'</td><td>'+number(m.meanGasPerVerificationAt16)+'</td></tr>';
  }).join('');
  const publicGas='<section aria-labelledby="studio-gas"><h2 id="studio-gas">The public benchmark to beat</h2>'+
    '<p>All three verifiers passed 21 of 21 public cases at Robinhood testnet block <a href="https://explorer.testnet.chain.robinhood.com/block/'+report.blockNumber+'">'+number(report.blockNumber)+'</a>. On the six Captionist signatures, the lowest measured cost was <strong>'+number(results[0].captionistSummary.meanGasPerVerificationAt16)+' gas</strong> per verification at 16 uses per key ('+results[0].label+'). The official threshold is calculated again on three fresh keys after the freeze.</p>'+
    '<table><caption>Mean simulated transaction gas on the six public signatures</caption><thead><tr><th scope="col">Verifier</th><th scope="col">One verification</th><th scope="col">One key setup</th><th scope="col">Verification + setup ÷ 16</th></tr></thead><tbody>'+tableRows+'</tbody></table>'+
    '<p>Each row uses <code>eth_simulateV1</code> with transaction and calldata costs included. The six signatures use three distinct keys. Each signature contributes once to the displayed means. The setup column gives the cost of preparing its key from scratch, including expansion and storage for ZKNox. Individual key costs are in the measurements.</p>'+
    '<p><a href="/proof/pq-03/prior-art-benchmark.json">Three-way measurements and per-key costs</a> · <a href="/proof/pq-03/prior-art-deployments.json">Mined ZKNox and adapter deployments</a> · <a href="/proof/pq-03/studio-deployments.json">Studio deployments</a></p>'+
    '<p>We also replayed all three at the original studio block '+number(historical.blockNumber)+'. The two studio contracts existed there. That replay injects the three later ZKNox component runtimes into the historical state. <a href="/proof/pq-03/original-block-replay.json">Original-block replay</a> · <a href="/proof/pq-03/studio-preflight.json">Original studio measurements</a></p></section>';
  const ordered=expectedIds.map(id=>results.find(entry=>entry.id===id));
  const curveRows=[1,2,3,8,16,64].map(uses=>{
    const costs=ordered.map(({captionistSummary:m})=>number(m.meanVerificationGas+m.meanSetupGasPerScoredCase/uses));
    return '<tr><th scope="row">'+uses+'</th>'+costs.map(cost=>'<td>'+cost+'</td>').join('')+'</tr>';
  }).join('');
  const curveTable='<table><caption>Average gas per verification at selected key lifetimes</caption><thead><tr><th scope="col">Uses per key</th><th scope="col">Studio reference</th><th scope="col">Studio SHAKE-256</th><th scope="col">ZKNox via Strata adapter</th></tr></thead><tbody>'+curveRows+'</tbody></table>';
  const form=(await read('web/enroll.html')).toString();
  const body=operatorGuide.replace('</h1>','</h1><p id="pq03-status" role="status">Checking the match ledger…</p>')
    .replace('<h2 id="key-reuse">',publicGas+'\n<h2 id="key-reuse">')
    .replace('<h2 id="what-an-entry-must-do">',curveTable+'\n<h2 id="what-an-entry-must-do">')
    .replace('<h2 id="enter-and-replay">',form+'\n<h2 id="enter-and-replay">');
  if(!body.includes('id="pq03-entry"')||!body.includes('id="studio-gas"'))throw Error('Verifier entry form missing');
  const page='<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>PQ-03 · ML-DSA-65 verifier gas · Strata Proof</title><link rel="stylesheet" href="/proof/matches/desk.css"><script type="module" src="/proof/pq-03/entry.mjs"></script></head><body><main class="wrap charter"><nav aria-label="Research"><a href="/proof/matches">Fleet matches</a><a href="/proof/pq-01/recurring">PQ-01 results</a><a href="#enroll">Register a solver</a></nav>'+body+'</main></body></html>';
  add(prefix,'text/html; charset=utf-8',page);
  add(prefix+'/entry.mjs','text/javascript; charset=utf-8',(await read('web/entry.mjs')).toString());

  const archive='strata-pq03.tar.gz',dest=path.join(downloadDir,archive);
  execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=node_modules','--exclude=__pycache__','--exclude=.*','-czf',dest,'-C',root,'pq03','engine/fixtures/acvp-vectors.json','engine/fixtures/press-vector.json','pq01/receipts/policy.mjs','pq01/host/crypto/vendor.mjs',...['ciphers','curves','hashes','post-quantum'].map(lib=>'pq01/host/crypto/LICENSE-'+lib)]);
  const bytes=await readFile(dest);
  add('/downloads/'+archive,'application/gzip',bytes,archive);
  add('/downloads/strata-pq03.sha256','text/plain; charset=utf-8',hash(bytes)+'  '+archive+'\n');
  return expression;
}
