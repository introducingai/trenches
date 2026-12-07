// Self-contained factory, emitted verbatim into the single-file Worker.
export function createPQKyunHandler(hosted, predecessor, fleet, legacy, pq, policy, archive) {
  const {base,origin,decode,sha,publicKey,oldKey} = policy;
  const endpoint = '/api/proof/pq01/kyun';
  const utf8 = new TextEncoder();
  const attribution = {operator:'Strata studio',operatorId:'strata-studio',machine:'kyun',independentOperator:false};
  const json=(status,data)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  async function readJSON(req) {
    const limit=14000;
    if (!req.body || Number(req.headers.get('content-length'))>limit) return null;
    const stream=req.body.getReader(),bytes=new Uint8Array(limit);
    let offset=0;
    for (;;) {
      const {done,value}=await stream.read();
      if (done) break;
      if (offset+value.length>limit) { await stream.cancel(); return null; }
      bytes.set(value,offset); offset+=value.length;
    }
    try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,offset))); }
    catch { return null; }
  }
  function shape(data,fields) {
    return data && Object.getPrototypeOf(data)===Object.prototype && Object.keys(data).sort().join(',')===fields;
  }
  async function putOnce(bucket,slot,record,same,envelope) {
    const saved=await bucket.put(slot,JSON.stringify(record),{onlyIf:new Headers({'If-None-Match':'*'}),
      httpMetadata:{contentType:'application/json'}});
    if (saved) return json(201,{[envelope]:record});
    const previous=await bucket.get(slot);
    if (!previous) return json(503,{error:'Retry readback'});
    const existing=await previous.json();
    if (!same(existing)) return json(409,{error:'An incompatible record is already registered'});
    return json(200,{[envelope]:existing});
  }
  async function currentJobs(env) {
    const [heat,runbook]=await Promise.all([hosted(new Request(origin+'/api/proof/pq01'),env),
      fleet(new Request(origin+'/api/proof/fleet'),env)]);
    if (!heat?.ok || !runbook?.ok) throw Error('Hosted ledgers unavailable');
    const [heatState,studio]=await Promise.all([heat.json(),runbook.json()]);
    const jobs=[];
    function add(problem,receiptSha256) {
      const source=policy.source(problem,receiptSha256,archive);
      jobs.push({problem,receiptSha256,source,operation:policy.verbs[problem]});
    }
    if (heatState.state==='complete') add('PQ-01',heatState.latest.receiptSha256);
    for (const run of studio.runs) add('B-01',run.receiptSha256);
    add('A-01',policy.photoHash);
    for (const receipt of archive) add('ARCHIVE-01',receipt.sha256);
    return jobs;
  }
  return async function handleKyun(req,env) {
    const url=new URL(req.url),path=url.pathname;
    if (path!==endpoint && !path.startsWith(endpoint+'/')) return null;
    if (url.search) return json(400,{error:'Query parameters are unsupported'});
    if (path===endpoint+'/isolated' || path===endpoint+'/legacy') {
      if (req.method!=='GET') return json(405,{error:'Historical Ed25519 records are read-only. Submit a typed ML-DSA-65 attestation.'});
      const res=await legacy(req,env);
      if (!res?.ok) return res;
      return json(200,{...await res.json(),...attribution,algorithm:'Ed25519',historical:true});
    }
    const isStatus=path===endpoint || path===base;
    const isReceipt=path.startsWith(base+'/receipts/');
    const isMigration=path===base+'/migrate';
    const isAttest=path===base+'/attest';
    if (!isStatus && !isReceipt && !isMigration && !isAttest) return json(404,{error:'Unknown Kyun endpoint'});
    if ((isStatus || isReceipt) ? req.method!=='GET' : req.method!=='POST') return json(405,{error:'Unsupported method for this endpoint'});
    if (!env.BUCKET || !predecessor) return json(503,{error:'Kyun publisher configuration unavailable'});
    try {
      const oldFingerprint=await sha(oldKey(predecessor));
      const namespace='strata.kyun/v2/'+oldFingerprint+'/';
      const keySlot=namespace+'migration';
      const receiptSlot=(fingerprint,problem,hash)=>namespace+fingerprint+'/'+problem+'/'+hash;
      const keyObject=await env.BUCKET.get(keySlot);
      const migration=keyObject && await keyObject.json();
      if (isMigration) {
        const data=await readJSON(req);
        if (!shape(data,'predecessorSignature,publisherSpki,successorSignature')) return json(400,{error:'Expected only public key and two migration signatures'});
        let raw,oldSig,newSig;
        try { raw=publicKey(data.publisherSpki); oldSig=decode(data.predecessorSignature,64); newSig=decode(data.successorSignature,3309); }
        catch { return json(400,{error:'Malformed key or signature'}); }
        const publisherSha256=await sha(decode(data.publisherSpki,1974));
        const message=policy.migration(oldFingerprint,publisherSha256),bytes=utf8.encode(message);
        const oldPub=await crypto.subtle.importKey('spki',oldKey(predecessor),'Ed25519',false,['verify']);
        if (!await crypto.subtle.verify('Ed25519',oldPub,oldSig,bytes) || !pq.verify(newSig,bytes,raw)) return json(401,{error:'Both keys must sign the fixed migration statement'});
        const record={schema:'strata.kyun.migration/2',...attribution,algorithm:'ML-DSA-65',predecessorSpki:predecessor,
          predecessorSha256:oldFingerprint,publisherSha256,...data,message,receivedAt:new Date().toISOString()};
        return putOnce(env.BUCKET,keySlot,record,r=>r.message===message && r.publisherSpki===data.publisherSpki,'migration');
      }
      if (isReceipt) {
        const parts=path.slice((base+'/receipts/').length).split('/');
        const [problem,file]=parts;
        const hash=file?.endsWith('.json') && file.slice(0,-5);
        if (parts.length!==2 || !Object.hasOwn(policy.verbs,problem) || !policy.validHash(hash)) return json(404,{error:'Unknown receipt'});
        if (!migration) return json(404,{error:'No attestation'});
        const saved=await env.BUCKET.get(receiptSlot(migration.publisherSha256,problem,hash));
        return saved ? json(200,await saved.json()) : json(404,{error:'No attestation'});
      }
      const jobs=await currentJobs(env);
      if (isStatus) {
        if (migration) await Promise.all(jobs.map(async job=>{
          const slot=receiptSlot(migration.publisherSha256,job.problem,job.receiptSha256);
          if (await env.BUCKET.get(slot)) job.attestationUrl=policy.receiptPath(job.problem,job.receiptSha256);
        }));
        return json(200,{schema:'strata.kyun.status/2',...attribution,algorithm:'ML-DSA-65',
          state:migration?'enrolled':'awaiting-host-migration',enrolledPublisher:migration?.publisherSha256??null,
          predecessorSpki:predecessor,predecessorSha256:oldFingerprint,migration,jobs,history:[endpoint+'/isolated',endpoint+'/legacy']});
      }
      if (!migration) return json(409,{error:'Complete the identity migration first'});
      const data=await readJSON(req);
      if (!shape(data,'problem,receiptSha256,signature')) return json(400,{error:'Expected only problem, receipt digest and signature'});
      const job=jobs.find(j=>j.problem===data.problem && j.receiptSha256===data.receiptSha256);
      if (!job) return json(409,{error:'Unknown problem or unregistered receipt digest'});
      let sig;
      try { sig=decode(data.signature,3309); } catch { return json(400,{error:'Malformed ML-DSA-65 signature'}); }
      const message=policy.receipt(migration.publisherSha256,job.problem,job.receiptSha256);
      if (!pq.verify(sig,utf8.encode(message),publicKey(migration.publisherSpki))) return json(401,{error:'Expected the fixed problem transcript signed by the enrolled machine'});
      const record={schema:'strata.kyun.attestation/2',...attribution,algorithm:'ML-DSA-65',...job,message,
        publisherSpki:migration.publisherSpki,publisherSha256:migration.publisherSha256,signature:data.signature,receivedAt:new Date().toISOString()};
      return putOnce(env.BUCKET,receiptSlot(migration.publisherSha256,job.problem,job.receiptSha256),record,
        r=>r.message===message && r.publisherSpki===migration.publisherSpki,'attestation');
    } catch { return json(503,{error:'Kyun attestation service unavailable'}); }
  };
}
