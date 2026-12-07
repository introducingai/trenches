// The only user-supplied executable representation accepted by this handler is the
// fixed, bounded media grammar interpreted by verifyEntry. No source code is loaded.
const base = '/api/proof/round-1';
const maxBody = 200 * 1024;
const tableLimit = 24;
const frontierLimit = 64;
const bucketWindow = 10 * 60 * 1000;
const digestPattern = /^[0-9a-f]{64}$/;
const encoder = new TextEncoder();
const json = (value, status = 200, headers = {}) => new Response(JSON.stringify(value), {
  status, headers: {'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff', ...headers}
});

class InputError extends Error {
  constructor(status, message, headers = {}) {
    super(message);
    this.status = status;
    this.headers = headers;
  }
}

function readLimit(request) {
  const type = request.headers.get('content-type')?.split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') throw new InputError(415,'Use application/json.');
  if (Number(request.headers.get('content-length')) > maxBody) throw new InputError(413,'The entry exceeds the 200 KiB request limit.');
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) throw new InputError(403,'Use the Proof board or a direct API client.');
}

async function readJSON(request) {
  if (!request.body) throw new InputError(400,'Expected a JSON object.');
  const reader = request.body.getReader();
  const chunks = [];
  let count = 0;
  try {
    while (true) {
      const {done,value} = await reader.read();
      if (done) break;
      count += value.length;
      if (count > maxBody) {
        await reader.cancel();
        throw new InputError(413,'The entry exceeds the 200 KiB request limit.');
      }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const data = new Uint8Array(count);
  let offset = 0;
  for (const chunk of chunks) {
    data.set(chunk,offset);
    offset += chunk.length;
  }
  try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)); }
  catch { throw new InputError(400,'The entry must be valid UTF-8 JSON.'); }
}

function fields(value,names) {
  return !!value && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).length === names.length && names.every(k => Object.hasOwn(value,k));
}

function contributorLabel(name) {
  if (typeof name !== 'string' || !/^[A-Za-z0-9][A-Za-z0-9 _.\-]{0,39}$/.test(name) || name.trim() !== name) {
    throw new InputError(400,'Use a 1–40 character public contributor label, with ordinary letters, numbers, spaces, underscores, periods or hyphens.');
  }
  return name;
}

