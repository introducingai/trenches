import { createHash, randomUUID } from 'node:crypto';
import { execFile, spawnSync } from 'node:child_process';
import { mkdir, open, readFile, readdir, realpath, rename, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as sleep } from 'node:timers/promises';
import { jobs } from './jobs.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const campaign = 'press-rights-pilot-v1';
const schema = 'strata.proof.fleet/1';
const maxAttempts = 3;
const parallelJobs = 2;
const shutdown = new AbortController();
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, () => shutdown.abort());
const workers = jobs.map(job => ({
  id: job.id, title: job.title, question:job.question, dependsOn: job.dependsOn,
  proposer: job.id + '-proposer', reviewer: job.id + '-verifier'
}));
function check(condition, reason) { if (!condition) throw new Error(reason); }
function sha(value) { return createHash('sha256').update(value).digest('hex'); }
function encode(value) { return JSON.stringify(value) + '\n'; }
const receiptName = digest => digest + '.json';
const digestValid = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);

function validateGraph() {
  const ids = new Set(jobs.map(job => job.id));
  check(ids.size === jobs.length && ids.size > 0, 'Each job needs a unique ID');
  const checked = new Set();
  function visit(id, stack) {
    check(ids.has(id), 'Missing dependency ' + id);
    check(!stack.has(id), 'Dependency cycle at ' + id);
    if (checked.has(id)) return;
    const job = jobs.find(row => row.id === id);
    check(/^[a-z0-9-]+$/.test(id) && Array.isArray(job.dependsOn), 'Invalid job ' + id);
    for (const dep of job.dependsOn) visit(dep, new Set([...stack, id]));
    checked.add(id);
  }
  for (const id of ids) visit(id, new Set());
}

// Pin the complete, shipped worker policy, including its fixture bytes. Generated
// state and HTTP reports must live outside the engine directory.
async function engineId() {
  const parts = [];
  async function inspect(dir) {
    for (const entry of (await readdir(dir, {withFileTypes:true})).sort((a,b) => a.name < b.name ? -1 : 1)) {
      const filename = path.join(dir, entry.name);
      if (entry.isDirectory() && entry.name === 'fixtures') await inspect(filename);
      if (entry.isFile() && ((dir === here && entry.name.endsWith('.mjs') && !entry.name.endsWith('.test.mjs')) || dir !== here)) {
        parts.push([path.relative(here, filename).split(path.sep).join('/'), sha(await readFile(filename))]);
      }
    }
  }
  await inspect(here);
  return sha(encode(parts));
}

async function atomicWrite(filename, contents) {
  const directory = path.dirname(filename);
  await mkdir(directory, {recursive:true});
  const temp = path.join(directory, '.' + path.basename(filename) + '.' + randomUUID() + '.tmp');
  const file = await open(temp, 'wx', 0o644);
  try { await file.writeFile(contents); await file.sync(); } finally { await file.close(); }
  await rename(temp, filename);
  const parent = await open(directory, 'r');
  try { await parent.sync(); } finally { await parent.close(); }
}

async function readOptional(filename) {
  try { return await readFile(filename); }
  catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}
function invoke(role, id, context, candidate) {
  const message = JSON.stringify({context,candidate});
  return new Promise((resolve,reject) => {
    const child = execFile(process.execPath, ['--max-old-space-size=96', path.join(here,'worker.mjs'),role,id], {
      cwd:here, env:{LANG:'C',TZ:'UTC'}, timeout:30000, killSignal:'SIGKILL', signal:shutdown.signal, maxBuffer:384 * 1024
    }, (error, stdout) => {
      if (error) return reject(new Error(id + ' ' + role + ' failed (' + (error.signal || error.code) + ')'));
      try { resolve(JSON.parse(stdout)); } catch { reject(new Error(id + ' returned invalid worker JSON')); }
    });
    child.stdin.on('error', () => {});
    child.stdin.end(message);
  });
}

