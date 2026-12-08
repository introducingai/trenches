// Embed this factory via toString() in the Worker. The legacy owner-controlled
// enrollment remains the only writer of its public-key slot.
export function createKyunHandler(hosted, isolatedSpki = null) {
  const base = '/api/proof/pq01';
  const endpoint = base + '/kyun';
  const keySlot = 'strataproof-relay/v1/publisher';
  const legacySlot = h => 'strata.pq01.kyun/v1/' + h;
  const isolatedSlot = (identity,h) => 'strata.pq01.kyun.isolated/v1/' + identity + '/' + h;
  const asBytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const utf8 = new TextEncoder();
  const encode = bytes => [...new Uint8Array(bytes)].map(x => x.toString(16).padStart(2,'0')).join('');
  const json = (status,body) => Response.json(body,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
  async function readSmall(req) {
    if (!req.body || Number(req.headers.get('content-length')) > 512) return null;
    const reader = req.body.getReader();
    const bytes = new Uint8Array(512);
    let n = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (n + value.length > bytes.length) { await reader.cancel(); return null; }
      bytes.set(value,n); n += value.length;
    }
    try { return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes.subarray(0,n))); }
    catch { return null; }
  }
  return async function handleKyun(req,env) {
    const url = new URL(req.url);
    if (![endpoint,endpoint+'/isolated',endpoint+'/legacy'].includes(url.pathname)) return null;
    const isolated = url.pathname===endpoint+'/isolated' || (url.pathname===endpoint && isolatedSpki!==null);
    if (!['GET','POST'].includes(req.method)) return json(405,{error:'GET or POST required'});
    if (url.search) return json(400,{error:'Query parameters are not supported'});
    if (!env.BUCKET) return json(503,{error:'Kyun enrollment store unavailable'});
    try {
      const legacyKey = isolated ? null : await env.BUCKET.get(keySlot);
      const spki = isolated ? isolatedSpki : legacyKey && await legacyKey.text();
      const enrolledPublisher = spki ? encode(await crypto.subtle.digest('SHA-256',asBytes(spki))) : null;
      const slot = isolated ? h => isolatedSlot(enrolledPublisher,h) : legacySlot;
      const status = await hosted(new Request(url.origin+base),env);
      if (!status?.ok) return json(503,{error:'Hosted match status unavailable'});
      const head = await status.json();
      const hash = head.latest?.receiptSha256;
      const complete = head.state==='complete' && /^[a-f0-9]{64}$/.test(hash || '');
      if (req.method==='GET') {
        const saved = complete && enrolledPublisher && await env.BUCKET.get(slot(hash));
        return json(200,{schema:'strata.pq01.kyun-status/1',publisherSource:isolated?'dedicated-pin':'legacy-relay',enrolledPublisher,
          latestReceiptSha256:complete ? hash : null,attestation:saved ? await saved.json() : null});
      }
      if (!enrolledPublisher) return json(401,{error:'Owner enrollment required'});
      if (!complete) return json(409,{error:'A completed PQ-01 match is required'});
      const data = await readSmall(req);
      if (!data || Object.keys(data).sort().join(',')!=='receiptSha256,signature' ||
          typeof data.signature!=='string' || !/^[A-Za-z0-9+/]{86}==$/.test(data.signature)) return json(400,{error:'Invalid attestation'});
      if (data.receiptSha256!==hash) return json(409,{error:'Receipt is not the current completed match'});
      const message = JSON.stringify(['strata.pq01.kyun-replay/1',url.origin,hash,'regenerated-and-verified']);
      const pub = await crypto.subtle.importKey('spki',asBytes(spki),'Ed25519',false,['verify']);
      if (!await crypto.subtle.verify('Ed25519',pub,asBytes(data.signature),utf8.encode(message))) return json(401,{error:'Unrecognized publisher signature'});
      const record = {message,signature:data.signature,publisherSpki:spki,publisherSha256:enrolledPublisher,receivedAt:new Date().toISOString()};
      const saved = await env.BUCKET.put(slot(hash),JSON.stringify(record),{onlyIf:new Headers({'If-None-Match':'*'})});
      if (saved) return json(201,{attestation:record});
      const prior = await env.BUCKET.get(slot(hash));
      if (!prior) return json(503,{error:'Retry receipt readback'});
      const existing = await prior.json();
      if (existing.publisherSpki!==spki || existing.message!==message || existing.signature!==data.signature) return json(409,{error:'A different replay is already registered'});
      return json(200,{attestation:existing});
    } catch { return json(503,{error:'Kyun replay service unavailable'}); }
  };
}
