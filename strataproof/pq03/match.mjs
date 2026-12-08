// This factory uses only its arguments and standard Worker APIs. Each ledger mutation is conditional.
export function createPQ03Match({rules,cases,engine,createMeter},platform={}) {
  const root='/api/proof/pq03', key='pq03/matches/'+rules.campaign+'/ledger.json';
  const now=platform.now??(()=>new Date().toISOString());
  const entropy=platform.entropy??(()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join(''));
  const error=(status,message)=>Object.assign(Error(message),{httpStatus:status});
  const reply=(body,status=200,more={})=>new Response(JSON.stringify(body),{
    status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff',...more}});
  let sequence=0;
  const rpc=platform.rpc??(async(method,params)=>{
    const id=++sequence;
    const r=await fetch(rules.rpc,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(25000)});
    if(!r.ok)throw Error('RPC unavailable');
    const envelope=await r.json();
    if(envelope.id!==id||envelope.error||!('result' in envelope))throw Error('Incomplete chain observation');
    return envelope.result;
  });
  async function load(bucket){
    const saved=await bucket.get(key);
    if(!saved)return {etag:null,data:{state:'open',rulesSha256:rules.rulesSha256,entries:[],scores:{}}};
    const data=await saved.json();
    if(data.rulesSha256!==rules.rulesSha256)throw error(409,'The stored match belongs to a different rules release.');
    return {etag:saved.etag,data};
  }
  function status(data){
    const scores=Object.fromEntries(Object.entries(data.scores).map(([address,s])=>{
      const cost=s.receipt?.evidence.gasBySet?.heldOut;
      return [address,{state:s.state,checked:s.rows.length,nextCase:s.state==='scoring'?s.rows.length:null,
        reason:s.reason??null,receipt:s.receipt?root+'/receipts/'+s.receipt.sha256+'.json':null,
        adjustedGasPerVerification:cost?.candidate.adjustedGasPerVerification??null,
        meanVerificationGas:cost?.candidate.meanVerificationGas??null,meanPerKeySetupGas:cost?.candidate.meanSetupGas??null,
        improves:s.receipt?.evidence.improves??null}];
    }));
    const qualified=Object.entries(data.scores).filter(([,s])=>s.state==='qualified').map(([address,s])=>({
      address,...s.receipt.evidence.gasBySet.heldOut.candidate
    })).sort((a,b)=>a.numerator-b.numerator||a.address.localeCompare(b.address));
    let rank=0;
    const standings=qualified.map((solver,i)=>{
      if(i===0||solver.numerator!==qualified[i-1].numerator)rank=i+1;
      return {...solver,rank};
    });
    const studio=data.entries.filter(e=>e.operator==='The Trenches studio').length;
    const rosterScope=!data.entries.length?'empty':studio===data.entries.length?'studio-only':studio?'mixed':'external-only';
    return {problem:'PQ-03',campaign:rules.campaign,state:data.state,rulesSha256:data.rulesSha256,
      earliestFreezeAt:rules.earliestFreezeAt,rosterScope,standings,entries:data.entries,freeze:data.freeze??null,
      draw:data.draw??null,heldOut:data.draw?root+'/held-out.json':null,scores,
      receipts:Object.values(data.scores).filter(s=>s.receipt).map(s=>({sha256:s.receipt.sha256,
        receiptUrl:root+'/receipts/'+s.receipt.sha256+'.json'}))};
  }
  async function block(tag='latest'){
    const b=await rpc('eth_getBlockByNumber',[tag,false]);
    if(!b||!/^0x[a-f0-9]{64}$/.test(b.hash)||!/^0x(?:0|[1-9a-f][0-9a-f]*)$/.test(b.number))throw Error('Canonical block unavailable');
    return {number:b.number,hash:b.hash};
  }
  async function code(address,tag){
    const runtime=await rpc('eth_getCode',[address,tag]);
    if(typeof runtime!=='string'||!/^0x(?:[0-9a-fA-F]{2})*$/.test(runtime))throw Error('Invalid runtime observation');
    if(runtime==='0x')return null;
    return engine.sha(engine.unhex(runtime.slice(2)));
  }
  async function chain(){
    if(BigInt(await rpc('eth_chainId',[]))!==46630n)throw Error('Wrong chain');
  }
  async function canonical(anchor){
    if((await block(anchor.number)).hash!==anchor.hash)throw error(409,'Frozen chain block changed. This match cannot score a replacement state.');
  }
  async function entryInput(req){
    if(req.headers.get('content-type')?.split(';')[0]!=='application/json')throw error(415,'Send application/json.');
    if(Number(req.headers.get('content-length'))>1024||!req.body)throw error(400,'Entry must be a JSON object of at most 1024 bytes.');
    const reader=req.body.getReader(),parts=[];let length=0;
    try {for(;;){const {done,value}=await reader.read();if(done)break;length+=value.length;
      if(length>1024){await reader.cancel();throw error(413,'Entry exceeds 1024 bytes.');}parts.push(value);}}
    finally{reader.releaseLock();}
    let value;try{value=JSON.parse(await new Blob(parts).text());}catch{throw error(400,'Invalid JSON entry.');}
    if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(k=>!['address','sourceCommit','runtimeSha256','sourceRepository','keyMode'].includes(k))||
       typeof value.address!=='string'||!/^0x[a-f0-9]{40}$/i.test(value.address)||
       typeof value.runtimeSha256!=='string'||!/^[a-f0-9]{64}$/.test(value.runtimeSha256)||
       typeof value.sourceCommit!=='string'||!/^[a-f0-9]{40}$/.test(value.sourceCommit))
      throw error(400,'Provide address, runtimeSha256 (64 lowercase hex), sourceCommit (40 lowercase hex), and optionally sourceRepository.');
    const keyMode=value.keyMode??'stateless';
    if(!['stateless','prepared'].includes(keyMode))throw error(400,'keyMode must be stateless or prepared.');
    const input={address:value.address.toLowerCase(),runtimeSha256:value.runtimeSha256,sourceCommit:value.sourceCommit,keyMode};
    if(['0x0000000000000000000000000000000000037063','0x0000000000000000000000000000000000037064'].includes(input.address))throw error(400,'Reserved measurement address.');
    if('sourceRepository' in value){
      let url;try{url=new URL(value.sourceRepository);}catch{throw error(400,'Invalid sourceRepository URL.');}
      if(typeof value.sourceRepository!=='string'||value.sourceRepository.length>256||url.protocol!=='https:'||url.username||url.password||url.search||url.hash)throw error(400,'Use an HTTPS repository URL without credentials or query.');
      input.sourceRepository=url.href;
    }
    const trusted=rules.studio.find(x=>x.address===input.address||x.runtimeSha256===input.runtimeSha256);
    if(trusted&&(trusted.address!==input.address||trusted.runtimeSha256!==input.runtimeSha256||
      trusted.keyMode!==input.keyMode||trusted.sourceCommit!==input.sourceCommit||trusted.sourceRepository!==input.sourceRepository)){
      throw error(409,'Studio address and runtime require the exact published studio registration.');
    }
    return {...input,operator:trusted?'The Trenches studio':'unaffiliated',role:trusted?.role??'entrant',name:trusted?.name??null};
  }
  async function enroll(data,request){
    if(data.state!=='open')throw error(409,'Solver roster is frozen.');
    const input=await entryInput(request);
    const prior=data.entries.find(e=>e.address===input.address||e.runtimeSha256===input.runtimeSha256);
    if(prior){
      if(prior.address===input.address&&prior.runtimeSha256===input.runtimeSha256&&prior.sourceCommit===input.sourceCommit&&prior.sourceRepository===input.sourceRepository&&prior.keyMode===input.keyMode)return false;
      throw error(409,'This address or runtime already has a different entry.');
    }
    if(data.entries.length>=rules.maximumSolvers)throw error(409,'Roster capacity reached.');
    await chain();const anchor=await block();
    if(await code(input.address,anchor.number)!==input.runtimeSha256)throw error(422,'Entrant runtime does not match the deployed bytes.');
    await canonical(anchor);
    data.entries.push({...input,enrolledAt:now(),enrollmentBlock:anchor});
    return true;
  }
  async function freeze(data){
    if(data.freeze)return false;
    if(Date.parse(now())<Date.parse(rules.earliestFreezeAt))throw error(409,'The published registration window is still open.');
    if(data.entries.length===0)throw error(409,'A deployed solver must register before freeze.');
    await chain();const anchor=await block();
    if(await code(rules.baseline.address,anchor.number)!==rules.baseline.runtimeSha256)throw Error('Baseline runtime differs from release.');
    if(!data.entries.some(e=>e.address===rules.baseline.address))throw error(409,'The published studio baseline must be registered before freeze.');
    const candidates=[...data.entries].sort((a,b)=>a.address.localeCompare(b.address));
    const accepted=[],excluded=[];
    for(const entry of candidates){
      const matched=(await code(entry.address,anchor.number))===entry.runtimeSha256;
      if(matched)accepted.push(entry);
      else excluded.push({address:entry.address,reason:'Runtime changed since registration'});
    }
    if(!accepted.length)throw error(409,'No solver still has its committed runtime.');
    await canonical(anchor);
    const manifest={schema:'strata.pq03.solver-freeze/1',rulesSha256:rules.rulesSha256,corpusSha256:rules.corpusSha256,
      chainId:46630,anchor,baseline:rules.baseline,solvers:accepted,excluded,frozenAt:now()};
    data.freeze={...manifest,sha256:await engine.hashJSON(manifest)};data.state='frozen';
    return true;
  }
  async function draw(data){
    if(data.draw)return false;
    if(data.state!=='frozen')throw error(409,'Commit the solver freeze before the held-out draw.');
    await canonical(data.freeze.anchor);
    const seed=entropy();
    if(!/^[a-f0-9]{64}$/.test(seed))throw Error('Missing 256-bit draw');
    data.draw={schema:'strata.pq03.held-out-draw/1',freezeSha256:data.freeze.sha256,seed,drawnAt:now(),pairs:3};
    data.state='drawn';return true;
  }
  function members(data,address){
    if(!data.draw)throw error(409,'Draw signatures after freezing before scoring.');
    const entry=data.freeze.solvers.find(e=>e.address===address);
    if(!entry)throw error(404,'Unknown frozen solver.');
    return entry;
  }
  async function score(data,address){
    const entry=members(data,address);
    const s=data.scores[address]??{state:'scoring',rows:[]};if(s.state!=='scoring')return false;
    const anchor=data.freeze.anchor;await chain();await canonical(anchor);
    const index=s.rows.length,vector=cases[index]??await engine.caseAt(data.freeze.sha256,data.draw.seed,index-cases.length);
    const meter=createMeter({rpc,blockTag:anchor.number});
    const row={id:vector.id,source:vector.source,expected:vector.expected};
    try{
      row.candidate=await meter.measureCase({address,keyMode:entry.keyMode,case:vector});
    }catch(failure){
      if(failure.code!=='PQ03_TARGET_FAILURE')throw failure;
      row.candidate=null;
      s.reason=vector.id+': '+failure.message;
    }
    if(row.candidate?.valid!==vector.expected){
      s.state='failed';s.reason??=vector.id+' returned the wrong verdict';
    }else if(vector.source!=='nist-acvp'&&vector.expected){
      row.baseline=address===rules.baseline.address?row.candidate:
        await meter.measureCase({address:rules.baseline.address,keyMode:rules.baseline.keyMode,case:vector});
      if(!row.baseline.valid||row.baseline.keySha256!==row.candidate.keySha256)throw Error('Baseline failed its own valid control');
    }
    await canonical(anchor);
    s.rows.push(row);data.scores[address]=s;
    if(s.state==='scoring'&&s.rows.length===cases.length+6)s.state='qualified';
    if(s.state!=='scoring'){
      const cost=s.state==='qualified'?engine.summarize(s.rows):null;
      const evidence={schema:'strata.pq03.verifier-result/2',problem:'PQ-03',rulesSha256:rules.rulesSha256,
        corpusSha256:rules.corpusSha256,freezeSha256:data.freeze.sha256,draw:data.draw,block:anchor,solver:entry,
        baseline:rules.baseline,method:rules.gasMethod,qualification:s.state,reason:s.reason??null,
        scoredValidSignatures:cost?3:0,measuredValidSignatures:cost?9:0,gasBySet:cost,
        improves:cost?cost.heldOut.candidate.numerator<cost.heldOut.baseline.numerator:null,
        rows:s.rows,completedAt:now()};
      s.receipt={sha256:await engine.hashJSON(evidence),evidence};
    }
    if(data.freeze.solvers.every(e=>['qualified','failed'].includes(data.scores[e.address]?.state)))data.state='complete';
    return true;
  }
  return async function handle(request,env){
    const u=new URL(request.url),p=u.pathname;
    const receipt=/^\/api\/proof\/pq03\/receipts\/([a-f0-9]{64})\.json$/.exec(p), scorePath=/^\/api\/proof\/pq03\/score\/(0x[a-fA-F0-9]{40})$/.exec(p);
    const isRead=[root,root+'/rules.json',root+'/held-out.json'].includes(p)||receipt;
    if(!isRead&&![root+'/entries',root+'/freeze',root+'/draw'].includes(p)&&!scorePath)return reply({error:'Unknown match route.'},404);
    const method=isRead?'GET':'POST';
    if(request.method!==method)return reply({error:'Use '+method},405,{Allow:method});
    if(u.search||(!isRead&&p!==root+'/entries'&&request.body))return reply({error:'Unexpected query or body.'},400);
    if(p===root+'/rules.json')return reply(rules);
    if(!env?.BUCKET)return reply({error:'Durable match storage is unavailable.'},503);
    try{
      const {data,etag}=await load(env.BUCKET);
      if(p===root)return reply(status(data));
      if(receipt){
        const result=Object.values(data.scores).find(s=>s.receipt?.sha256===receipt[1]);
        return result?reply(result.receipt.evidence,200,{'cache-control':'public, max-age=31536000, immutable'}):reply({error:'Unknown receipt.'},404);
      }
      if(p===root+'/held-out.json'){
        if(!data.draw)throw error(409,'Held-out signatures are unavailable until the solver freeze and draw are committed.');
        const vectors=[];for(let i=0;i<6;i++)vectors.push(await engine.caseAt(data.freeze.sha256,data.draw.seed,i));
        return reply({...data.draw,cases:vectors});
      }
      let changed;
      if(p===root+'/entries')changed=await enroll(data,request);
      else if(p===root+'/freeze')changed=await freeze(data);
      else if(p===root+'/draw')changed=await draw(data);
      else changed=await score(data,scorePath[1].toLowerCase());
      if(!changed)return reply(status(data));
      const onlyIf=etag?{etagMatches:etag}:new Headers({'If-None-Match':'*'});
      const saved=await env.BUCKET.put(key,JSON.stringify(data),{onlyIf,httpMetadata:{contentType:'application/json'}});
      if(!saved)return reply({error:'Another request committed first. Read the ledger and retry.'},409);
      return reply(status(data),201);
    }catch(e){return reply({error:e.httpStatus?e.message:'A chain, metering or storage observation failed. The ledger did not advance.'},e.httpStatus??503);}
  };
}