function seedFor(engine, round, previous) {
  return sha(encode(['strata.proof.seed/1',campaign,engine,round,previous]));
}
function newRound(state) {
  const number = state.rounds.length + 1;
  const prior = state.rounds.at(-1);
  check(!prior || prior.status === 'sealed', 'Prior round is incomplete');
  const previous = prior ? prior.jobs.map(job => job.receipt.sha256) : [];
  return {
    number, previous, seed:seedFor(state.engine,number,previous), status:'running',
    jobs:workers.map(job => ({...job,attempts:0,status:'queued'}))
  };
}

function publicFeed(state) {
  return {
    schema, campaign, engine:state.engine, mode:'bounded deterministic workers',
    status:state.status, targetRounds:state.targetRounds, completedRounds:state.rounds.filter(r => r.status === 'sealed').length,
    updatedAt:state.updatedAt, jobs:workers,
    rounds:state.rounds.map(round => ({
      number:round.number,seed:round.seed,status:round.status,
      jobs:round.jobs.map(({id,title,status,proposer,reviewer,attempts,summary,receipt,sealedAt}) =>
        ({id,title,status,proposer,reviewer,attempts,summary,receipt,sealedAt}))
    }))
  };
}

async function publishArtifact(digest, local, pub) {
  check(digestValid(digest), 'Invalid stored receipt ID');
  const publicPath = path.join(pub,'receipts',receiptName(digest));
  const bytes = await readFile(path.join(local,'receipts',receiptName(digest)));
  check(sha(bytes) === digest, 'Private evidence hash mismatch');
  const existing = await readOptional(publicPath);
  if (!existing || !bytes.equals(existing)) await atomicWrite(publicPath,bytes);
  return JSON.parse(bytes);
}

async function checkpoint(state, local, pub) {
  state.updatedAt = new Date().toISOString();
  await atomicWrite(path.join(local,'journal.json'), encode(state));
  await atomicWrite(path.join(pub,'results.json'), encode(publicFeed(state)));
}

async function workOn(job, round, state, local) {
  const inputs = {};
  const deps = {};
  for (const id of job.dependsOn) {
    const record = round.jobs.find(row => row.id === id);
    const digest = record.receipt.sha256;
    const bytes = await readFile(path.join(local,'receipts',receiptName(digest)));
    check(sha(bytes) === digest, 'Dependency evidence changed');
    inputs[id] = JSON.parse(bytes).candidate;
    deps[id] = digest;
  }
  const context = {round:round.number, seed:round.seed, inputs};
  const candidate = await invoke('propose',job.id,context);
  const verdict = await invoke('verify',job.id,context,candidate);
  check(verdict?.ok === true && typeof verdict.summary === 'string' && verdict.summary.length <= 1000,
    'Reviewer rejected ' + job.id);
  const evidence = {
    schema:'strata.proof.receipt/1',campaign,engine:state.engine,round:round.number,previous:round.previous,seed:round.seed,
    job:job.id,proposer:job.proposer,reviewer:job.reviewer,dependencies:deps,candidate,verdict
  };
  const bytes = encode(evidence);
  const digest = sha(bytes);
  await atomicWrite(path.join(local,'receipts',receiptName(digest)),bytes);
  return {digest,summary:verdict.summary};
}

