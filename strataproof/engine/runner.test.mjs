import test from 'node:test';
import assert from 'node:assert/strict';
import {spawn,spawnSync} from 'node:child_process';
import {copyFile,mkdir,mkdtemp,readFile,writeFile,rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {setTimeout as sleep} from 'node:timers/promises';

const source = path.dirname(fileURLToPath(import.meta.url));
const simpleJobs = `
export const jobs = [
 {id:'a',title:'First',dependsOn:[]}, {id:'b',title:'Second',dependsOn:['a']}
];
export function propose(id, context) {
 return {job:id,seed:context.seed,round:context.round,earlier:Object.keys(context.inputs)};
}
export function verify(id, context, candidate) {
 const ok = candidate.job === id && candidate.seed === context.seed && candidate.round === context.round &&
   candidate.earlier.join() === (id === 'a' ? '' : 'a');
 return {ok,summary:'Checked ' + id};
}`;

async function setup(t,jobs=simpleJobs) {
  const root = await mkdtemp(path.join(os.tmpdir(),'strataproof-test-'));
  t.after(() => rm(root,{recursive:true,force:true}));
  const dir = path.join(root,'engine');
  const pub = path.join(root,'public');
  const local = path.join(root,'state');
  await mkdir(dir);
  for (const name of ['worker.mjs','runner.mjs']) await copyFile(path.join(source,name),path.join(dir,name));
  await writeFile(path.join(dir,'jobs.mjs'),jobs);
  const runner = path.join(dir,'runner.mjs');
  function args(n) { return [runner,'run','--state',local,'--public',pub,'--rounds',String(n)]; }
  function invoke(parameters) { return spawnSync(process.execPath,parameters,{encoding:'utf8',timeout:10000}); }
  function run(n) { return invoke(args(n)); }
  function check(n) { const result=run(n); assert.equal(result.status,0,result.stderr); }
  async function feed() { return JSON.parse(await readFile(path.join(pub,'results.json'))); }
  return {root,pub,local,runner,args,invoke,run,check,feed};
}

test('sealed graph replays offline, keeps its data on repeat, and extends with a new seed', async t => {
  const h = await setup(t);
  h.check(2);
  const first = await h.feed();
  assert.equal(first.completedRounds,2);
  assert.notEqual(first.rounds[0].seed,first.rounds[1].seed);
  const target = path.join(h.pub,first.rounds[1].jobs[1].receipt.path);
  const replay = h.invoke([h.runner,'replay',target]);
  assert.equal(replay.status,0,replay.stderr);
  assert.match(replay.stdout,/4 verified receipt\(s\)/);
  h.check(2);
  assert.deepEqual(await h.feed(),first);
  const firstEvidence = path.join(h.pub,first.rounds[0].jobs[0].receipt.path);
  await writeFile(firstEvidence,'{}\n');
  assert.match(h.invoke([h.runner,'replay',target]).stderr,/hash mismatch/);
  await rm(path.join(h.pub,'results.json'));
  h.check(2);
  assert.deepEqual(await h.feed(),first);
  assert.equal(h.invoke([h.runner,'replay',target]).status,0);
  h.check(3);
  const extended = await h.feed();
  assert.deepEqual(extended.rounds.slice(0,2),first.rounds);
  assert.equal(extended.status,'complete');
  assert.equal(extended.rounds[2].number,3);
  assert.equal(h.run(2).status,1);
});

test('review failure exhausts the finite budget and cannot seal dependent work',async t => {
  const h = await setup(t,simpleJobs.replace('return {ok,summary:', 'return {ok:false,summary:'));
  assert.equal(h.run(2).status,1);
  const feed = await h.feed();
  assert.equal(feed.completedRounds,0);
  assert.equal(feed.status,'failed');
  assert.equal(feed.rounds[0].jobs[0].attempts,3);
  assert.equal(feed.rounds[0].jobs[0].receipt,undefined);
  assert.equal(feed.rounds[0].jobs[1].attempts,0);
  assert.equal(h.run(2).status,1);
  assert.equal((await h.feed()).rounds[0].jobs[0].attempts,3);
});

test('concurrent writers are excluded and a clean interruption can resume',async t => {
  const slow = simpleJobs.replace('export function propose(id, context) {',
    'export async function propose(id, context) { await new Promise(resolve => setTimeout(resolve,350));');
  const h = await setup(t,slow);
  const child = spawn(process.execPath,h.args(1),{stdio:'ignore'});
  const exited = new Promise(resolve => child.once('exit',resolve));
  let busy = false;
  for (let i=0;i<100 && !busy;i++) {
    try { busy = (await h.feed()).rounds[0]?.jobs[0].status === 'running'; }
    catch (err) { if (err.code !== 'ENOENT') throw err; }
    if (!busy) await sleep(20);
  }
  assert.ok(busy);
  const second = h.run(1);
  assert.equal(second.status,1);
  assert.match(second.stderr,/writer/);
  child.kill('SIGTERM');
  assert.equal(await exited,0);
  h.check(1);
  const feed = await h.feed();
  assert.equal(feed.completedRounds,1);
  assert.equal(feed.rounds[0].jobs[0].attempts,1);
});

test('a changed verifier cannot extend old state, and budgets are enforced',async t => {
  const h = await setup(t);
  h.check(1);
  await writeFile(path.join(h.root,'engine','jobs.mjs'),simpleJobs+'\n// different checker revision\n');
  assert.match(h.run(2).stderr,/different engine revision/);
  assert.equal(h.run(65).status,1);
  assert.equal(h.run(0).status,1);
});

test('watch schedules the next round from persisted completion time, including after restart',async t => {
  const h = await setup(t);
  h.check(1);
  const args=[h.runner,'watch','--state',h.local,'--public',h.pub,'--rounds','2','--interval-seconds','60'];
  const child=spawn(process.execPath,args,{stdio:'ignore'});
  const exited=new Promise(resolve=>child.once('exit',resolve));
  let waiting=false;
  for (let i=0;i<100 && !waiting;i++) {
    const feed=await h.feed();
    waiting=feed.targetRounds===2 && feed.status==='running' && feed.rounds.length===1;
    if (!waiting) await sleep(15);
  }
  assert.ok(waiting,'Watch should record extension before it waits');
  child.kill('SIGTERM');
  assert.equal(await exited,0);
  // Advance the durable test clock by aging the completed round's wall times.
  // Timestamps belong to lifecycle bookkeeping and are outside hashed evidence.
  const file=path.join(h.local,'journal.json');
  const journal=JSON.parse(await readFile(file));
  for (const job of journal.rounds[0].jobs) job.sealedAt=new Date(Date.now()-65000).toISOString();
  await writeFile(file,JSON.stringify(journal));
  const result=h.invoke(args);
  assert.equal(result.status,0,result.stderr);
  assert.equal((await h.feed()).completedRounds,2);
});
