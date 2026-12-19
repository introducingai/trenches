// One model authorization pays for one delegation or a same-branch batch of
// ready impressions. Counts describe proposed unsigned plans, not EVM charges.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

export const batchJob = {
  id: 'batch-scheduling',
  title: 'Schedule the press',
  dependsOn: ['edition-conservation', 'settlement-baseline'],
  question: 'What is the fewest signed calls that can issue this edition while respecting its dependencies and batch limits?'
};
const branches = ['host', 'studio', 'guest'];
const strategies = ['largest-ready-batch', 'shortest-path'];
const digest = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const exactFields = (obj, names) => obj !== null && typeof obj === 'object' && !Array.isArray(obj) &&
  Object.keys(obj).length === names.length && names.every(k => Object.hasOwn(obj,k));

export function commissionFor({round, seed}) {
  if (!Number.isSafeInteger(round) || round < 1 || typeof seed !== 'string' || !/^[0-9a-f]{64}$/.test(seed)) {
    throw Error('Expected a positive round number and a 64-character lowercase hex seed');
  }
  const entropy = createHash('sha256').update('strataproof/batch/v1/' + round + '/' + seed).digest();
  let cursor = 0;
  const pick = max => entropy[cursor++ % entropy.length] % max;
  const quantities = round === 1 ? [5, 2, 1] : [3 + pick(2), 2 + pick(2), 2 + pick(2)];
  const limits = round === 1 ? [5, 2, 1] : [2 + pick(2), 2, 1 + pick(2)];
  const [host, studio, guest] = quantities;
  const tasks = [
    {id:'to-studio', kind:'delegate', branch:'host', recipient:'studio', quantity:studio + guest, after:[]},
    {id:'to-guest', kind:'delegate', branch:'studio', recipient:'guest', quantity:guest, after:['to-studio']}
  ];
  const impressions = branches.flatMap((branch, i) => Array.from({length:quantities[i]}, (_, j) => ({
    id: branch + '-' + (j + 1), kind:'issue', branch,
    after: i === 0 ? [] : [i === 1 ? 'to-studio' : 'to-guest']
  })));
  if (round > 1) {
    // Edges follow a seeded permutation, so each commission is feasible. A
    // prerequisite must complete in an earlier call, including within a branch.
    const order = [...impressions];
    for (let i = order.length - 1; i > 0; --i) {
      const j = pick(i + 1);
      [order[i], order[j]] = [order[j], order[i]];
    }
    for (let i = 1; i < order.length; ++i) {
      const previous = order.slice(0,i).filter(x => x.branch !== order[i].branch);
      if (previous.length && (i % 2 === 0 || pick(3) !== 0)) {
        order[i].after.push(previous[pick(previous.length)].id);
      }
      if (i > 2 && pick(3) === 0 && !order[i].after.includes(order[i-1].id)) {
        order[i].after.push(order[i-1].id);
      }
    }
  }
  return {
    model:'strata.press.batch/v1', round, seed, editionCap:host + studio + guest,
    batchLimits:Object.fromEntries(branches.map((b, i) => [b,limits[i]])), tasks:[...tasks,...impressions]
  };
}

function indexTasks(problem) {
  const ids = problem.tasks.map(t => t.id);
  return problem.tasks.map((t, i) => ({
    ...t, bit:1 << i, prior:t.after.reduce((mask, id) => mask | (1 << ids.indexOf(id)), 0)
  }));
}

function subsets(items, limit) {
  const batches = [];
  function extend(offset, group) {
    if (group.length) batches.push(group);
    if (group.length === limit) return;
    for (let i = offset; i < items.length; ++i) extend(i + 1, [...group, items[i]]);
  }
  extend(0,[]);
  return batches;
}

function readyBatches(problem, indexed, state) {
  const groups = new Map();
  const options = [];
  for (const task of indexed) {
    if ((task.bit & state) || (task.prior & state) !== task.prior) continue;
    if (task.kind === 'delegate') { options.push([task]); continue; }
    if (!groups.has(task.branch)) groups.set(task.branch, []);
    groups.get(task.branch).push(task);
  }
  for (const [branch, tasks] of groups) options.push(...subsets(tasks,problem.batchLimits[branch]));
  // Sorting also gives stable, reproducible choices at equal cost.
  return options.sort((a,b) => b.length - a.length || a[0].bit - b[0].bit);
}
const step = (state, batch) => batch.reduce((s,t) => s | t.bit, state);

function searchPlans(problem) {
  const indexed = indexTasks(problem);
  const full = (1 << indexed.length) - 1;
  const greedy = [];
  let state = 0;
  while (state !== full) {
    const batch = readyBatches(problem,indexed,state)[0];
    greedy.push(batch.map(t => t.id));
    state = step(state,batch);
  }
  const previous = new Map([[0,null]]);
  const queue = [0];
  for (let i = 0; i < queue.length && !previous.has(full); ++i) {
    for (const batch of readyBatches(problem,indexed,queue[i])) {
      const next = step(queue[i], batch);
      if (previous.has(next)) continue;
      previous.set(next, {state:queue[i], ids:batch.map(t => t.id)});
      queue.push(next);
    }
  }
  const shortest = [];
  for (let trace = previous.get(full); trace; trace = previous.get(trace.state)) shortest.push(trace.ids);
  shortest.reverse();
  return [greedy, shortest];
}

