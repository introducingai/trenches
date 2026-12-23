import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile as execCallback } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { chmod, copyFile, mkdir, mkdtemp, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const exec = promisify(execCallback);
const dir = dirname(fileURLToPath(import.meta.url));
const origin = 'https://strataproof.z3c4.chatgpt.site';
const domain = [origin, 'strata-studio', 'kyun'];
const digest = 'af'.repeat(32);
const verbs = new Map([
  ['PQ-01', 'regenerated-and-verified'],
  ['A-01', 'packet-checks-replayed'],
  ['B-01', 'schedule-replayed'],
  ['ARCHIVE-01', 'archive-bytes-verified'],
]);
const fingerprint = spki => createHash('sha256').update(Buffer.from(spki, 'base64')).digest('hex');
const keyObject = spki => createPublicKey({ key: Buffer.from(spki, 'base64'), type: 'spki', format: 'der' });
const encode = array => Buffer.from(JSON.stringify(array));
const run = async (env, path, ...args) => (await exec('bash', [path, ...args], { env })).stdout.trimEnd();
const signer = (env, ...args) => run(env, join(dir, 'pq65-key.sh'), ...args);
const edIdentity = env => run(env, join(dir, 'identify.sh'));

async function fixture(t) {
  const temp = await mkdtemp(join(tmpdir(), 'strata-kyun-pq65-test-'));
  t.after(() => rm(temp, { recursive: true, force: true }));
  return { temp, env: { ...process.env, XDG_STATE_HOME: join(temp, 'state') } };
}

test('racing native provisions converge, keys are private, and migration requires both keys', async t => {
  const { env } = await fixture(t);
  const old = await edIdentity(env);
  const pubs = await Promise.all(Array.from({ length: 4 }, () => signer(env, 'public')));
  assert.equal(new Set(pubs).size, 1);
  const pub = pubs[0];
  assert.equal(keyObject(pub).asymmetricKeyType, 'ml-dsa-65');
  const state = join(env.XDG_STATE_HOME, 'strataproof-kyun-ml-dsa-65');
  assert.equal((await stat(state)).mode & 0o777, 0o700);
  assert.equal((await stat(join(state, 'publisher.pk8'))).mode & 0o777, 0o600);
  const message = encode(['strata.kyun.rotate/2', ...domain, 'Ed25519', fingerprint(old), 'ML-DSA-65', fingerprint(pub)]);
  const ed = Buffer.from(await signer(env, 'migration-ed'), 'base64');
  const pq = Buffer.from(await signer(env, 'migration-pq'), 'base64');
  assert.equal(ed.length, 64);
  assert.equal(pq.length, 3309);
  assert.ok(verify(null, message, keyObject(old), ed));
  assert.ok(verify(null, message, keyObject(pub), pq));
  assert.equal(verify(null, Buffer.concat([message, Buffer.from('\n')]), keyObject(pub), pq), false);
  await chmod(join(state, 'publisher.pk8'), 0o644);
  await assert.rejects(signer(env, 'public'), /permissions/);
});

test('each problem has a distinct fixed transcript and unsupported requests cannot sign', async t => {
  const { env } = await fixture(t);
  const pub = await signer(env, 'public');
  const key = keyObject(pub);
  for (const [problem, verb] of verbs) {
    const transcript = ['strata.kyun.receipt/2', ...domain, 'ML-DSA-65', fingerprint(pub), problem, verb, digest];
    const sig = Buffer.from(await signer(env, 'receipt', problem, digest), 'base64');
    assert.ok(verify(null, encode(transcript), key, sig));
    for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
      assert.equal(verify(null, encode(transcript.with(index, 'different')), key, sig), false);
    }
  }
  for (const args of [
    ['sign', 'some free text'], ['receipt', 'PQ-02', digest], ['receipt', 'PQ-01', digest + '\n'],
    ['receipt', 'PQ-01', digest.toUpperCase()], ['receipt', 'PQ-01', digest, 'forced-verb'],
  ]) await assert.rejects(signer(env, ...args));
});

