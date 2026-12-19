// Public, stateless preflight for the finite press scheduling challenge.
const ENTRY_MAX_BYTES = 32 * 1024;
const idPattern = /^[a-z][a-z0-9-]{0,39}$/;

function reply(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      ...extra
    }
  });
}

class EntryError extends Error {
  constructor(message, status = 422) {
    super(message);
    this.status = status;
  }
}

function requireEntry(condition, message) {
  if (!condition) throw new EntryError(message);
}

function fields(value, names) {
  return value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}

function info(challenge) {
  const {problem, commissionHash} = challenge;
  return {
    schema: 'strata.proof.work/1',
    job: 'batch-scheduling',
    commissionHash,
    problem,
    objective: 'Issue every impression in the fewest authorizations. Prerequisites must finish in an earlier call.',
    rules: [
      'A delegation uses one call and creates its recipient branch with the delegated allowance.',
      'A batch contains ready impressions from a single branch, within its allowance and batch limit.',
      'Perform every listed action exactly once. Finish with the edition issued and all allowances exhausted.'
    ],
    submit: {
      method: 'POST',
      path: '/api/check',
      mediaType: 'application/json',
      maxBytes: ENTRY_MAX_BYTES,
      maxEntries: 8,
      candidateFields: ['job','round','seed','commissionHash','entries'],
      entryFields: ['solver','schedule'],
      schedule: 'An ordered array of batches. Each batch is a nonempty array of task IDs from this problem.',
      solver: 'Use a unique lowercase label, up to 40 ASCII letters, digits or hyphens, beginning with a letter.',
      exampleCommand: 'node engine/batch-contest.mjs solve ' + problem.round + ' ' + problem.seed
    },
    participation: 'Stateless preflight. Save the response to replay or submit a contribution for project review. The checker awards no tokens.'
  };
}

async function readCandidate(request) {
  const type = (request.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new EntryError('Send an application/json candidate.', 415);
  if (Number(request.headers.get('Content-Length') || 0) > ENTRY_MAX_BYTES) {
    throw new EntryError('The entry exceeds 32 KiB.', 413);
  }
  const reader = request.body?.getReader();
  if (!reader) throw new EntryError('Provide a JSON candidate.', 400);
  const chunks = [];
  let length = 0;
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > ENTRY_MAX_BYTES) {
        await reader.cancel();
        throw new EntryError('The entry exceeds 32 KiB.', 413);
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  try {
    return JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
  } catch {
    throw new EntryError('Malformed UTF-8 JSON.', 400);
  }
}

// The independent optimum is compiled from the pinned fleet checker. At request
// time the endpoint only replays finite, named actions against the commission.
function evaluateSchedule(problem, schedule) {
  const tasks = new Map(problem.tasks.map(task => [task.id, task]));
  const completed = new Set();
  const balances = new Map([['host', problem.editionCap]]);
  let issued = 0;
  requireEntry(Array.isArray(schedule) && schedule.length >= 1 && schedule.length <= tasks.size, 'Invalid schedule length.');
  for (const [index, batch] of schedule.entries()) {
    const prefix = 'Call ' + (index + 1) + ' ';
    requireEntry(Array.isArray(batch) && batch.length >= 1 && batch.length <= tasks.size, prefix + 'has invalid size.');
    const unique = new Set(batch);
    requireEntry(unique.size === batch.length, prefix + 'repeats an action.');
    const actions = batch.map(id => tasks.get(id));
    requireEntry(actions.every(action => action && !completed.has(action.id)), prefix + 'contains an unknown or completed action.');
    requireEntry(actions.every(action => action.after.every(dep => completed.has(dep))), prefix + 'has an unmet prerequisite.');
    const first = actions[0];
    requireEntry(balances.has(first.branch), prefix + 'uses an unopened branch.');
    const available = balances.get(first.branch);
    if (first.kind === 'delegate') {
      requireEntry(actions.length === 1 && !balances.has(first.recipient) && first.quantity <= available,
        prefix + 'is an invalid delegation.');
      balances.set(first.branch, available - first.quantity);
      balances.set(first.recipient, first.quantity);
    } else {
      requireEntry(actions.every(action => action.kind === 'issue' && action.branch === first.branch) &&
        actions.length <= available && actions.length <= problem.batchLimits[first.branch],
        prefix + 'exceeds its branch allowance or batch rules.');
      balances.set(first.branch, available - actions.length);
      issued += actions.length;
    }
    for (const action of actions) completed.add(action.id);
  }
  requireEntry(completed.size === tasks.size && issued === problem.editionCap && [...balances.values()].every(b => b === 0),
    'The schedule does not complete the edition.');
  return schedule.length;
}

async function adjudicate(input, challenge) {
  const {problem, commissionHash, optimum} = challenge;
  requireEntry(fields(input,['job','round','seed','commissionHash','entries']), 'Unexpected candidate fields.');
  requireEntry(input.job === 'batch-scheduling' && input.round === problem.round && input.seed === problem.seed &&
    input.commissionHash === commissionHash, 'Candidate belongs to another challenge.');
  requireEntry(Array.isArray(input.entries) && input.entries.length >= 1 && input.entries.length <= 8, 'Submit one to eight entries.');
  const labels = new Set();
  const scores = [];
  const entries = input.entries.map(entry => {
    requireEntry(fields(entry,['solver','schedule']) && typeof entry.solver === 'string' &&
      idPattern.test(entry.solver) && !labels.has(entry.solver), 'Invalid or repeated solver label.');
    labels.add(entry.solver);
    const calls = evaluateSchedule(problem,entry.schedule);
    if (calls < optimum) throw new Error('A feasible schedule contradicts the pinned certificate.');
    scores.push({solver:entry.solver,calls,optimal:calls === optimum});
    return {solver:entry.solver,schedule:entry.schedule};
  });
  const candidate = {job:input.job,round:input.round,seed:input.seed,commissionHash,entries};
  const receipt = {
    schema:'strata.proof.preflight/1', candidate,
    verdict:{qualification:scores.some(r => r.optimal) ? 'optimal' : 'feasible', minimumCalls:optimum, entries:scores}
  };
  const bytes = new TextEncoder().encode(JSON.stringify(receipt));
  const digest = await crypto.subtle.digest('SHA-256',bytes);
  return {receipt, sha256:Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2,'0')).join(''),
    encoding:'SHA-256 of UTF-8 JSON.stringify(receipt), with response key order and no trailing newline.'};
}

export async function handleChallenge(request, challenge) {
  const {pathname} = new URL(request.url);
  if (pathname !== '/api/work' && pathname !== '/api/check') return null;
  const method = pathname === '/api/work' ? 'GET' : 'POST';
  if (request.method === 'OPTIONS') return new Response(null, {status:204,headers:{
    'Allow':method + ', OPTIONS','Access-Control-Allow-Origin':'*',
    'Access-Control-Allow-Methods':method + ', OPTIONS','Access-Control-Allow-Headers':'Content-Type'
  }});
  if (request.method !== method) return reply({error:'Use ' + method + ' for this endpoint.'},405,{Allow:method + ', OPTIONS'});
  if (!challenge?.problem || typeof challenge.commissionHash !== 'string' || !Number.isSafeInteger(challenge.optimum) ||
      challenge.optimum < 1) return reply({error:'There is no available challenge.'},503);
  if (method === 'GET') return reply(info(challenge),200,{'Cache-Control':'public, max-age=60'});
  try {
    return reply(await adjudicate(await readCandidate(request),challenge));
  } catch (error) {
    if (error instanceof EntryError) return reply({error:error.message},error.status);
    return reply({error:'The checker could not verify the published commission.'},500);
  }
}
