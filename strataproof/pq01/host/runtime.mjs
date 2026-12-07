export function createPQHandler(rules, engine, platform = {}) {
  const root = '/api/proof/pq01';
  const key = 'pq01/fleet/' + rules.campaign + '/ledger.json';
  const now = platform.now ?? (() => new Date().toISOString());
  const draw = platform.draw ?? (() => Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, '0')).join(''));
  const response = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
    status, headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}
  });
  const digest = async value => {
    const bytes = await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(value)));
    return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2,'0')).join('');
  };
  function status(data) {
    const completed = data?.state === 'complete';
    return {campaign:rules.campaign, rulesSha256:rules.rulesSha256, limit:1,
      state:data?.state ?? 'unfrozen', frozenAt:data?.frozenAt ?? null, drawnAt:data?.drawnAt ?? null,
      seed:data?.seed ?? null, cursor:data?.cursor ?? 0, totalSignatures:data?.spec ? data.spec.actions.length + 3 : null,
      latest:completed ? {receiptSha256:data.receipt.sha256,receiptUrl:root + '/receipts/' + data.receipt.sha256 + '.json',
        actionCount:data.spec.actions.length, measured:data.receipt.evidence.measured, recordedAt:data.receipt.evidence.completedAt} : null};
  }
  async function load(bucket) {
    const object = await bucket.get(key);
    if (!object) return {data:null,etag:null};
    const data = await object.json();
    if (data.rulesSha256 !== rules.rulesSha256) throw Error('release-mismatch');
    return {data,etag:object.etag};
  }
  async function finish(data) {
    const measured = data.entries.map(entry => ({strategy:entry.strategy,...engine.scoreCoverage(data.spec,entry.batches),
      rejectedControls:engine.negativeChecks(data.spec,entry)}));
    const evidence = {schema:'strata.pq01.hosted-receipt/1',campaign:rules.campaign,rulesSha256:rules.rulesSha256,
      frozenAt:data.frozenAt,drawnAt:data.drawnAt,completedAt:now(),operator:'Strata hosted studio',seed:data.seed,
      scope:'Public deterministic research keys, empty FIPS 204 context. No spending or minting authority.',
      spec:data.spec,entries:data.entries,measured};
    return {sha256:await digest(evidence),evidence};
  }
  async function transition(operation, data) {
    if (operation === 'freeze') {
      return data ? null : {state:'frozen',rulesSha256:rules.rulesSha256,frozenAt:now()};
    }
    if (operation === 'draw' && data?.state === 'frozen') {
      return {...data,state:'drawn',seed:draw(),drawnAt:now(),cursor:0};
    }
    if (operation !== 'run' || !['drawn','running','checking'].includes(data?.state)) return null;
    if (data.state === 'checking') {
      // Nothing needs to be signed here. Each stored batch has already passed signature and path verification.
      const receipt = await finish(data);
      const {entries, ...ledger} = data;
      return {...ledger,state:'complete',receipt};
    }
    const spec = data.spec ?? engine.createSpec(data.seed);
    const entries = data.entries ?? engine.strategies.map(strategy => ({problem:'PQ-01',strategy,batches:[]}));
    const total = spec.actions.length + engine.controllers.length;
    const next = Math.min(total, data.cursor + rules.signaturesPerStep);
    for (let cursor = data.cursor; cursor < next; cursor++) {
      const batch = engine.signPlan(spec,cursor);
      engine.checkBatch(spec,batch);
      entries[cursor < spec.actions.length ? 0 : 1].batches.push(batch);
    }
    return {...data,state:next < total ? 'running' : 'checking',cursor:next,spec,entries};
  }
  return async function pq01(request,env) {
    const url = new URL(request.url);
    const pathname = url.pathname;
    const match = /^\/api\/proof\/pq01\/receipts\/([a-f0-9]{64})\.json$/.exec(pathname);
    const operation = pathname.slice(root.length + 1);
    const read = pathname === root || operation === 'rules.json' || !!match;
    if (!read && !['freeze','draw','run'].includes(operation)) return response({error:'Unknown PQ-01 route'},404);
    const method = read ? 'GET' : 'POST';
    if (request.method !== method) return response({error:'Use '+method},405,{Allow:method});
    if (url.search || (!read && Number(request.headers.get('Content-Length') ?? '0') !== 0))
      return response({error:'The fixed commission accepts no body or query.'},400);
    if (!read && request.body) {
      const reader = request.body.getReader();
      try {
        const part = await reader.read();
        if (!part.done) { await reader.cancel(); return response({error:'The fixed commission accepts no body.'},400); }
      } finally { reader.releaseLock(); }
    }
    if (operation === 'rules.json') return response(rules);
    const bucket = env.BUCKET;
    if (!bucket) return response({error:'Durable fleet storage is unavailable.'},503);
    try {
      const {data,etag} = await load(bucket);
      if (match) return data?.state === 'complete' && data.receipt.sha256 === match[1] ?
        response(data.receipt,200,{'Cache-Control':'public, max-age=31536000, immutable'}) : response({error:'Unknown receipt'},404);
      if (read) return response(status(data));
      const next = await transition(operation, data);
      if (!next) {
        const wrongOrder = (!data && operation !== 'freeze') || (data?.state === 'frozen' && operation === 'run');
        return response(status(data), wrongOrder ? 409 : 200);
      }
      // Only a committed state publishes its seed or advances its signature cursor.
      // Concurrent attempts can redundantly compute the same deterministic batch.
      const onlyIf = etag ? {etagMatches:etag} : new Headers({'If-None-Match':'*'});
      const saved = await bucket.put(key,JSON.stringify(next),{onlyIf,httpMetadata:{contentType:'application/json'}});
      if (!saved) return response(status((await load(bucket)).data),409);
      return response(status(next),201);
    } catch (error) {
      if (error.message === 'release-mismatch') return response({error:'Stored freeze differs from the deployed rules.'},409);
      return response({error:'Compute or storage did not complete. Read the durable cursor before retrying.'},503,{'Retry-After':'2'});
    }
  };
}
