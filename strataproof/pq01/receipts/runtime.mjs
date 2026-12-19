export function withReceiptArchive(base,pq,issuer,pins,policyFactory) {
  const root='/api/proof/receipts', policy=policyFactory(pins), enc=new TextEncoder();
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const hash=async bytes=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)));
  const b64=bytes=>btoa(String.fromCharCode(...bytes));
  const json=(value,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  const stableGet=(path,env,ctx)=>base.fetch(new Request('https://strataproof.z3c4.chatgpt.site'+path),env,ctx);
  const sealUrl=source=>root+'/seal'+source;
  const row=source=>({problem:policy.family(source),source,seal:sealUrl(source)});
  const recordKey=source=>'matches/receipt-archive/v1/sources'+source;
  const signatureKey=(source,digest)=>'matches/receipt-archive/v1/seals/'+issuer.publicKeySha256+source+'/'+digest;
  const recordsPrefix='/records/';
  const decodeBytes=response=>response.arrayBuffer().then(b=>new Uint8Array(b));
  const objectBytes=obj=>obj.arrayBuffer?obj.arrayBuffer().then(b=>new Uint8Array(b)):obj.text().then(s=>enc.encode(s));
  async function snapshot(source,value,bucket) {
    if(!policy.family(source)||!source.startsWith(recordsPrefix)||value==null)return;
    const data=JSON.stringify(value),key=recordKey(source);
    await bucket.put(key,data,{onlyIf:{etagDoesNotMatch:'*'}});
    return row(source);
  }
  async function readPublic(path,env,ctx) {
    const res=await stableGet(path,env,ctx);
    if(!res.ok)throw Error('Upstream evidence is unavailable '+path);
    return res.json();
  }
  function roundZeroBody(v) {
    return Object.fromEntries(['runId','startedAt','finishedAt','status','source','result','events'].map(key=>[key,v[key]]));
  }
  async function appendHistorical(env,ctx,rows) {
    const sources=['/api/proof/round-0/replay','/api/proof/round-0','/api/proof/round-1/work','/api/proof/round-1/leaderboard','/api/proof/round-1/pareto','/api/proof/round-1/predictors','/api/proof/round-2/records'];
    const [replay,live,work,motion,pareto,predictor,stills]=await Promise.all(sources.map(path=>readPublic(path,env,ctx)));
    const put=async (source,body)=>{const result=await snapshot(source,body,env.BUCKET);if(result)rows.push(result);};
    await put('/records/round-0/replay',roundZeroBody(replay));
    const zero=[live,...await Promise.all((live.recent||[]).filter(r=>r.status==='complete').map(r=>readPublic('/api/proof/round-0/history/'+r.runId,env,ctx)))];
    for(const run of zero)if(run.status==='complete')await put('/records/round-0/'+run.runId,roundZeroBody(run));
    for(const id of ['baseline','starter','reference'])await put('/records/round-1/'+id,work[id]);
    for(const entry of [...motion.entries,...pareto.entries])if(policy.family('/api/proof/round-1/entries/'+entry.id))rows.push(row('/api/proof/round-1/entries/'+entry.id));
    for(const anchor of pareto.anchors||[])if(anchor.name==='Published byte minimum')await put('/records/round-1/minimum',anchor.receipt);
    if(predictor.work?.exampleReceipt)await put('/records/predictor-1/reference',predictor.work.exampleReceipt);
    for(const entry of predictor.entries||[]) {
      if(entry.reference)await put('/records/predictor-1/reference',entry);
      else if(policy.family('/api/proof/round-1/predictors/entries/'+entry.id))rows.push(row('/api/proof/round-1/predictors/entries/'+entry.id));
    }
    if(env.BUCKET.list){
      const pw=predictor.work,ref=pw?.exampleReceipt;
      const simple=[['strataproof/media/v1/'+work.starter.corpusSha256+'/entry/','/api/proof/round-1/entries/']];
      if(ref)simple.push(['strataproof/predictor-desk/v1/'+[pw.id||pw.schema,pw.referenceCorpus,ref.readerSha256,ref.holdout.bundleSha256].map(encodeURIComponent).join('/')+'/entry/','/api/proof/round-1/predictors/entries/']);
      for(const [prefix,route] of simple) {
        let cursor;
        do {
          const page=await env.BUCKET.list({prefix,cursor,limit:500});
          for(const object of page.objects){const source=route+object.key.slice(prefix.length);if(policy.family(source))rows.push(row(source));}
          cursor=page.truncated?page.cursor:undefined;
        }while(cursor);
      }
    }
    for(const entry of stills.entries||[])await put('/records/round-2/'+entry.asset+'/'+entry.packetSha256,entry);
  }
  async function catalog(env,ctx) {
    const rows=pins.map(pin=>row(pin.path));
    const [batch,fleet]=await Promise.all(['/api/proof/pq01','/api/proof/fleet'].map(path=>readPublic(path,env,ctx)));
    for(const entry of [batch.latest,...fleet.runs].filter(Boolean))if(policy.family(entry.receiptUrl))rows.push(row(entry.receiptUrl));
    // Historic releases of this desk had no PQ-03 match.
    const verifiers=await stableGet('/api/proof/pq03',env,ctx);
    if(verifiers.ok){
      const board=await verifiers.json();
      for(const result of board.receipts||[])if(policy.family(result.receiptUrl)==='PQ-03')rows.push(row(result.receiptUrl));
    }
    await appendHistorical(env,ctx,rows);
    if(env.BUCKET.list){
      let cursor;
      do{
        const page=await env.BUCKET.list({prefix:recordKey('/'),cursor,limit:500});
        for(const obj of page.objects){const source=obj.key.slice(recordKey('').length);if(policy.family(source))rows.push(row(source));}
        cursor=page.truncated?page.cursor:undefined;
      }while(cursor);
    }
    return [...new Map(rows.map(r=>[r.source,r])).values()].sort((a,b)=>a.source.localeCompare(b.source));
  }
  async function bytesFor(source,env,ctx) {
    if(source.startsWith(recordsPrefix)){
      const record=await env.BUCKET.get(recordKey(source));return record?objectBytes(record):null;
    }
    const resp=await stableGet(source,env,ctx);
    return resp.ok&&resp.headers.get('content-type')?.includes('application/json')?decodeBytes(resp):null;
  }
  async function getSeal(source,env,ctx) {
    const bytes=await bytesFor(source,env,ctx);
    if(!bytes)return json({error:'No public receipt with that identity.'},404);
    const sha=await hash(bytes),problem=policy.family(source),message=policy.message(problem,source,sha,issuer.publicKeySha256);
    const key=signatureKey(source,sha),saved=await env.BUCKET.get(key);
    if(saved)return json(await saved.json());
    if(!/^[a-f0-9]{64}$/.test(env.STRATA_RECEIPT_SEED||''))return json({error:'Research issuer unavailable.'},503);
    const seed=Uint8Array.from(env.STRATA_RECEIPT_SEED.match(/../g),h=>parseInt(h,16)),pair=pq.keygen(seed);seed.fill(0);
    try {
      if(await hash(pair.publicKey)!==issuer.publicKeySha256)throw Error('Issuer mismatch');
      const seal={schema:'strata.studio.receipt-seal/1',problem,source,bytesUrl:source.startsWith(recordsPrefix)?root+'/bytes'+source:source,
        sha256:sha,suite:'ML-DSA-65',issuerSha256:issuer.publicKeySha256,signatureBase64:b64(pq.sign(enc.encode(message),pair.secretKey))};
      await env.BUCKET.put(key,JSON.stringify(seal),{onlyIf:{etagDoesNotMatch:'*'}});
      return json(seal);
    } finally {pair.secretKey.fill(0);}
  }
  return {async fetch(req,env,ctx){
    const url=new URL(req.url),path=url.pathname;
    if(/^\/api\/relay\/(sync|enroll)$/.test(path)&&req.method==='POST')return json({error:'Ed25519 relay closed. Use the published Kyun ML-DSA-65 enrollment and receipt profiles.'},410);
    if(path!==root&&!path.startsWith(root+'/')){
      const start=path==='/api/proof/round-0/start'&&req.method==='POST'&&env.BUCKET;
      let previous;
      // A new start can retire the only full copy before the public index has ever been read.
      if(start) {
        try {
          const head=await readPublic('/api/proof/round-0',env,ctx);
          if(head.status==='complete') {
            await snapshot('/records/round-0/'+head.runId,roundZeroBody(head),env.BUCKET);
            previous=head.runId;
          }
        } catch {return json({error:'The prior research run could not be archived. Retry the start.'},503);}
      }
      const resp=await base.fetch(req,env,ctx);
      if(req.method==='GET'&&resp.ok&&policy.family(path)&&!url.search){
        const headers=new Headers(resp.headers);headers.append('Link','<'+sealUrl(path)+'>; rel="describedby"');return new Response(resp.body,{status:resp.status,headers});
      }
      if(resp.ok&&req.method==='POST'&&['/api/proof/round-0/start','/api/proof/round-0/advance'].includes(path)){
        const run=await resp.clone().json();
        if(run.status==='complete')await snapshot('/records/round-0/'+run.runId,roundZeroBody(run),env.BUCKET);
        // The scheduler may have finished after the pre-start read and before this new head was created.
        const retired=start&&run.recent?.[0];
        if(retired?.status==='complete'&&retired.runId!==previous&&policy.family('/records/round-0/'+retired.runId)){
          const full=await readPublic('/api/proof/round-0/history/'+retired.runId,env,ctx);
          if(full.status==='complete'&&full.runId===retired.runId)await snapshot('/records/round-0/'+full.runId,roundZeroBody(full),env.BUCKET);
        }
      }
      if(resp.ok&&req.method==='POST'&&path==='/api/proof/round-2/submit'){
        const entry=(await resp.clone().json()).entry;
        if(entry)await snapshot('/records/round-2/'+entry.asset+'/'+entry.packetSha256,entry,env.BUCKET);
      }
      return resp;
    }
    if(req.method!=='GET'||url.search)return json({error:'Use the exact GET route without query parameters.'},req.method==='GET'?400:405);
    if(path===root+'/issuer.json')return json(issuer);
    if(!env.BUCKET)return json({error:'Receipt archive unavailable.'},503);
    try {
      if(path===root)return json({schema:'strata.studio.receipt-index/1',operator:issuer.operator,role:issuer.role,issuer:root+'/issuer.json',
        verification:'/proof/receipts/verify.mjs',machineAttestations:'/api/proof/pq01/kyun/ml-dsa-65',receipts:await catalog(env,ctx)});
      const match=/^\/api\/proof\/receipts\/(seal|bytes)(\/.*)$/.exec(path);
      if(!match||!policy.family(match[2]))return json({error:'Unknown problem or receipt route.'},404);
      if(match[1]==='seal')return await getSeal(match[2],env,ctx);
      if(!match[2].startsWith(recordsPrefix))return json({error:'Use the published receipt URL.'},404);
      const bytes=await bytesFor(match[2],env,ctx);return bytes?new Response(bytes,{headers:{'content-type':'application/json'}}):json({error:'Unknown receipt'},404);
    } catch {return json({error:'The evidence source or configured issuer could not be verified.'},503);}
  }};
}
