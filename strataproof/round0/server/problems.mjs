// This namespace belongs solely to public research briefs. Relay keys and evidence live elsewhere.
const INDEX = 'proof/problems/v1/index.json';
const archiveKey = id => 'proof/problems/v1/brief/' + id + '.json';
const FIELDS = ['title', 'question', 'technical', 'creative', 'baseline', 'fixture', 'acceptance'];
const MAX_BODY = 16000;
const LIMIT = 50;
const encoder = new TextEncoder();
const decoder = new TextDecoder('utf-8', {fatal: true});

class RequestError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function response(value, status = 200, extra = {}) {
  return new Response(JSON.stringify(value), {status, headers: {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    ...extra
  }});
}

async function readBody(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestError(415, 'Send a JSON work brief.');
  }
  if (Number(request.headers.get('content-length')) > MAX_BODY) throw new RequestError(413, 'The work brief exceeds 16,000 bytes.');
  if (!request.body) throw new RequestError(400, 'A JSON work brief is required.');
  const reader = request.body.getReader();
  let count = 0;
  const chunks = [];
  try {
    while (true) {
      const {value, done} = await reader.read();
      if (done) break;
      count += value.byteLength;
      if (count > MAX_BODY) {
        await reader.cancel();
        throw new RequestError(413, 'The work brief exceeds 16,000 bytes.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(count);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  try { return JSON.parse(decoder.decode(bytes)); }
  catch { throw new RequestError(400, 'Send a valid UTF-8 JSON work brief.'); }
}

function validate(raw) {
  if (!raw || Array.isArray(raw) || typeof raw !== 'object' ||
      raw.publish !== true || Object.keys(raw).length !== FIELDS.length + 1 ||
      !FIELDS.every(name => Object.hasOwn(raw, name))) {
    throw new RequestError(400, 'Include the seven research fields and confirm public sharing.');
  }
  const fields = {};
  for (const name of FIELDS) {
    const value = typeof raw[name] === 'string' ? raw[name].normalize('NFC').replace(/\r\n?/g, '\n').trim() : '';
    const size = Array.from(value).length;
    const min = name === 'title' ? 8 : 12;
    const max = name === 'title' ? 100 : 600;
    if (size < min || size > max || /[\u0000-\u0008\u000b-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/u.test(value) ||
        (name === 'title' && /[\t\n]/.test(value))) {
      throw new RequestError(400, 'Use ' + min + '–' + max + ' plain-text characters for ' + name + '.');
    }
    fields[name] = value;
  }
  return fields;
}

const hex = bytes => Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
async function digest(text) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(text))));
}
function hourBucket(now, previous) {
  const hour = Math.floor(now / 3600000);
  if (previous?.hour === hour) return previous;
  return {hour, count: 0, salt: hex(crypto.getRandomValues(new Uint8Array(16))), callers: {}};
}

async function persistArchive(bucket, problem) {
  await bucket.put(archiveKey(problem.id), JSON.stringify(problem), {onlyIf: {etagDoesNotMatch: '*'}});
}

async function submit(request, bucket) {
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) {
    throw new RequestError(403, 'Publish from the Proof board or a direct API client.');
  }
  const fields = validate(await readBody(request));
  const id = await digest(JSON.stringify(['strata.proof.problem/1', ...FIELDS.map(name => fields[name])]));
  const existing = await bucket.get(archiveKey(id));
  if (existing) return response({problem: await existing.json(), duplicate: true});
  for (let attempt = 0; attempt < 8; attempt++) {
    const object = await bucket.get(INDEX);
    const state = object ? await object.json() : {problems: []};
    const prior = state.problems.find(problem => problem.id === id);
    if (prior) {
      await persistArchive(bucket, prior);
      return response({problem: prior, duplicate: true});
    }
    const now = Date.now();
    const window = hourBucket(now, state.window);
    const address = request.headers.get('cf-connecting-ip');
    const caller = address && await digest(window.salt + ':' + address);
    if (window.count >= 20 || (caller && (window.callers[caller] || 0) >= 3)) {
      const retry = Math.max(1, Math.ceil(((window.hour + 1) * 3600000 - now) / 1000));
      throw new RequestError(429, 'The hourly proposal limit has been reached. Try again later.', {'Retry-After': String(retry)});
    }
    const problem = {id, ...fields, status: 'proposed', createdAt: new Date(now).toISOString()};
    window.count++;
    if (caller) window.callers[caller] = (window.callers[caller] || 0) + 1;
    const problems = [problem, ...state.problems];
    // A prior accepted write may have stopped after the index commit. Preserve it before eviction.
    if (problems.length > LIMIT) await persistArchive(bucket, problems.pop());
    const onlyIf = object ? {etagMatches: object.etag} : {etagDoesNotMatch: '*'};
    if (await bucket.put(INDEX, JSON.stringify({problems, window}), {onlyIf})) {
      await persistArchive(bucket, problem);
      return response({problem, duplicate: false}, 201);
    }
  }
  throw new RequestError(503, 'Another brief arrived simultaneously. Please retry.', {'Retry-After': '1'});
}

export async function handleProblems(request, env) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/proof/problems') return null;
  try {
    if (!['GET', 'POST'].includes(request.method)) throw new RequestError(405, 'Use GET or POST.', {Allow: 'GET, POST'});
    if (!env?.BUCKET) throw new RequestError(503, 'The proposal store is unavailable.');
    if (request.method === 'POST') return await submit(request, env.BUCKET);
    const id = url.searchParams.get('id');
    if (id !== null) {
      if (!/^[0-9a-f]{64}$/.test(id)) throw new RequestError(400, 'Invalid proposal identifier.');
      const object = await env.BUCKET.get(archiveKey(id));
      if (object) return response({problem: await object.json()});
      // A writer may still be finishing the archival copy.
      const pending = await env.BUCKET.get(INDEX);
      const problem = pending && (await pending.json()).problems.find(item => item.id === id);
      if (!problem) throw new RequestError(404, 'Proposal not found.');
      return response({problem});
    }
    const object = await env.BUCKET.get(INDEX);
    return response({problems: object ? (await object.json()).problems : [], limit: LIMIT});
  } catch (error) {
    if (error instanceof RequestError) return response({error: error.message}, error.status, error.headers);
    return response({error: 'The proposal store is unavailable. You can retry the same brief.'}, 503);
  }
}
