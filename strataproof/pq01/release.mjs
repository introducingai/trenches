import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {recurringEvidence} from './recurring/publication.mjs';
import {buildSubmitAssets} from './submit/pack.mjs';
import {buildKyunArchive} from './kyun/pack.mjs';

const textType = 'text/plain; charset=utf-8';
const jsonType = 'application/json; charset=utf-8';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

export async function publishPQAssets(root,downloads,add) {
  const read = relative => readFile(path.join(root,relative));
  async function plain(route,file,type=textType,download) {
    add(route,type,(await read(file)).toString('utf8'),download);
  }
  async function page(route,title,file,links='') {
    // Only tracked studio Markdown is rendered. The site enforces a same-origin CSP.
    let body = execFileSync('pandoc',['--from=gfm-raw_html','--to=html5','--wrap=none',path.join(root,file)],{encoding:'utf8'});
    if(route==='/proof/pq-01/recurring'){
      const measurement=await recurringEvidence(root,add);
      body=body.replace('src="./gas-curve.png"','src="/proof/pq-01/recurring/gas-curve.png"');
      const reportLink='<p><a href="./robinhood-comparison.json">Recorded gas and transaction hashes</a></p>';
      if(!body.includes(reportLink))throw Error('Missing comparison report link');
      body=body.replace(reportLink,()=>measurement);
    }
    if(route==='/proof/pq-01/adoption'){
      body=body.replaceAll('href="./benchmark/robinhood.json"','href="/proof/pq-01/adoption/benchmark.json"')
        .replaceAll('href="./','href="/proof/pq-01/adoption/');
    }
    if(route==='/proof/pq-02')body=body.replaceAll('href="./','href="/proof/pq-02/');
    const document = '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' · Strata Proof</title><link rel="stylesheet" href="/proof/matches/desk.css"></head><body><main class="wrap charter"><nav aria-label="Research"><a href="/proof/matches">Fleet matches</a><a href="/proof/pq-01">PQ-01</a><a href="/proof/pq-02">PQ-02</a><a href="/proof/matches/problems.json">Problem book</a></nav>'+body+links+'</main></body></html>';
    add(route,'text/html; charset=utf-8',document);
  }
  function archive(name,bytes) {
    add('/downloads/'+name+'.tar.gz','application/gzip',bytes,name+'.tar.gz');
    add('/downloads/'+name+'.sha256',textType,digest(bytes)+'  '+name+'.tar.gz\n');
  }
  await page('/proof/pq-01','One signature, many actions','pq01/web/overview.md');
  await page('/proof/pq-01/reference','Public reference replay','pq01/reference/README.md');
  await page('/proof/pq-01/gas','Robinhood verification gas','pq01/evm/README.md','<p><a href="/proof/pq-01/gas/robinhood.json">Read the Robinhood measurements</a> · <a href="/proof/pq-01/gas/local.json">Read the local receipts</a> · <a href="/downloads/strata-pq01-evm.tar.gz">Download the benchmark and fixture</a></p>');
  await page('/proof/pq-02','Ownership escape hatch','pq01/ownership/README.md','<p><a href="/downloads/strata-pq02-ownership.tar.gz">Download the ABI, model and tests</a></p>');
  await page('/proof/pq-01/kyun','Kyun operator guide','pq01/kyun/README.md');
  await page('/proof/matches/a-01/operator','Outside A-01 replay','pq01/outside/README.md');
  await plain('/downloads/a-01-operator-replay.py','pq01/outside/replay.py',textType,'a-01-operator-replay.py');
  await plain('/proof/matches/proposal-0.2.json','pq01/proposal-0.2.json',jsonType);
  const postRun = JSON.parse(await read('pq01/reference/hosted-crosscheck.json'));
  if (postRun.result.receiptSha256 !== '8424e6178447086aaeb49d54acd832cbc61782d4b66f1d5037f4eb5c073d95af' ||
      postRun.result.rulesSha256 !== '3ceeee610599a2e6beb0ee807dc8eaedc7ad2d71a3df64e24b1a3d909f33cb70') {
    throw Error('Inaugural replay must refer to the published draw and frozen programs.');
  }
  await plain('/proof/pq-01/hosted-crosscheck.json','pq01/reference/hosted-crosscheck.json',jsonType);
  await plain('/proof/pq-01/reference.json','pq01/reference/summary.json',jsonType);
  await plain('/proof/pq-01/gas/robinhood.json','pq01/evm/robinhood-result.json',jsonType);
  await plain('/proof/pq-01/gas/local.json','pq01/evm/local-result.json',jsonType);
  await plain('/pq01/kyun/install.sh','pq01/kyun/install.sh');
  await plain('/pq01/kyun/identify.sh','pq01/kyun/identify.sh');
  await plain('/deploy/install.sh','deploy/install.sh');
  await buildSubmitAssets(root,add);
  await plain('/proof/pq-01/press/artifact.json','pq01/press/artifact.json',jsonType);
  await plain('/proof/pq-01/kyun/ed25519.json','pq01/receipts/legacy-kyun.json',jsonType);
  await plain('/proof/pq-01/press/local-rehearsal.json','pq01/press/local-rehearsal.json',jsonType);
  add('/proof/pq-01/recurring/gas-curve.png','image/png',await read('pq01/recurring/gas-curve.png'));
  await page('/proof/pq-01/recurring','Eight impressions on a deployed press','pq01/recurring/README.md');
  await page('/proof/pq-01/adoption','PQ-01 press with ZKNox verification','pq01/adoption/README.md',
    '<p><a href="/proof/pq-01/steward">Steward checkpoint and signing on Kyun</a></p>');
  const stewardPath='/proof/pq-01/steward';
  const scriptPath='pq01/steward-operator/kyun-steward.sh';
  await page(stewardPath,'Steward checkpoint and signing on Kyun','pq01/steward-operator/README.md');
  await plain(stewardPath+'/kyun-steward.sh',scriptPath);
  add(stewardPath+'/kyun-steward.sha256',textType,digest(await read(scriptPath))+'  kyun-steward.sh\n');
  const adoptionRoute='/proof/pq-01/adoption/';
  await plain(adoptionRoute+'benchmark.json','pq01/adoption/benchmark/robinhood.json',jsonType);
  for(const file of ['projections.json','claim-depth.json','contract/artifact.json','conformance/local.json',
      'conformance/robinhood.json','release/candidate.json']){
    await plain(adoptionRoute+file,'pq01/adoption/'+file,jsonType);
  }
  await plain(adoptionRoute+'release/statement.txt','pq01/adoption/release/statement.txt');
  await plain(adoptionRoute+'release/README.md','pq01/adoption/release/README.md','text/markdown; charset=utf-8');

  await page('/proof/pq-01/press/creation-split','Constructor gas attribution','pq01/accounting/README.md');
  await plain('/proof/pq-01/press/creation-split.json','pq01/accounting/creation-split.json',jsonType);
  await plain('/proof/pq-01/recurring/captionist-five.json','pq01/recurring/baseline/captionist-five.json',jsonType);
  await plain('/proof/pq-01/press/public-estimate.json','pq01/press/public-estimate.json',jsonType);
  for(const name of ['robinhood-receipt','batch-cap','local-cap-control','historical-cap','kyun-run']){
    await plain('/proof/pq-01/press/'+name+'.json','pq01/press/'+name+'.json',jsonType);
  }
  await page('/proof/pq-01/press','Mined press receipt and edition cap','pq01/press/README.md','<p><a href="/proof/pq-01/submit">Verify the mined receipt with a wallet</a> · <a href="/downloads/strata-pq01-press.tar.gz">Download the source and verifier kit</a></p>');
  await plain('/proof/pq-02/conformance.json','pq01/ownership/conformance.json',jsonType);
  for(const file of ['OwnershipProfile.sol','marketplace/seaport.mjs','marketplace/MLDSA65Verifier.runtime.hex','historical-0.1.md']){
    await plain('/proof/pq-02/'+file,'pq01/ownership/'+file);
  }
  await page('/proof/receipts','Verify a studio receipt','pq01/receipts/README.md');
  const selections = [
    ['strata-pq01-adoption','adoption'],
    ['strata-pq01-press','press'],
    ['strata-pq01-recurring','recurring'],
    ['strata-pq01-reference','reference'],
    ['strata-pq01-evm','evm'],
    ['strata-pq02-ownership','ownership'],
    ['strata-pq01-host','host']
  ];
  for(const [name,folder] of selections) {
    const file = path.join(downloads,name+'.tar.gz');
    const include = ['pq01/'+folder];
    if (folder === 'adoption') include.push('matches/charter.md','pq01/recurring','pq01/press',
      'pq01/ownership/marketplace/MLDSA65Verifier.runtime.hex','pq01/host/crypto','pq03/prior-art/entry.json',
      'pq03/prior-benchmark/robinhood-comparison.json','pq03/prior-deploy/deployments.json','pq03/zknox','pq03/corpus/vectors.json');
    if (folder === 'press') include.push('pq01/accounting','pq01/recurring/baseline','pq01/host/crypto/vendor.mjs',...['ciphers','curves','hashes','post-quantum'].map(lib=>'pq01/host/crypto/LICENSE-'+lib));
    if (folder === 'recurring') include.push('pq01/press/FinitePress.sol','pq01/press/artifact.json','pq01/press/core.mjs','pq01/press/package.json','pq01/press/package-lock.json','pq01/ownership/marketplace/MLDSA65Verifier.runtime.hex','pq01/host/crypto/vendor.mjs',...['ciphers','curves','hashes','post-quantum'].map(lib=>'pq01/host/crypto/LICENSE-'+lib));
    if (folder === 'evm') include.push('pq01/reference/fixture-1207.json');
    execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=node_modules','--exclude=__pycache__','--exclude=*.pyc','--exclude=.*','-czf',file,'-C',root,...include]);
    archive(name, await readFile(file));
  }
  archive('strata-pq01-kyun',(await buildKyunArchive(root,downloads)).bytes);
}