// Execute the exact Node/OpenSSL backend programs locally. The Docker argument
// harness asserts both sandbox policies without requiring a running Docker daemon.
const dockerHarness = [
  '#!/usr/bin/env python3',
  'import os, sys',
  'args = sys.argv[1:]',
  "if args == ['info']: sys.exit(0)",
  "assert args[0] == 'run' and '--rm' in args and '--read-only' in args",
  "assert args[args.index('--user') + 1] == '1000:1000'",
  "assert args[args.index('--cap-drop') + 1] == 'ALL'",
  "assert args[args.index('--security-opt') + 1] == 'no-new-privileges'",
  "i = args.index('node:24.22.3-bookworm-slim@sha256:873f586f3794f52281bd039bf02c048a0be08fde619338f9941bad1eb6b34530')",
  "program = args[i+1:]",
  "if '--network' in args:",
  "  assert args[args.index('--network') + 1] == 'none' and args[args.index('--log-driver') + 1] == 'none'",
  "  assert '--mount' not in args and '-v' not in args and program[:2] == ['node', '-e']",
  "else:",
  "  assert args.count('--mount') == 1 and program[:2] == ['node', '/release/pq01/kyun/pq65-client.mjs']",
  "  mount = args[args.index('--mount') + 1]",
  "  assert mount.startswith('type=bind,src=') and mount.endswith(',dst=/release,readonly')",
  "  root = mount.split('src=',1)[1].split(',dst=',1)[0]",
  "  assert not any('publisher.pk8' in files for _, _, files in os.walk(root))",
  "  program[1] = root + '/pq01/kyun/pq65-client.mjs'",
  "  program[1:1] = ['--permission', '--allow-fs-read=' + root]",
  "os.execvp('node',program)",
].join('\n') + '\n';

async function installHarness(temp, env) {
  const bin = join(temp, 'bin');
  await mkdir(bin);
  await writeFile(join(bin, 'openssl'), '#!/bin/sh\nif [ "$1" = list ]; then exit 0; fi\nexec /usr/bin/openssl "$@"\n', { mode: 0o755 });
  await writeFile(join(bin, 'docker'), dockerHarness, { mode: 0o755 });
  return { ...env, PATH: bin + ':' + env.PATH };
}

test('offline Node fallback signs OpenSSL-compatible keys and preserves the same identity on an OS upgrade', async t => {
  const { temp, env } = await fixture(t);
  const fallback = await installHarness(temp, env);
  const old = await edIdentity(fallback);
  const pub = await signer(fallback, 'public');
  assert.equal(await signer(env, 'public'), pub);
  const migration = encode(['strata.kyun.rotate/2', ...domain, 'Ed25519', fingerprint(old), 'ML-DSA-65', fingerprint(pub)]);
  const receipt = encode(['strata.kyun.receipt/2', ...domain, 'ML-DSA-65', fingerprint(pub), 'PQ-01', verbs.get('PQ-01'), digest]);
  const inputs = [['migration-ed', old, migration], ['migration-pq', pub, migration], ['receipt', pub, receipt]];
  for (const [op, spki, message] of inputs) {
    const sig = await signer(fallback, op, ...(op === 'receipt' ? ['PQ-01', digest] : []));
    const [keyPath, msgPath, sigPath] = ['verify.spki','message','signature'].map(x => join(temp, x));
    for (const [path, bytes] of [[keyPath,Buffer.from(spki,'base64')],[msgPath,message],[sigPath,Buffer.from(sig,'base64')]]) await writeFile(path, bytes);
    await exec('openssl', ['pkeyutl','-verify','-rawin','-pubin','-inkey',keyPath,'-keyform','DER','-in',msgPath,'-sigfile',sigPath], { env });
  }
});

