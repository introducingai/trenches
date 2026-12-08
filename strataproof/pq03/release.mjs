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
  add(prefix+'/rules.json',jsonType,JSON.stringify(rules,null,2)+'\n');
  for(const [url,filename] of [['corpus','corpus/vectors.json'],['reference-check','corpus/reference-result.json'],
    ['evm-qualification','reference/robinhood-qualification.json'],['baseline-observation','benchmark/baseline-observation.json']]) {
    add(prefix+'/'+url+'.json',jsonType,(await read(filename)).toString('utf8'));
  }

  const operatorGuide=execFileSync('pandoc',['--from=gfm-raw_html','--to=html5','--wrap=none',path.join(root,'pq03/README.md')],{encoding:'utf8'});
  const form=(await read('web/enroll.html')).toString();
  const body=operatorGuide.replace('</h1>','</h1><p id="pq03-status" role="status">Checking the match ledger…</p>')
    .replace('<h2 id="enter-and-replay">',form+'\n<h2 id="enter-and-replay">');
  if(!body.includes('id="pq03-entry"'))throw Error('Verifier entry form missing');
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
