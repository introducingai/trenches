import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.dirname(here);
const dist = path.resolve(process.argv[2] || path.join(root,'dist'));
const read = name => readFile(path.join(here,name),'utf8');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
execFileSync(process.execPath,['scripts/build.mjs',dist],{cwd:root,stdio:'inherit'});
const output = path.join(dist,'server/index.js');
const base = await readFile(output,'utf8');
const oldExport = 'export default createBoard(';
if (base.split(oldExport).length !== 2) throw Error('Unexpected base Worker export');
const legacy = base.replace(oldExport,'const legacy = createBoard(');

// The previously issued, checksum-pinned Kyun install command must still work.
const bootstrap = await readFile(path.join(dist,'downloads/start-kyun.sh'));
if (sha(bootstrap) !== 'bd51911afe7b799140b4ca60ea401d20e27fdb500cd62702b216eb32fde56048') {
  throw Error('Preserve the immutable fleet kit before changing the Round 0 release.');
}

async function bundleModule(file, namespace, exports) {
  const source = await read(file);
  if (/^\s*import\s/m.test(source)) throw Error('The edge module must be self-contained: '+file);
  return 'const '+namespace+'=(()=>{\n'+source.replace(/^export /gm,'')+
    '\nreturn { '+exports.join(', ')+' };\n})();\n';
}
const code = await Promise.all([
  bundleModule('router.mjs','roundRoutes',['withRoundZero']),
  bundleModule('server/problems.mjs','researchBriefs',['handleProblems']),
  bundleModule('server/watch-stream.mjs','observe',['createRoundHandler']),
  bundleModule('science/round-zero.mjs','research',['stageIds','runProofStage'])
]);
const files = Object.create(null);
const types = {'.html':'text/html; charset=utf-8','.mjs':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.svg':'image/svg+xml'};
async function asset(route,file) {
  files[route] = {type:types[path.extname(file)],data:await read(file)};
}
for (const name of ['proof-watch.html','proof-watch.css','proof-watch.mjs']) await asset('/'+name,'web/'+name);
for (const name of ['tree-explorer.mjs','tree-explorer.css']) await asset('/proof/'+name,'web/'+name);
await asset('/proof/original.svg','science/captionist-original.svg');
await asset('/proof/revision.svg','science/captionist-remix.svg');
await asset('/proof/aes-reference.json','science/aes-reference.json');
await asset('/proof/round-zero.mjs','science/round-zero.mjs');
await asset('/proof/round-zero-problem.json','science/round-zero-problem.json');
const archive = path.join(dist,'downloads/strataproof-round-0.tar.gz');
execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner',
  '--exclude=__pycache__','-czf',archive,'-C',here,'science','README.md']);
const kit = await readFile(archive);
files['/downloads/strataproof-round-0.tar.gz']={type:'application/gzip',data:kit.toString('base64'),binary:true,name:path.basename(archive)};
files['/proof/kit.sha256']={type:'text/plain; charset=utf-8',data:sha(kit)+'  '+path.basename(archive)+'\n'};
const replay = JSON.parse(await read('science/round-zero-run.json'));
if (replay.status!=='sealed'||replay.result?.bestBytes!==64) throw Error('Incomplete reference run');
const entry = 'const round=observe.createRoundHandler({stages:research.stageIds,executeStage:research.runProofStage,replay:'+JSON.stringify(replay)+'});\n'+
'export default roundRoutes.withRoundZero({legacy,round,proposals:researchBriefs.handleProblems,files:'+JSON.stringify(files)+'});\n';
await writeFile(output,legacy+'\n'+code.join('')+entry);
console.log('Verified release and bundled Round 0 kit '+sha(kit));