// The reviewer independently visits predecessor sets. A batch can end a
// prefix only if all its prerequisites belong to that prefix minus the batch.
function certifyMinimum(problem) {
  const tasks = problem.tasks;
  const full = (1 << tasks.length) - 1;
  const masks = tasks.map(t => t.after.reduce((out,id) => out | 1 << tasks.findIndex(x => x.id === id), 0));
  const finals = [];
  for (let bits = 1; bits <= full; ++bits) {
    const selected = tasks.filter((_, i) => bits & (1 << i));
    const first = selected[0];
    if (selected.length > 1 && (selected.length > problem.batchLimits[first.branch] ||
        selected.some(t => t.kind !== 'issue' || t.branch !== first.branch))) continue;
    let required = 0;
    for (let i = 0; i < tasks.length; ++i) if (bits & 1 << i) required |= masks[i];
    if (!(bits & required)) finals.push({bits,required});
  }
  const costs = new Uint16Array(full + 1);
  costs.fill(65535);
  costs[0] = 0;
  for (let prefix = 1; prefix <= full; ++prefix) {
    for (const {bits,required} of finals) {
      if ((prefix & bits) !== bits || (prefix & required) !== required) continue;
      costs[prefix] = Math.min(costs[prefix], costs[prefix ^ bits] + 1);
    }
  }
  return costs[full];
}

// Replay the supplied batch IDs using actual modeled balances and branch
// creation. Dependencies use the state before each batch, never in-batch order.
export function checkPlan(problem, plan) {
  const pending = new Map(problem.tasks.map(t => [t.id,t]));
  const done = new Set();
  const balance = new Map([['host', problem.editionCap]]);
  let issued = 0;
  if (!Array.isArray(plan) || !plan.length || plan.length > pending.size) throw Error('Invalid schedule length');
  for (const group of plan) {
    if (!Array.isArray(group) || !group.length || group.length > problem.tasks.length || new Set(group).size !== group.length) {
      throw Error('Invalid or duplicated action in batch');
    }
    const actions = group.map(id => pending.get(id));
    if (actions.some(a => !a || a.after.some(id => !done.has(id)))) throw Error('Unknown, repeated or premature action');
    const first = actions[0];
    const b = first.branch;
    if (!balance.has(b)) throw Error('Unopened branch');
    if (first.kind === 'delegate') {
      if (actions.length !== 1 || balance.has(first.recipient) || first.quantity > balance.get(b)) throw Error('Invalid delegation');
      balance.set(b, balance.get(b) - first.quantity);
      balance.set(first.recipient, first.quantity);
    } else {
      if (actions.length > problem.batchLimits[b] || actions.length > balance.get(b) ||
          actions.some(t => t.branch !== b || t.kind !== 'issue')) throw Error('Mixed or oversized batch');
      balance.set(b, balance.get(b) - actions.length);
      issued += actions.length;
    }
    for (const id of group) { pending.delete(id); done.add(id); }
  }
  if (pending.size || issued !== problem.editionCap || [...balance.values()].some(n => n !== 0)) throw Error('Incomplete edition');
  return plan.length;
}

export function proposeBatch(context) {
  const problem = commissionFor(context);
  const plans = searchPlans(problem);
  return {
    job:batchJob.id, round:context.round, seed:context.seed, commissionHash:digest(problem),
    entries:plans.map((schedule,i) => ({solver:strategies[i],schedule}))
  };
}

export function verifyBatch(context,candidate) {
  try {
    const problem = commissionFor(context);
    if (!exactFields(candidate,['job','round','seed','commissionHash','entries'])) throw Error('Unexpected submission fields');
    if (candidate.job !== batchJob.id || candidate.round !== context.round || candidate.seed !== context.seed ||
        candidate.commissionHash !== digest(problem)) throw Error('Submission belongs to another commission');
    const entries = candidate.entries;
    if (!Array.isArray(entries) || !entries.length || entries.length > 8) throw Error('Expected one to eight entries');
    const seen = new Set();
    const results = entries.map(entry => {
      if (!exactFields(entry,['solver','schedule']) || typeof entry.solver !== 'string' || !/^[a-z][a-z0-9-]{0,39}$/.test(entry.solver) ||
          seen.has(entry.solver)) throw Error('Invalid or repeated solver label');
      seen.add(entry.solver);
      return {solver:entry.solver, calls:checkPlan(problem,entry.schedule)};
    });
    const optimum = certifyMinimum(problem);
    const winning = results.filter(row => row.calls === optimum);
    if (!winning.length) throw Error('No submitted schedule attains the independently computed minimum of ' + optimum);
    return {
      ok:true, summary:optimum + ' modeled authorizations for ' + problem.editionCap + ' impressions and two delegations; ' +
        problem.tasks.length + ' calls if each action were signed separately.',
      evidence:{
        optimum, unbatched:problem.tasks.length, impressions:problem.editionCap, delegations:2,
        entries:results, optimalSolvers:winning.map(s => s.solver),
        certificate:'Exhaustive minimum over predecessor subsets. Same-branch issues may share one authorization only when all are ready and fit its batch limit.',
        scope:'Unsigned dependency-constrained scheduling model. Gas savings and on-chain execution are unmeasured.'
      }
    };
  } catch (err) { return {ok:false,summary:err.message}; }
}

async function cli() {
  const [cmd, round, seed, file] = process.argv.slice(2);
  const ctx = {round:Number(round),seed};
  if (cmd === 'problem') return commissionFor(ctx);
  if (cmd === 'solve') return proposeBatch(ctx);
  if (cmd === 'verify' && file) {
    const verdict = verifyBatch(ctx,JSON.parse(await readFile(file,'utf8')));
    if (!verdict.ok) process.exitCode = 1;
    return verdict;
  }
  throw Error('Usage: node batch-contest.mjs problem|solve ROUND SEED_HEX or verify ROUND SEED_HEX ENTRY.json');
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  cli().then(out => console.log(JSON.stringify(out,null,2))).catch(e => {console.error(e.message); process.exitCode = 1;});
}
