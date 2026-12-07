import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile, writeFile, mkdir, readdir, copyFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {commissionFor, proposeBatch, verifyBatch} from '../engine/batch-contest.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.resolve(process.argv[2] || path.join(root, 'dist'));
const hash = value => createHash('sha256').update(value).digest('hex');
const source = name => path.join(root,name);
const raw = name => readFile(source(name));
const text = name => readFile(source(name),'utf8');
const downloads = path.join(out,'downloads');
await mkdir(downloads,{recursive:true});
await mkdir(path.join(out,'server'),{recursive:true});

const archiveFiles = ['README.md','KYUN.md','package.json','engine','seed','deploy','relay','scripts','server','public','proof'];
const tarball = path.join(downloads, 'strataproof-fleet.tar.gz');
execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=__pycache__','-czf',tarball,'-C',root,...archiveFiles]);
const tarballHash = hash(await readFile(tarball));
const zipfile = path.join(downloads,'press-rights-01.zip');
execFileSync('python3',[source('scripts/pack-challenge.py'),root,zipfile]);
const bootstrap = JSON.parse(await text('public/bootstrap.json'));
const assets = Object.create(null);
function add(route, type, data, filename) {
  const binary = typeof data !== 'string';
  assets[route] = {type, body:binary ? data.toString('base64') : data, binary, ...(filename ? {filename} : {})};
}
for (const [name, type] of [['index.html','text/html; charset=utf-8'],['board.css','text/css; charset=utf-8'],['board.mjs','text/javascript; charset=utf-8']]) {
  add('/'+name,type,await text('public/'+name));
}
add('/results.json','application/json',await text('public/bootstrap.json'));
for (const filename of (await readdir(source('seed/receipts'))).sort()) {
  if (!/^[0-9a-f]{64}\.json$/.test(filename)) throw Error('Unexpected receipt path');
  const receipt = await raw('seed/receipts/'+filename);
  if (hash(receipt) !== filename.slice(0,64)) throw Error('Receipt bytes changed');
  add('/receipts/'+filename,'application/json',receipt.toString('utf8'));
}
for (const [name, type] of [['strataproof-fleet.tar.gz','application/gzip'],['press-rights-01.zip','application/zip']]) {
  add('/downloads/'+name,type,await readFile(path.join(downloads,name)),name);
}
const script = (await text('scripts/start-kyun.sh')).replaceAll('__RELEASE_SHA256__',tarballHash);
await writeFile(path.join(downloads,'start-kyun.sh'),script);
add('/downloads/start-kyun.sh','text/plain; charset=utf-8',script,'start-kyun.sh');
add('/downloads/SHA256SUMS','text/plain; charset=utf-8',tarballHash+'  strataproof-fleet.tar.gz\n'+hash(script)+'  start-kyun.sh\n'+hash(await readFile(zipfile))+'  press-rights-01.zip\n');
const target = {round: 4, seed: hash('StrataProof/open-challenger/press-schedule/v1')};
const problem = commissionFor(target);
const candidate = proposeBatch(target);
const verdict = verifyBatch(target,candidate);
if (!verdict.ok) throw Error('Reference schedule failed');
const challenge = {problem, commissionHash:candidate.commissionHash, optimum:verdict.evidence.optimum};
const enrollmentFile = process.env.STRATAPROOF_ENROLLMENT_HASH_FILE || source('.openai/publisher-enrollment.sha256');
let enrollmentHash = '';
try {
  enrollmentHash = (await readFile(enrollmentFile,'utf8')).trim();
} catch (error) {
  if (error.code !== 'ENOENT' || process.env.STRATAPROOF_ENROLLMENT_HASH_FILE) throw error;
}
if (enrollmentHash && !/^[a-f0-9]{64}$/.test(enrollmentHash)) throw Error('Invalid enrollment hash');
async function embed(file, name) {
  const code = await text(file);
  if (/^\s*import\s/m.test(code)) throw Error('Worker source requires bundling: '+file);
  return 'const '+name+' = (() => {\n'+code.replace(/^export /gm,'')+'\nreturn '+name+';\n})();\n';
}
const modules = await Promise.all([embed('server/index.mjs','createBoard'),embed('relay/handler.mjs','handleRelay'),embed('server/challenger.mjs','handleChallenge')]);
const bundle = modules.join('')+'export default createBoard({handleRelay,handleChallenge,assets:'+JSON.stringify(assets)+',enrollmentHash:'+JSON.stringify(enrollmentHash)+',bootstrapFeed:'+JSON.stringify(bootstrap)+',challenge:'+JSON.stringify(challenge)+'});\n';
await writeFile(path.join(out,'server/index.js'),bundle);
console.log('Packed fleet '+tarballHash+'; bootstrap command '+hash(script));
