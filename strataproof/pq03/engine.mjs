// Portable factory, embedded verbatim in the hosted release and used in public replays.
export function createPQ03Engine(pqCrypto) {
  const encoder=new TextEncoder();
  const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
  const bytes=value=>Uint8Array.from(value.match(/../g),b=>Number.parseInt(b,16));
  const digest=async value=>new Uint8Array(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
  const sha=async value=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',value)));
  let cachedDraw=null;
  const pairs=new Map();
  async function caseAt(freezeSha256,seed,index) {
    if(!/^[a-f0-9]{64}$/.test(freezeSha256)||!/^[a-f0-9]{64}$/.test(seed)||!Number.isInteger(index)||index<0||index>5)throw Error('Invalid held-out draw');
    const pair=Math.floor(index/2)+1,draw=freezeSha256+'/'+seed;
    if(cachedDraw!==draw){pairs.clear();cachedDraw=draw;}
    if(pairs.has(pair))return pairs.get(pair)[index%2];
    const body='freeze-sha256='+freezeSha256+'\nseed='+seed+'\ncase='+pair+'\n';
    const key=pqCrypto.keygen(await digest('STRATA/PQ-03/HELD-OUT-KEY/1\n'+body));
    const message=await digest('STRATA/PQ-03/HELD-OUT-MESSAGE/1\n'+body);
    const signature=pqCrypto.sign(message,key.secretKey);
    const altered=new Uint8Array(message);altered[0]^=1;
    if(!pqCrypto.verify(signature,message,key.publicKey)||pqCrypto.verify(signature,altered,key.publicKey))throw Error('Internal held-out signature check failed');
    const common={source:'held-out',pk:hex(key.publicKey),context:'',signature:hex(signature)};
    const rows=[{id:'held-out-'+pair+'-valid',...common,message:hex(message),expected:true},
      {id:'held-out-'+pair+'-altered',...common,message:hex(altered),expected:false}];
    if(cachedDraw===draw)pairs.set(pair,rows);
    return rows[index%2];
  }
  function summarize(rows) {
    function aggregate(group) {
      const sum=field=>group.reduce((n,r)=>n+r.candidate[field],0);
      const verificationGas=sum('verificationGas'),setupGas=sum('setupGas');
      const count=group.length,numerator=16*verificationGas+setupGas,denominator=16*count;
      return {count,verificationGas,setupGas,meanVerificationGas:verificationGas/count,
        meanSetupGas:setupGas/count,numerator,denominator,adjustedGasPerVerification:numerator/denominator};
    }
    const valid=rows.filter(r=>r.expected===true&&r.candidate?.valid===true&&r.source!=='nist-acvp');
    const held=valid.filter(r=>r.source==='held-out'),captionist=valid.filter(r=>r.source==='captionist');
    if(held.length!==3||new Set(held.map(r=>r.candidate.keySha256)).size!==3||
       captionist.length!==6||rows.length!==27)throw Error('Incomplete per-key comparison');
    return {heldOut:aggregate(held),captionist:aggregate(captionist),combined:aggregate(valid)};
  }
  function prizeBar(required,scores) {
    const comparators=required.map(({address,name,role})=>{
      const score=scores[address];
      return {address,name,role,state:score?.state??'pending',numerator:score?.numerator??null,receipt:score?.receipt??null};
    });
    const ready=comparators.every(c=>c.state==='qualified'&&Number.isSafeInteger(c.numerator));
    const numerator=ready?Math.min(...comparators.map(c=>c.numerator)):null;
    const state=ready?'ready':comparators.some(c=>c.state==='failed')?'blocked':'pending';
    return {state,comparators,numerator,denominator:48,adjustedGasPerVerification:ready?numerator/48:null,
      leaders:ready?comparators.filter(c=>c.numerator===numerator).map(c=>c.address):[]};
  }
  function eligibility(entry,entries,scores,bar) {
    if(entry.role!=='entrant')return {state:'ineligible-comparator'};
    const score=scores[entry.address];
    if(score?.state==='failed')return {state:'failed-qualification'};
    if(score?.state!=='qualified'||bar.state!=='ready')return {state:'awaiting-comparisons'};
    if(score.numerator>=bar.numerator)return {state:'did-not-beat-bar'};
    for(const upstream of entry.upstreams??[]){
      const comparator=entries.find(e=>e.address===upstream.comparatorAddress&&e.address!==entry.address);
      const sources=comparator?[comparator,...(comparator.verifierSources??[])]:[];
      const original=sources.some(s=>s.sourceRepository===upstream.sourceRepository&&s.sourceCommit===upstream.sourceCommit);
      const result=scores[comparator?.address];
      if(!original||result?.state!=='qualified')return {state:'upstream-unconfirmed',upstream};
      if(score.numerator>=result.numerator)return {state:'did-not-beat-upstream',upstream};
    }
    return {state:'pending-source-review'};
  }
  return {caseAt,summarize,prizeBar,eligibility,sha:async value=>sha(new Uint8Array(value)),hashJSON:async obj=>hex(await digest(JSON.stringify(obj))),unhex:bytes};
}
