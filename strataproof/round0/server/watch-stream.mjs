// A single conditional R2 record coordinates all viewers of one fixed public test.
// Each dispatch and completion is written when it happens. Archived views never
// execute a stage. A claimed stage may be recomputed after an interrupted worker.
export function createRoundHandler({stages, executeStage, replay, clock = Date.now,
  pause = ms => new Promise(resolve => setTimeout(resolve, ms)), paceMs = 1500,
  cooldownMs = 90000, dailyCap = 24, leaseMs = 12000}) {
  const base = '/api/proof/round-0';
  const key = 'strataproof/watch/layer-opening-v1/head';
  const iso = timestamp => new Date(timestamp).toISOString();
  const day = timestamp => iso(timestamp).slice(0,10);
  const newId = () => crypto.randomUUID();
  const schema = 'strata.proof.watch/1';

  function json(data, status=200, headers={}) {
    return new Response(JSON.stringify(data), {status, headers: {
      'content-type':'application/json; charset=utf-8', 'cache-control':'no-store',
      'x-content-type-options':'nosniff', ...headers
    }});
  }
  async function read(bucket) {
    const obj = await bucket.get(key);
    return obj ? {value:await obj.json(), etag:obj.etag} : {value:null, etag:null};
  }
  async function save(bucket, state, etag) {
    const onlyIf = etag ? {etagMatches:etag} : new Headers({'If-None-Match':'*'});
    return bucket.put(key, JSON.stringify(state), {onlyIf});
  }
  function publicRun(run) {
    const {runId, startedAt, finishedAt, status, source, result, events} = run;
    return {runId, startedAt, finishedAt:finishedAt ?? null, status, source, result:result ?? null, events};
  }
  function recorded() {
    return {...publicRun(replay), status:'replay', source:'recorded-fleet'};
  }
  function availability(state) {
    if (!state) return {canStart:true, nextStartAt:null};
    const now = clock();
    let next = Date.parse(state.current.startedAt) + cooldownMs;
    if (state.day === day(now) && state.starts >= dailyCap) {
      next = Math.max(next, Date.parse(state.day+'T00:00:00Z')+86400000);
    }
    return {canStart:state.current.status !== 'running' && now >= next,
      nextStartAt:next > now ? iso(next) : null};
  }
  function snapshot(state, selected, enabled=true) {
    const run = selected || (state ? publicRun(state.current) : recorded());
    return {schema,...run,...availability(state),...(enabled ? {} : {canStart:false,nextStartAt:null}),
      recent:(state?.recent || []).map(({runId, startedAt, finishedAt, status}) => ({runId,startedAt,finishedAt,status})),
      limits:{dailyStarts:dailyCap,cooldownSeconds:cooldownMs/1000},replayPath:base+'/replay'};
  }
  function event(run, at, stage, worker, kind, summary) {
    run.events.push({id:run.events.length+1,at:iso(at),stage,worker,kind,summary});
  }
  function fail(run, stage, message) {
    run.status='failed';
    run.finishedAt=iso(clock());
    run.lease=null;
    event(run,clock(),stage,'scheduler','failed',message);
  }
  // Returns only values that the claimant persisted. Losing a write race gives
  // the other claimant authority to continue, without duplicate public events.
  async function performStage(bucket, runId) {
    const {value,etag} = await read(bucket);
    const run = value?.current;
    const now = clock();
    if (!run || run.runId !== runId || run.status !== 'running' || run.lease?.until > now || run.readyAt > now) return false;
    const stage = stages[run.index];
    if (run.attempts >= 3) {
      fail(run,stage,'The worker was interrupted three times on this stage.');
      await save(bucket,value,etag);
      return false;
    }
    const id = newId();
    run.attempts++;
    run.lease={id,until:now+leaseMs};
    event(run,now,stage,'scheduler','dispatched','Dispatched '+stage+' to a hosted worker.');
    const claimed = await save(bucket,value,etag);
    if (!claimed) return false;
    let step;
    try {
      step=await executeStage(stage,run.outputs,{runId});
      if (!step || typeof step.worker !== 'string' || typeof step.summary !== 'string' ||
          typeof step.kind !== 'string' || !Object.hasOwn(step,'output')) throw Error('Invalid stage result');
    } catch {
      fail(run,stage,'The stage failed its published checks.');
      await save(bucket,value,claimed.etag);
      return false;
    }
    run.outputs[stage]=step.output;
    event(run,clock(),stage,step.worker,step.kind,step.summary);
    run.index++;
    run.attempts=0;
    run.lease=null;
    run.readyAt=clock()+paceMs;
    if (run.index === stages.length) {
      run.status='complete';
      run.finishedAt=iso(clock());
      run.result=step.output;
    }
    const stored=await save(bucket,value,claimed.etag);
    return Boolean(stored && run.status === 'running');
  }

  async function dispatch(bucket, runId, ctx) {
    // The interval is a real scheduler cadence between completed stages. The
    // stream does not synthesize progress, delay results, or randomize timing.
    async function continueRun() {
      for (let i=0; i<stages.length; i++) {
        if (!await performStage(bucket,runId)) return;
        await pause(paceMs);
      }
    }
    if (typeof ctx?.waitUntil === 'function') {
      ctx.waitUntil(continueRun());
    } else {
      await performStage(bucket,runId);
    }
  }
  async function post(bucket, ctx, start) {
    // A racing caller reads the winner's shared state rather than starting two runs.
    for (let tries=0; tries<3; tries++) {
      const {value,etag}=await read(bucket);
      if (value?.current.status === 'running') {
        const view=snapshot(value);
        if (value.current.lease?.until > clock() || value.current.readyAt > clock()) return json(view,202);
        await dispatch(bucket,value.current.runId,ctx);
        return json(view,202);
      }
      if (!start || !availability(value).canStart) return json(snapshot(value));
      const now=clock();
      const current={runId:newId(),startedAt:iso(now),finishedAt:null,status:'running',
        source:'hosted-workers', events:[],result:null,index:0,attempts:0,outputs:{},lease:null,readyAt:now};
      event(current,now,'dispatch','scheduler','started','The hosted scheduler opened a fresh run of the published fixture.');
      const state={current, day:day(now), starts:(value?.day===day(now) ? value.starts : 0)+1,
        recent:value ? [publicRun(value.current),...value.recent].slice(0,6) : []};
      if (!await save(bucket,state,etag)) continue;
      const view=snapshot(state);
      await dispatch(bucket,current.runId,ctx);
      return json(view,202);
    }
    return json({error:'The research ledger is updating. Read the active run and try again.'},409);
  }
  return async function handleRound(request,env,ctx) {
    const path=new URL(request.url).pathname;
    if (path!==base && !path.startsWith(base+'/')) return null;
    const suffix=path.slice(base.length);
    const history=/^\/history\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/.exec(suffix);
    const write=suffix==='/start' || suffix==='/advance';
    if (!write && suffix!=='' && suffix!=='/replay' && !history) return json({error:'Unknown run endpoint.'},404);
    const allowed=write?'POST':'GET';
    if (request.method!==allowed) return json({error:'Use '+allowed+' on this endpoint.'},405,{allow:allowed});
    if (write && request.headers.get('Sec-Fetch-Site')==='cross-site') return json({error:'Open the research board to start a shared run.'},403);
    if (write && (request.headers.has('transfer-encoding') || Number(request.headers.get('content-length') || 0)!==0)) return json({error:'This fixed test takes an empty POST.'},400);
    if (!env?.BUCKET) {
      if (write || history) return json({error:'The live worker store is unavailable.'},503);
      return json(snapshot(null,recorded(),false));
    }
    try {
      if (write) return await post(env.BUCKET,ctx,suffix==='/start');
      const {value}=await read(env.BUCKET);
      if (history) {
        const found=[value?.current,...(value?.recent||[])].find(row=>row?.runId===history[1]);
        if(!found) return json({error:'This run is outside the recent history.'},404);
        return json(snapshot(value,publicRun(found)));
      }
      return json(snapshot(value,suffix==='/replay' ? recorded() : null));
    } catch {
      if (!write && !history) return json({...snapshot(null,recorded(),false),notice:'Live state is temporarily unavailable. Showing the recorded test.'});
      return json({error:'The live worker store is temporarily unavailable.'},503);
    }
  };
}
