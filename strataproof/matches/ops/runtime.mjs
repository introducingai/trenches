// Embedded into the hosted Worker by pack.mjs. All state is scoped to this
// immutable research campaign. No credentials, funds or NFT calls are used.
export function createCampaignHandler(config,engine,clock=()=>Date.now()) {
  const route='/api/proof/fleet', key='matches/studio/'+config.id+'/ledger.json';
  const algorithms=['largest-ready-batch','shortest-path'];
  const first=Date.parse(config.startsAt), day=86400000, hour=3600000;
  const reply=(data,status=200,headers={})=>new Response(JSON.stringify(data),{status,headers:{
    'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
  const iso=t=>new Date(t).toISOString();
  const sha=async obj=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(obj)))),
    byte=>byte.toString(16).padStart(2,'0')).join('');
  async function read(bucket) {
    const object=await bucket.get(key);
    if(!object) return {data:{rulesSha256:config.rulesSha256,runs:[],lease:null},etag:null};
    const data=await object.json();
    if(data.rulesSha256!==config.rulesSha256 || !Array.isArray(data.runs) || data.runs.length>config.jobs.length)
      throw Error('Storage has another campaign release');
    return {data,etag:object.etag};
  }
  function write(bucket,data,etag) {
    const onlyIf=etag ? {etagMatches:etag} : new Headers({'If-None-Match':'*'});
    return bucket.put(key,JSON.stringify(data),{onlyIf,httpMetadata:{contentType:'application/json'}});
  }
  function nextTime(data) {
    if(!data.runs.length) return first;
    // Every permitted run occurs after 12:00 UTC, which is 09:00 in São Paulo
    // for this seven-run pilot. Missed runs resume at most one per day.
    const previous=Date.parse(data.runs.at(-1).recordedAt);
    return (Math.floor(previous/day)+1)*day + config.openingUtcHour*hour;
  }
  function summary(record) {
    return {ordinal:record.evidence.ordinal,recordedAt:record.recordedAt,receiptSha256:record.sha256,
      receiptUrl:route+'/receipts/'+record.sha256+'.json',calls:Object.fromEntries(record.evidence.measured.map(x=>[x.solver,x.calls])),
      optimum:record.evidence.optimum,optimalSolvers:record.evidence.optimalSolvers};
  }
  function status(data,now) {
    const runs=data.runs.map(summary), full=runs.length===config.jobs.length;
    const next=full?null:nextTime(data), active=data.lease && Date.parse(data.lease.until)>now;
    const state=full?'complete':active?'running':next<=now?'ready':'waiting';
    return {campaign:config.id,rulesSha256:config.rulesSha256,engineSha256:config.engineHash,state,
      execution:'Two deterministic studio strategies and a separate checker algorithm in one hosted Worker.',
      scope:'Module B diagnostics. Unsigned planning model. Research credit only.',
      completed:runs.length,limit:config.jobs.length,nextEligibleAt:next===null?null:iso(next),
      leaseUntil:state==='running'?data.lease.until:null,nextCommission:full?null:config.jobs[runs.length],
      latest:runs.at(-1)??null,runs};
  }
  function runJob(job) {
    const {ordinal,problem,commissionHash}=job;
    const candidate={job:config.job,round:problem.round,seed:problem.seed,commissionHash,
      entries:engine.searchPlans(problem).map((schedule,i)=>({solver:algorithms[i],schedule}))};
    const measured=candidate.entries.map(({solver,schedule})=>({solver,calls:engine.checkPlan(problem,schedule)}));
    const optimum=engine.certifyMinimum(problem);
    const optimalSolvers=measured.filter(entry=>entry.calls===optimum).map(entry=>entry.solver);
    if(!optimalSolvers.length || measured.some(entry=>entry.calls<optimum)) throw Error('Solver and minimum checker disagree');
    return {schema:'strata.studio.press-receipt/1',campaign:config.id,ordinal,engineSha256:config.engineHash,
      rulesSha256:config.rulesSha256,problem,candidate,rawCalls:problem.tasks.length,measured,optimum,optimalSolvers};
  }
  return async function fleet(request,env) {
    const path=new URL(request.url).pathname, bucket=env.BUCKET;
    const receipt=/^\/api\/proof\/fleet\/receipts\/([a-f0-9]{64})\.json$/.exec(path);
    if(path!==route && path!==route+'/run' && path!==route+'/rules.json' && !receipt) return reply({error:'Unknown fleet route'},404);
    const method=path===route+'/run'?'POST':'GET';
    if(request.method!==method) return reply({error:'Use '+method},405,{Allow:method});
    if(path===route+'/rules.json') return reply(config);
    if(method==='POST') {
      if(new URL(request.url).search || Number(request.headers.get('Content-Length')??'0')!==0) return reply({error:'This job accepts an empty POST without parameters.'},400);
      if(request.body) {
        const reader=request.body.getReader();
        try {
          const part=await reader.read();
          if(!part.done){ await reader.cancel(); return reply({error:'This job accepts no request body.'},400); }
        } finally { reader.releaseLock(); }
      }
    }
    if(!bucket) return reply({error:'The persistent studio store is unavailable.'},503);
    try {
      const {data,etag}=await read(bucket), now=clock(), current=status(data,now);
      if(receipt) {
        const stored=data.runs.find(row=>row.sha256===receipt[1]);
        return stored ? reply(stored,200,{'Cache-Control':'public, max-age=31536000, immutable'}) : reply({error:'Unknown receipt'},404);
      }
      if(method==='GET') return reply(current);
      if(current.state!=='ready') return reply({outcome:current.state==='running'?'in-progress':'no-work-due',...current});
      const job=config.jobs[data.runs.length];
      const reserved={...data,lease:{ordinal:job.ordinal,until:iso(now+120000)}};
      const lock=await write(bucket,reserved,etag);
      if(!lock) return reply({outcome:'concurrent-request',...status((await read(bucket)).data,clock())});
      const evidence=runJob(job), digest=await sha(evidence);
      const next={...data,lease:null,runs:[...data.runs,{sha256:digest,recordedAt:iso(now),evidence}]};
      if(!await write(bucket,next,lock.etag)) return reply({outcome:'lease-replaced',...status((await read(bucket)).data,clock())},409);
      return reply({outcome:'recorded',...status(next,clock())},201);
    } catch { return reply({error:'Studio compute or durable publication failed. Retry after the short lease expires.'},503); }
  };
}
