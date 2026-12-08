// Also distributed verbatim with the offline verifier. Origin-relative routes are protocol fields.
export function receiptPolicy(pins) {
  const digest = /^[a-f0-9]{64}$/;
  const families = new Map(Object.entries({
    'FLEET-ARCHIVE': /^\/receipts\/[a-f0-9]{64}\.json$/,
    'A-01': /^\/proof\/matches\/(result|replay)\.json$/,
    'PQ-01': /^(?:\/api\/proof\/pq01\/receipts\/[a-f0-9]{64}\.json|\/proof\/pq-01\/(?:reference|hosted-crosscheck|kyun\/ed25519|gas\/(?:robinhood|local)|adoption\/(?:benchmark|projections|conformance\/(?:local|robinhood))|recurring\/(?:robinhood-comparison|captionist-five)|press\/(?:creation-split|local-rehearsal|public-estimate|robinhood-receipt|batch-cap|local-cap-control))\.json)$/,
    'CAPTIONIST-0852': /^\/proof\/pq-01\/press\/historical-cap\.json$/,
    'KYUN-RUN': /^\/proof\/pq-01\/press\/kyun-run\.json$/,
    'B-01': /^\/api\/proof\/fleet\/receipts\/[a-f0-9]{64}\.json$/,
    'PQ-03': /^(?:\/proof\/pq-03\/(?:rules|rules-v2|rules-v3|prior-art-benchmark|prior-art-deployments|original-block-replay|corpus|reference-check|evm-qualification|baseline-observation|studio-deployments|studio-preflight|zknox-65-replay)\.json|\/api\/proof\/pq03\/receipts\/[a-f0-9]{64}\.json)$/,
    'PQ-02': /^\/proof\/pq-02\/conformance\.json$/,
    'ROUND-0': /^\/records\/round-0\/(?:replay|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/,
    'ROUND-1': /^(?:\/proof\/round-1\/[a-z0-9-]+\.json|\/api\/proof\/round-1\/entries\/[a-f0-9]{64}|\/records\/round-1\/(?:baseline|starter|reference|minimum))$/,
    'PREDICTOR-1': /^(?:\/api\/proof\/round-1\/predictors\/entries\/[a-f0-9]{64}|\/records\/predictor-1\/reference)$/,
    'ROUND-2': /^(?:\/proof\/round-2\/(?:[a-z0-9-]+\/)+[a-z0-9-]+\.json|\/records\/round-2\/[a-z0-9-]+\/[a-f0-9]{64})$/
  }));
  const fixed=new Map(pins.map(row=>[row.path,row.sha256]));
  function family(source) {
    if(typeof source!=='string'||source.length>200||/[\s?#%\\]/.test(source))return null;
    if((source.startsWith('/proof/')||source.startsWith('/receipts/'))&&!fixed.has(source))return null;
    for(const [problem,pattern] of families)if(pattern.test(source))return problem;
    return null;
  }
  function message(problem,source,sha,key) {
    if(!family(source)||family(source)!==problem||!digest.test(sha)||!digest.test(key)||(fixed.has(source)&&fixed.get(source)!==sha))throw Error('Unrecognized receipt or digest');
    if(problem==='PQ-03'&&source.startsWith('/api/')&&!source.endsWith('/'+sha+'.json'))throw Error('Unexpected result digest');
    return 'STRATA/'+problem+'/HOSTED-EVIDENCE/1\nissuer-sha256='+key+'\nsource='+source+'\nsha256='+sha+'\n';
  }
  return {family,message,problemIds:[...families.keys()],fixed};
}