async function runRound(state, local, pub) {
  if (!state.rounds.length || state.rounds.at(-1).status === 'sealed') state.rounds.push(newRound(state));
  const round = state.rounds.at(-1);
  state.status = round.status = 'running';
  await checkpoint(state,local,pub);
  while (round.jobs.some(job => job.status !== 'sealed')) {
    shutdown.signal.throwIfAborted();
    const ready = round.jobs.filter(job => job.status !== 'sealed' && job.attempts < maxAttempts &&
      job.dependsOn.every(id => round.jobs.find(row => row.id === id).status === 'sealed')).slice(0,parallelJobs);
    if (!ready.length) {
      for (const job of round.jobs) if (job.status !== 'sealed' && job.attempts >= maxAttempts) job.status = 'failed';
      state.status = round.status = 'failed';
      await checkpoint(state,local,pub);
      throw new Error('Round ' + round.number + ' stopped after the attempt budget; inspect the runner log.');
    }
    for (const job of ready) { job.status = 'running'; job.attempts++; }
    await checkpoint(state,local,pub);
    const results = await Promise.allSettled(ready.map(job => workOn(job,round,state,local)));
    if (shutdown.signal.aborted) {
      for (const job of ready) { job.status = 'queued'; job.attempts--; }
      await checkpoint(state,local,pub);
      shutdown.signal.throwIfAborted();
    }
    for (const [i,result] of results.entries()) {
      const job = ready[i];
      if (result.status === 'rejected') {
        console.error('Round ' + round.number + ', ' + job.id + ', attempt ' + job.attempts + ': ' + result.reason.message);
        job.status = job.attempts < maxAttempts ? 'queued' : 'failed';
        continue;
      }
      const {digest,summary} = result.value;
      await publishArtifact(digest,local,pub);
      Object.assign(job,{status:'sealed',summary,sealedAt:new Date().toISOString(),
        receipt:{sha256:digest,path:'receipts/'+receiptName(digest)}});
    }
    await checkpoint(state,local,pub);
  }
  round.status = 'sealed';
  state.status = state.rounds.length === state.targetRounds ? 'complete' : 'running';
  await checkpoint(state,local,pub);
  console.log('Sealed round ' + round.number + ' with ' + round.jobs.length + ' checked receipts.');
}

function options(args) {
  const opts = {state:'data',public:'public',rounds:3,'interval-seconds':3600};
  for (let i=0; i < args.length; i+=2) {
    const key = args[i].slice(2);
    check(args[i].startsWith('--') && Object.hasOwn(opts,key) && args[i+1] && !args[i+1].startsWith('--'), 'Invalid runner arguments');
    opts[key] = args[i+1];
  }
  for (const [key,min,max] of [['rounds',1,64],['interval-seconds',1,86400]]) {
    opts[key] = Number(opts[key]);
    check(Number.isSafeInteger(opts[key]) && opts[key] >= min && opts[key] <= max, 'Out-of-range --' + key);
  }
  return opts;
}
function descends(parent,child) { return child === parent || child.startsWith(parent + path.sep); }

async function run(command, args) {
  const opts = options(args);
  for (const dir of [opts.state,opts.public]) await mkdir(dir,{recursive:true});
  const [local,pub] = await Promise.all([realpath(opts.state),realpath(opts.public)]);
  check(!descends(local,pub) && !descends(pub,local), 'State and public directories must be separate');
  check(!descends(here,local) && !descends(here,pub), 'Keep generated output outside the engine');
  const lock = await open(path.join(local,'writer.lock'),'a',0o600);
  try {
    // flock inherits the same open file description and leaves the lock held by
    // this process. The kernel releases it even if the runner dies mid-round.
    const claim = spawnSync('flock',['-n','-E','75','3'],{stdio:['ignore','ignore','inherit',lock.fd]});
    check(!claim.error, 'The scheduler requires util-linux flock');
    check(claim.status === 0, 'Another writer holds the campaign lock, or locking is unavailable');
    const engine = await engineId();
    const prior = await readOptional(path.join(local,'journal.json'));
    const state = prior ? JSON.parse(prior) : {
      schema,campaign,engine,targetRounds:opts.rounds,rounds:[],status:'running'
    };
    check(state.schema === schema && state.engine === engine && state.campaign === campaign,
      'Stored campaign belongs to a different engine revision; use the matching engine or a fresh state directory');
    check(opts.rounds >= state.targetRounds, 'Target cannot decrease for an existing campaign');
    const extending = opts.rounds > state.targetRounds;
    state.targetRounds = opts.rounds;
    for (const round of state.rounds) {
      for (const job of round.jobs) if (job.receipt) await publishArtifact(job.receipt.sha256,local,pub);
    }
    if (state.rounds.filter(r => r.status === 'sealed').length === opts.rounds) {
      const expected = encode(publicFeed(state));
      const existing = await readOptional(path.join(pub,'results.json'));
      if (!existing || existing.toString() !== expected) await atomicWrite(path.join(pub,'results.json'),expected);
      console.log('Campaign already complete.'); return;
    }
    if (command === 'watch' && opts['interval-seconds'] < 60) throw new Error('Watch interval must be at least 60 seconds');
    if (extending) {
      state.status = 'running';
      await checkpoint(state,local,pub);
    }
    while (state.rounds.filter(r => r.status === 'sealed').length < opts.rounds) {
      if (command === 'watch' && state.rounds.at(-1)?.status === 'sealed') {
        const last = state.rounds.at(-1);
        const finished = Math.max(...last.jobs.map(job => Date.parse(job.sealedAt)));
        const left = Math.max(0, finished + opts['interval-seconds']*1000 - Date.now());
        if (left) await sleep(left,undefined,{signal:shutdown.signal});
      }
      await runRound(state,local,pub);
    }
  } finally { await lock.close(); }
}

