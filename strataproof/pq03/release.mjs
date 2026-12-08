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
  add(prefix+'/rules-v2.json',jsonType,JSON.stringify(rules,null,2)+'\n');
  for(const [url,filename] of [['corpus','corpus/vectors.json'],['reference-check','corpus/reference-result.json'],
    ['evm-qualification','reference/robinhood-qualification.json'],['baseline-observation','benchmark/baseline-observation.json'],
    ['studio-deployments','studio/deployments.json'],['studio-preflight','studio/public-preflight.json'],['zknox-65-replay','prior-art/zknox-65-replay.json']]) {
    add(prefix+'/'+url+'.json',jsonType,(await read(filename)).toString('utf8'));
  }

  const markdown=file=>execFileSync('pandoc',['--from=gfm-raw_html','--to=html5','--wrap=none',path.join(root,'pq03',file)],{encoding:'utf8'});
  const operatorGuide=markdown('README.md');
  const preflight=JSON.parse(await read('studio/public-preflight.json'));
  const number=n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n);
  if(preflight.chainId!==46630||preflight.qualificationOnly!==true||preflight.entries.length!==2)throw Error('Expected public studio qualification');
  const resultRows=preflight.entries.map(solver=>{
    if(!/^0x[0-9a-fA-F]{40}$/.test(solver.address)||solver.matchedVerdicts!==21||solver.setupGasPerKey!==0||
      !Number.isFinite(solver.meanVerificationGas)||solver.meanVerificationGas!==solver.adjustedGasPerVerification)throw Error('Incomplete studio qualification');
    const label={reference:'Studio reference',optimized:'Studio SHAKE-256'}[solver.role];
    if(!label)throw Error('Unexpected studio verifier');
    return '<tr><th scope="row"><a href="https://explorer.testnet.chain.robinhood.com/address/'+solver.address+'">'+label+'</a></th><td>'+number(solver.meanVerificationGas)+'</td><td>'+number(solver.setupGasPerKey)+'</td><td>'+number(solver.adjustedGasPerVerification)+'</td></tr>';
  }).join('');
  const publicGas='<section aria-labelledby="studio-gas"><h2 id="studio-gas">Studio measurements before the freeze</h2><p>These six public Captionist signatures were checked at Robinhood testnet block '+number(preflight.blockNumber)+'. The figures are simulated transaction gas. Both deployed contracts accept raw keys on every call, so each needs zero one-time key setup.</p><table><caption>Mean gas for one public verification</caption><thead><tr><th>Verifier</th><th>Verification</th><th>Setup per key</th><th>Verification + setup ÷ 16</th></tr></thead><tbody>'+resultRows+'</tbody></table><p><a href="/proof/pq-03/studio-preflight.json">Individual case measurements</a> · <a href="/proof/pq-03/studio-deployments.json">Mined deployment receipts</a></p></section>';
  const form=(await read('web/enroll.html')).toString();
  const body=operatorGuide.replace('</h1>','</h1><p id="pq03-status" role="status">Checking the match ledger…</p>')
    .replace('<h2 id="what-an-entry-must-do">',publicGas+'\n<h2 id="what-an-entry-must-do">')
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