test('full runner migrates, signs locally confirmed jobs, supports key-retired retries and rejects bad listings', async t => {
  const { temp, env } = await fixture(t);
  const old = await edIdentity(env);
  const fake = join(temp, 'release');
  const scripts = join(fake, 'pq01/kyun');
  for (const path of [scripts, 'pq01/host', 'matches/first', 'matches/ops', 'engine']) await mkdir(path === scripts ? path : join(fake,path),{recursive:true});
  for (const path of ['pq65-key.sh','pq65.sh']) await copyFile(join(dir,path),join(scripts,path));
  for (const path of ['pq01/kyun-archive.json','pq01/kyun/publisher.json','engine/batch-contest.mjs']) await writeFile(join(fake,path),'{}');
  const fixtureModule = [
    "import {createPublicKey,createHash,verify} from 'node:crypto';",
    "import {readFileSync} from 'node:fs'; import assert from 'node:assert/strict';",
    "const [cmd,pub,...args]=process.argv.slice(2), hash=s=>createHash('sha256').update(Buffer.from(s,'base64')).digest('hex');",
    "const k=s=>createPublicKey({key:Buffer.from(s,'base64'),format:'der',type:'spki'}),d=JSON.parse(process.env.DOMAIN),verbs=new Map(JSON.parse(process.env.VERBS));",
    "const verifySig=(s,sig,x)=>assert.ok(verify(null,Buffer.from(JSON.stringify(x)),k(s),Buffer.from(sig,'base64')));",
    "assert.throws(()=>readFileSync(process.env.XDG_STATE_HOME+'/strataproof-kyun-ml-dsa-65/publisher.pk8'),e=>e.code==='ERR_ACCESS_DENIED');",
    "if(cmd==='enrolled')console.log(process.env.ENROLLED||'no');",
    "else if(cmd==='migrate'){const x=['strata.kyun.rotate/2',...d,'Ed25519',hash(process.env.OLD),'ML-DSA-65',hash(pub)];verifySig(process.env.OLD,args[0],x);verifySig(pub,args[1],x);console.log('migrated');}",
    "else if(cmd==='list'){if(process.env.BAD_LIST)console.log('PQ-02 '+process.env.DIGEST);else for(const id of verbs.keys())console.log(id+' '+process.env.DIGEST);}",
    "else if(cmd==='prepare')console.log(process.env.BAD_PREPARE?'error':args[1]);",
    "else if(cmd==='attest'){const [id,h,sig]=args;verifySig(pub,sig,['strata.kyun.receipt/2',...d,'ML-DSA-65',hash(pub),id,verbs.get(id),h]);console.log('ack '+id);}",
    "else throw Error(cmd);",
  ].join('\n');
  await writeFile(join(scripts,'pq65-client.mjs'),fixtureModule);
  const vars = { ...env, DOMAIN:JSON.stringify(domain), VERBS:JSON.stringify([...verbs]), DIGEST:digest, OLD:old };
  const shell = join(scripts,'pq65.sh');
  const first = await run(vars,shell);
  assert.match(first,/migrated/);
  for (const id of verbs.keys()) assert.ok(first.includes('ack '+id));
  await rm(join(env.XDG_STATE_HOME,'strataproof-pq01-isolated'),{recursive:true});
  const retry = { ...vars, ENROLLED:'yes' };
  assert.match(await run(retry,shell),/4 receipts/);
  await assert.rejects(run({ ...retry, BAD_LIST:'1' },shell),/Unknown problem/);
  await assert.rejects(run({ ...retry, BAD_PREPARE:'1' },shell),/Local replay did not confirm/);
  if (await exec('unshare',['-Ur','true']).then(()=>true,()=>false)) {
    const fallback = await installHarness(temp, retry);
    const runRoot = await exec('unshare',['-Ur','bash',shell],{env:fallback});
    assert.match(runRoot.stdout,/4 receipts/);
  }
});

test('shipped archive imports the real permission-restricted client and replays the photo packets', async t => {
  const { temp } = await fixture(t);
  const { buildKyunArchive } = await import('./pack.mjs');
  const projectRoot = join(dir,'../..');
  await buildKyunArchive(projectRoot,temp);
  await exec('tar',['-xzf',join(temp,'strata-pq01-kyun.tar.gz'),'-C',temp]);
  const entry = join(temp,'pq01/kyun/pq65-client.mjs');
  const permissions = ['--permission','--allow-fs-read='+temp];
  await assert.rejects(exec(process.execPath,[...permissions,entry,'invalid']),/Invalid operation or arguments/);
  const checkPhoto = [
    "import {readFile} from 'node:fs/promises';",
    "const {replayPhotos}=await import(process.argv[2]);",
    "console.log(await replayPhotos(await readFile(process.argv[3])));",
  ].join('\n');
  const result = await exec(process.execPath,[...permissions,'--input-type=module','-e',checkPhoto,'archive-test',entry,join(temp,'matches/first/result.json')]);
  assert.equal(result.stdout.trim(),'9');
});