async function replay(filename) {
  const engine = await engineId();
  const directory = path.dirname(path.resolve(filename));
  const memo = new Map();
  const visited = new Set();
  async function read(digest,active = new Set()) {
    if (memo.has(digest)) return memo.get(digest);
    check(digestValid(digest) && !active.has(digest), 'Invalid or cyclic receipt reference');
    visited.add(digest);
    check(visited.size <= 64 * jobs.length, 'Replay exceeds campaign budget');
    const file = path.join(directory,receiptName(digest));
    check((await stat(file)).size < 1024*1024, 'Receipt exceeds size budget');
    const bytes = await readFile(file);
    check(sha(bytes) === digest, 'Receipt hash mismatch');
    const receipt = JSON.parse(bytes);
    const job = workers.find(row => row.id === receipt.job);
    check(receipt.schema === 'strata.proof.receipt/1' && receipt.campaign === campaign &&
      receipt.engine === engine && job && receipt.proposer === job.proposer && receipt.reviewer === job.reviewer,
      'Receipt policy differs from the installed engine');
    check(Number.isSafeInteger(receipt.round) && receipt.round >= 1 && receipt.round <= 64 &&
      Array.isArray(receipt.previous) && receipt.previous.length === (receipt.round === 1 ? 0 : jobs.length) &&
      receipt.previous.every(digestValid) && receipt.seed === seedFor(engine,receipt.round,receipt.previous),
      'Round seed commitment mismatch');
    check(JSON.stringify(Object.keys(receipt.dependencies).sort()) === JSON.stringify([...job.dependsOn].sort()),
      'Unexpected dependency set');
    const parents = new Set([...active,digest]);
    let previousSeed;
    for (const [i,previousHash] of receipt.previous.entries()) {
      const prior = await read(previousHash,parents);
      check(prior.job === workers[i].id && prior.round === receipt.round - 1 &&
        (!previousSeed || prior.seed === previousSeed), 'Previous round commitment mismatch');
      previousSeed = prior.seed;
    }
    const inputs = {};
    for (const id of job.dependsOn) {
      const dep = await read(receipt.dependencies[id],parents);
      check(dep.job === id && dep.seed === receipt.seed && dep.round === receipt.round, 'Wrong dependency context');
      inputs[id] = dep.candidate;
    }
    const verdict = await invoke('verify',job.id,{round:receipt.round,seed:receipt.seed,inputs},receipt.candidate);
    check(verdict.ok === true && encode(verdict) === encode(receipt.verdict), 'Independent replay did not reproduce verdict');
    memo.set(digest,receipt);
    return receipt;
  }
  const base = path.basename(filename);
  check(/^[a-f0-9]{64}\.json$/.test(base), 'Replay expects the original SHA-256 receipt filename');
  const receipt = await read(base.slice(0,64));
  console.log('Replayed ' + receipt.job + ' for round ' + receipt.round + ' (' + memo.size + ' verified receipt(s)).');
}

try {
  validateGraph();
  const [command,...args] = process.argv.slice(2);
  if (['run','watch'].includes(command)) await run(command,args);
  else if (command === 'replay' && args.length === 1) await replay(args[0]);
  else throw new Error('Usage: runner.mjs run|watch [--rounds N --interval-seconds S --state DIR --public DIR] | replay RECEIPT');
} catch (error) {
  console.error(error.message);
  process.exitCode = shutdown.signal.aborted ? 0 : 1;
}