const hashText = async text => [...new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');
const condition = object => object ? {etagMatches:object.etag} : {etagDoesNotMatch:'*'};
async function readObject(bucket,key) {
  const object = await bucket.get(key);
  return object ? object.json() : null;
}

// Charge attempts before the computational verifier runs. Only provider-set IPs
// enter this counter. Rotation discards the old anonymous counters and their salt.
async function reserveCheck(bucket,key,request,now) {
  const window = Math.floor(now / bucketWindow);
  for (let retry = 0; retry < 8; retry++) {
    const obj = await bucket.get(key);
    let quota = obj && await obj.json();
    if (!quota || quota.window !== window) {
      quota = {window,total:0,salt:crypto.randomUUID(),callers:{}};
    }
    const ip = request.headers.get('cf-connecting-ip');
    const caller = ip ? await hashText(quota.salt+':'+ip) : null;
    if (quota.total >= 60 || (caller && (quota.callers[caller] || 0) >= 8)) {
      throw new InputError(429,'Hosted verification capacity is full for this window. The downloadable verifier can run offline.',{
        'retry-after':String(Math.max(1,Math.ceil(((window+1)*bucketWindow-now)/1000)))
      });
    }
    quota.total++;
    if (caller) quota.callers[caller]=(quota.callers[caller] || 0)+1;
    if (await bucket.put(key,JSON.stringify(quota),{onlyIf:condition(obj)})) return;
  }
  throw new InputError(503,'The verification queue is busy. Retry the same entry.',{'retry-after':'2'});
}

// Score one dispatch per encoded command. It is a transparent work proxy, not
// an estimate of VM gas or a replacement for exact pixel verification.
export function measureMediaDispatches(candidate) {
  if (!Array.isArray(candidate?.clips) || candidate.clips.length!==3) throw Error('Expected three assets.');
  const clips=candidate.clips.map(({id,hex})=>{
    if (typeof hex!=='string' || !/^[0-9a-f]+$/.test(hex) || hex.length%2 || hex.length>65536 || hex.length<24) throw Error('Malformed S1 bytes.');
    const b=Uint8Array.from(hex.match(/../g),pair=>parseInt(pair,16));
    if (b[0]!==83 || b[1]!==80 || b[2]!==1 || !b[3] || !b[4] || !b[5] || b[7]<1 || b[7]>16) throw Error('Invalid S1 header.');
    const frame=b[3]*b[4],expected=frame*b[5];
    let p=8+3*b[7],out=0,dispatches=0;
    while(p<b.length) {
      const command=b[p++],op=command>>6,count=(command&63)+1;
      if (count>frame-(out%frame)) throw Error('Command crosses frame boundary.');
      p+=op===0?count:op===1?1:op===3?2:0;
      out+=count;
      if (p>b.length || out>expected) throw Error('Inconsistent S1 command length.');
      dispatches++;
    }
    if (!dispatches || out!==expected) throw Error('Incomplete S1 stream.');
    return {id,bytes:b.length,dispatches};
  });
  return {totalBytes:clips.reduce((v,c)=>v+c.bytes,0),dispatches:clips.reduce((v,c)=>v+c.dispatches,0),clips};
}

function noWorse(a,b) {
  return a.totalBytes<=b.totalBytes && a.dispatches<=b.dispatches;
}
function metricOK(cost,receipt) {
  return cost?.totalBytes===receipt?.totalBytes && Number.isSafeInteger(cost?.dispatches) && cost.dispatches>0;
}

export function createMediaExchange({work,baseline,starter,reference,anchorCosts,guest,verifyEntry,measureDispatches=measureMediaDispatches,clock=Date.now}) {
  if (!work || ![baseline,starter,reference].every(receipt=>receipt && Number.isSafeInteger(receipt.totalBytes) && receipt.totalBytes>0 &&
    digestPattern.test(receipt.entrySha256) && receipt.corpusSha256===starter.corpusSha256) || !digestPattern.test(starter.corpusSha256) ||
    typeof verifyEntry !== 'function') throw Error('Round 1 needs three verified benchmark receipts and a verifier.');
  const prefix='strataproof/media/v1/'+starter.corpusSha256+'/';
  const headKey=prefix+'ranked';
  const archiveKey=id=>prefix+'entry/'+id;
  const published=[baseline,starter,reference];
  const anchors=['baseline','starter','reference'].map((name,i)=>({name,receipt:published[i],cost:anchorCosts?.[name]}));
  if (guest) anchors.push(guest);
  if (!anchors.every(a=>metricOK(a.cost,a.receipt) && a.receipt.corpusSha256===starter.corpusSha256)) throw Error('Round 1 Pareto anchors need verified packet sizes and command counts.');
  const houseBest=Math.min(...published.map(r=>r.totalBytes));
  const labels='Self-declared contributor labels. Entries are public data. This round has no payout.';
  const protocol={
    fixture:'/proof/round-1/work-fixtures.json',
    starter:'/proof/round-1/starter.json',literal:'/proof/round-1/literal.json',
    kit:'/downloads/strataproof-round-1.tar.gz',verifier:'/proof/media-codec.mjs',evm:'/proof/round-1/evm.json',
    pareto:base+'/pareto',minimum:'/proof/round-1/minimum.json',optimum:'/proof/round-1/optimum.json',
    check:base+'/check',submit:base+'/submit',leaderboard:base+'/leaderboard',
    request:{check:{candidate:'{ clips: [{id, hex}, ...] }'},submit:{candidate:'same packet',contributor:'public label',publish:true}},
    byteScore:'Sum of the complete standalone encoded byte lengths for the issued corpus; one fixed declared decoder. The EVM exhibit reports decoder deployment costs separately.',
    ranking:'Best 24 distinct byte scores strictly below the starter, one entry per score. Identical published reference packets are ineligible. Lower is better.',
    consent:labels,maxRequestBytes:maxBody
  };
  function publicBoard(entries) {
    return {round:1,starterBytes:starter.totalBytes,referenceBytes:reference.totalBytes,bestBytes:Math.min(houseBest,entries[0]?.receipt.totalBytes ?? Infinity),
      entries,limit:tableLimit,notice:labels};
  }
  function publicFrontier(frontier) {
    const points=[...anchors,...frontier];
    return {round:1,status:'open',objective:'Minimize complete encoded asset bytes and S1 command dispatches across all three clips. Dispatch count is a proxy for decoder work, not EVM gas.',
      anchors:anchors.map(a=>({name:a.name,id:a.receipt.entrySha256,receipt:a.receipt,cost:a.cost,
        efficient:!points.some(p=>p!==a && noWorse(p.cost,a.cost) && !noWorse(a.cost,p.cost))})),
      entries:frontier,limit:frontierLimit,notice:labels};
  }
  function frontierReason(receipt,cost,frontier) {
    if (anchors.some(a=>a.receipt.entrySha256===receipt.entrySha256)) return 'This packet is already a published benchmark.';
    if ([...anchors,...frontier].some(p=>noWorse(p.cost,cost))) return 'A verified packet already uses equal or fewer bytes and dispatches.';
    if (frontier.length>=frontierLimit && !frontier.some(p=>noWorse(cost,p.cost))) return 'The 64-point frontier is full. A new packet must improve an existing point.';
  }
  async function archive(bucket,entry) {
    await bucket.put(archiveKey(entry.id),JSON.stringify(entry),{onlyIf:{etagDoesNotMatch:'*'}});
  }
  const summary=({candidate,...entry})=>entry;
  function bodyFor(receipt,cost,entries,frontier,extra) {
    return {verified:true,receipt,cost,starterBytes:starter.totalBytes,eligibleAgainstStarter:receipt.totalBytes<starter.totalBytes,
      paretoEligible:!frontierReason(receipt,cost,frontier),leaderBytes:publicBoard(entries).bestBytes,...extra};
  }
  async function publish(bucket,candidate,receipt,cost,contributor,pareto) {
    const id=receipt.entrySha256;
    // One shared CAS serializes first public attribution across both rankings.
    for (let retry=0;retry<8;retry++) {
      const obj=await bucket.get(headKey);
      const state=obj ? await obj.json() : {entries:[],frontier:[],latest:null};
      const {entries}=state,frontier=state.frontier || [];
      const prior=entries.find(e=>e.id===id) || frontier.find(e=>e.id===id) || await readObject(bucket,archiveKey(id));
      const active=(pareto?frontier:entries).find(e=>e.id===id);
      if (active || (prior && (pareto ? prior.kind==='pareto' : prior.kind!=='pareto'))) {
        if (state.latest?.id===id) await archive(bucket,state.latest);
        return json(bodyFor(receipt,cost,entries,frontier,{accepted:false,duplicate:true,entry:summary(active || prior),reason:'This packet already has a credited entry.'}));
      }
      let reason;
      if (pareto) reason=frontierReason(receipt,cost,frontier);
      else if (published.some(r=>r.entrySha256===id)) reason='This is a published reference packet. Its receipt can be reproduced by anyone.';
      else if (receipt.totalBytes>=starter.totalBytes) reason='A ranked entry must use fewer bytes than the starter.';
      else if (entries.some(entry=>entry.receipt.totalBytes===receipt.totalBytes)) reason='The table already has a representative at this exact byte score.';
      else if (entries.length===tableLimit && receipt.totalBytes>=entries.at(-1).receipt.totalBytes) reason='This verified score falls outside the 24 ranked byte sizes.';
      if (reason) return json(bodyFor(receipt,cost,entries,frontier,{accepted:false,duplicate:false,reason}));
      const now=new Date(clock()).toISOString();
      const best=publicBoard(entries).bestBytes;
      const record={id,contributor:prior?.contributor || contributor,submittedAt:prior?.submittedAt || now,rankedAt:now,
        kind:pareto?'pareto':receipt.totalBytes<best?'record':'verified-improvement',receipt,cost,packetPath:base+'/entries/'+id};
      const entry={...(prior || record),candidate};
      // Recover a prior acknowledged CAS if its process stopped before writing
      // the immutable packet. Never replace the original public submitter.
      if (state.latest) await archive(bucket,state.latest);
      const ranked=pareto ? entries : [...entries,record].sort((a,b)=>a.receipt.totalBytes-b.receipt.totalBytes).slice(0,tableLimit);
      const nextFrontier=pareto ? [...frontier.filter(e=>!noWorse(cost,e.cost)),record].sort((a,b)=>a.cost.totalBytes-b.cost.totalBytes) : frontier;
      if (await bucket.put(headKey,JSON.stringify({entries:ranked,frontier:nextFrontier,latest:entry}),{onlyIf:condition(obj)})) {
        await archive(bucket,entry);
        return json(bodyFor(receipt,cost,ranked,nextFrontier,{accepted:true,duplicate:false,entry:record,...(pareto ? {paretoEligible:true} : {})}),201);
      }
    }
    throw new InputError(503,'Another score arrived simultaneously. Retry the same packet.',{'retry-after':'1'});
  }
  return async function handleMediaExchange(request,env) {
    const path=new URL(request.url).pathname;
    if (!path.startsWith(base+'/')) return null;
    const route=path.slice(base.length+1);
    const entryId=/^(?:pareto\/)?entries\/([a-f0-9]{64})$/.exec(route)?.[1];
    const posting=route==='check'||route==='submit'||(route==='pareto' && request.method==='POST');
    if (!(posting || entryId || route==='work' || route==='leaderboard' || route==='pareto')) return json({error:'Unknown round endpoint.'},404);
    try {
      const method=posting?'POST':'GET';
      if (request.method!==method) {
        const allow=route==='pareto'?'GET, POST':method;
        throw new InputError(405,'Supported methods: '+allow,{allow});
      }
      if (route==='work') return json({round:1,work,baseline,starter,reference,protocol});
      const bucket=env?.BUCKET;
      if (!bucket) throw new InputError(503,'The hosted research store is unavailable.');
      if (route==='pareto' && !posting) return json(publicFrontier((await readObject(bucket,headKey))?.frontier || []));
      if (route==='leaderboard') return json(publicBoard((await readObject(bucket,headKey))?.entries || []));
      if (entryId) {
        const item=await readObject(bucket,archiveKey(entryId));
        if (item) return json({entry:item});
        const state=await readObject(bucket,headKey);
        if (state?.latest?.id===entryId) return json({entry:state.latest});
        throw new InputError(404,'Public entry not found.');
      }
      readLimit(request);
      await reserveCheck(bucket,prefix+'quota',request,clock());
      const packet=await readJSON(request);
      const publishEntry=route==='submit' || route==='pareto';
      if (!fields(packet,publishEntry?['candidate','contributor','publish']:['candidate']) || (publishEntry && packet.publish!==true)) {
        throw new InputError(400,publishEntry?'Send candidate, contributor and publish:true to share a verified entry.':'Send an object containing only candidate.');
      }
      const name=publishEntry?contributorLabel(packet.contributor):null;
      let receipt;
      try { receipt=await verifyEntry(packet.candidate); }
      catch(error) { throw new InputError(422,'Media validation failed. '+String(error?.message || 'The candidate does not reproduce the fixture.').slice(0,180)); }
      if (!receipt || receipt.corpusSha256!==starter.corpusSha256 || !digestPattern.test(receipt.entrySha256) || !Number.isSafeInteger(receipt.totalBytes) || receipt.totalBytes<=0) {
        throw Error('Verifier returned the wrong receipt.');
      }
      const cost=measureDispatches(packet.candidate);
      if (!metricOK(cost,receipt)) throw Error('Receipt and decoded cost disagree.');
      if (publishEntry) return await publish(bucket,packet.candidate,receipt,cost,name,route==='pareto');
      const state=await readObject(bucket,headKey);
      return json(bodyFor(receipt,cost,state?.entries || [],state?.frontier || [],{accepted:false,private:true}));
    } catch(error) {
      if (error instanceof InputError) return json({error:error.message},error.status,error.headers);
      return json({error:'The research store could not complete the request. Retry the same packet.'},503);
    }
  };
}
