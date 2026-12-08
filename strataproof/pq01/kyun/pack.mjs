import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createKyunHandler} from './handler.mjs';
import {createPQKyunHandler} from './pq65-handler.mjs';
import {createPolicy} from './pq65-policy.mjs';

export async function buildKyunHandlerExpression(root) {
  const [vendor,archiveSource]=await Promise.all([readFile(path.join(root,'pq01/host/crypto/vendor.mjs'),'utf8'),
    readFile(path.join(root,'pq01/kyun-archive.json'),'utf8')]);
  const archive=JSON.parse(archiveSource),policy=createPolicy();
  if (!Array.isArray(archive) || archive.length>400) throw Error('Invalid Kyun archive inventory');
  const hashes=new Set();
  for (const entry of archive) {
    if (hashes.has(entry.sha256) || policy.source('ARCHIVE-01',entry.sha256,archive)!==entry.path) throw Error('Invalid Kyun archive member');
    hashes.add(entry.sha256);
  }
  const tail='export {\n  pqCrypto\n};';
  if (!vendor.includes(tail)) throw Error('Unexpected pinned crypto bundle export');
  const sha=createHash('sha256').update(vendor).digest('hex');
  if(sha!=='6ffae0b3393558bdf235602320385a490b0a543b537f99dd19bbef6b9ae98fb3') throw Error('Unrecognized verifier bytes');
  return `(()=>{\n${vendor.replace(tail,'')}\nconst policy=(${createPolicy.toString()})();\nreturn (hosted,pin,fleet)=>(${createPQKyunHandler.toString()})(hosted,pin,fleet,(${createKyunHandler.toString()})(hosted,pin),pqCrypto,policy,${JSON.stringify(archive)});\n})()`;
}

export async function buildKyunArchive(root,out) {
  const filename='strata-pq01-kyun.tar.gz';
  const artifact=path.join(out,filename);
  const entries=['pq01/kyun','pq01/kyun-archive.json','pq01/host','matches/ops','engine/batch-contest.mjs',
    'matches/first/result.json','matches/first/freeze.json','matches/first/corpus/manifest.json','matches/first/corpus/photos',
    'matches/first/entries/reader.mjs','matches/first/packets'];
  execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=node_modules',
    '--exclude=*.test.mjs','--exclude=packaged-kyun','--exclude=.*','-czf',artifact,'-C',root,...entries]);
  const bytes=await readFile(artifact);
  return {bytes,sha256:createHash('sha256').update(bytes).digest('hex')};
}
