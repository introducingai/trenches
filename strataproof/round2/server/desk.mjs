// Hosted replay of SSP1 photographic packets. Only a separately authorized NFT revision can be adopted.
const base = '/api/proof/round-2';
const maxBytes = 256 * 1024;
const reply = (data, status = 200, extra = {}) => Response.json(data, {
  status, headers: {'cache-control':'no-store', 'x-content-type-options':'nosniff', ...extra}
});
const condition = item => item ? {etagMatches:item.etag} : {etagDoesNotMatch:'*'};
const digest = async bytes => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), x => x.toString(16).padStart(2,'0')).join('');
class Rejection extends Error {
  constructor(status, message) { super(message); this.status = status; }
}
async function packetFrom(request) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/octet-stream') throw new Rejection(415,'Send the binary SSP1 packet as application/octet-stream.');
  if (!request.body) throw new Rejection(400,'Missing packet.');
  if (Number(request.headers.get('content-length')) > maxBytes) throw new Rejection(413,'Maximum packet size is 256 KiB.');
  const reader = request.body.getReader();
  const buffer = new Uint8Array(maxBytes);
  let size = 0;
  try {
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if (size + value.length > maxBytes) { await reader.cancel(); throw new Rejection(413,'Maximum packet size is 256 KiB.'); }
      buffer.set(value,size); size += value.length;
    }
  } finally { reader.releaseLock(); }
  return buffer.subarray(0,size);
}
async function reserve(bucket, key, request, clock) {
  const slot = Math.floor(clock()/600000);
  for (let i=0;i<5;i++) {
    const item = await bucket.get(key);
    let usage = item && await item.json();
    if (usage?.slot !== slot) usage = {slot,total:0,callers:{},salt:crypto.randomUUID()};
    const addr = request.headers.get('cf-connecting-ip');
    const caller = addr && await digest(new TextEncoder().encode(usage.salt+addr));
    if (usage.total >= 120 || (caller && (usage.callers[caller] || 0) >= 20)) throw new Rejection(429,'Hosted check budget reached. The offline verifier is in the kit.');
    usage.total++;
    if (caller) usage.callers[caller]=(usage.callers[caller] || 0)+1;
    if (await bucket.put(key, JSON.stringify(usage), {onlyIf:condition(item)})) return;
  }
  throw new Rejection(503,'The checker is busy. Please retry.');
}
function pack64(data) {
  let encoded='';
  for (let i=0;i<data.length;i+=8192) encoded+=String.fromCharCode(...data.subarray(i,i+8192));
  return btoa(encoded);
}
// A previously credited entry wins a tie, including across a rules-compatible release.
function bestRecord(stored, studio) {
  if (!stored) return studio;
  if (!studio || stored.receipt.packetBytes <= studio.receipt.packetBytes) return stored;
  return studio;
}
export function createPhotoDesk({work, decodeStill, studioRecords={}, clock=Date.now}) {
  const assets = new Map(work.assets.map(asset=>[asset.id,asset]));
  const root = 'strataproof/still-records/' + work.rulesSha256 + '/';
  const key = asset => root+asset.id;
  return async function handle(request,env) {
    const url = new URL(request.url);
    const part = url.pathname.slice(base.length);
    try {
      if (part === '/work' || part === '' || part === '/') {
        return request.method === 'GET' ? reply(work) : reply({error:'Use GET.'},405,{allow:'GET'});
      }
      const bucket = env?.BUCKET;
      if (part === '/records' && request.method === 'GET') {
        const entries = await Promise.all(work.assets.map(async asset=>{
          const obj = bucket && await bucket.get(key(asset));
          const best=bestRecord(obj && await obj.json(),studioRecords[asset.id]);
          return best?.receipt ?? null;
        }));
        return reply({scope:bucket?'Current independently replayable encodings by asset. NFT adoption is a separate signed action.':'Published research entries. Live record storage is unavailable.',
          liveStorage:Boolean(bucket),entries:entries.filter(Boolean)});
      }
      if (part === '/packet' && request.method === 'GET') {
        const asset = assets.get(url.searchParams.get('asset'));
        if (!asset) throw new Rejection(404,'Unknown photograph.');
        const wanted=url.searchParams.get('sha256'),studio=studioRecords[asset.id];
        let record=studio;
        if (!studio || wanted!==studio.receipt.packetSha256) {
          const obj=bucket && await bucket.get(key(asset));
          record=obj && await obj.json();
          if (!record && !studio) throw new Rejection(404,'No public challenger for this photograph.');
          if (wanted!==record?.receipt.packetSha256) throw new Rejection(410,'This packet is no longer the current record.');
        }
        return new Response(Uint8Array.from(atob(record.packet),c=>c.charCodeAt(0)),{headers:{'content-type':'application/octet-stream','content-disposition':'attachment; filename="candidate.ssp"','cache-control':'no-store','x-content-type-options':'nosniff'}});
      }
      if (!['/check','/submit'].includes(part)) throw new Rejection(404,'Unknown photo research endpoint.');
      if (request.method !== 'POST') return reply({error:'Use POST.'},405,{allow:'POST'});
      if (!bucket) throw new Rejection(503,'Hosted photo checks and submissions are temporarily unavailable.');
      const origin=request.headers.get('origin');
      if (origin && origin!==url.origin) throw new Rejection(403,'Submit from the photo desk or a direct client.');
      const asset = assets.get(url.searchParams.get('asset'));
      if (!asset) throw new Rejection(400,'Choose a photographic fixture from the work packet.');
      const publicPost = part === '/submit';
      const name = request.headers.get('x-strata-contributor');
      if (publicPost && (request.headers.get('x-strata-publish')!=='yes' || !name || !/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,39}$/.test(name) || name.trim()!==name)) throw new Rejection(400,'Publishing requires x-strata-publish: yes and a public x-strata-contributor label of 1–40 characters.');
      const packet = await packetFrom(request);
      if (packet.length<16) throw new Rejection(422,'Truncated photographic packet.');
      const view = new DataView(packet.buffer,packet.byteOffset,16);
      if (view.getUint32(0)!==0x53535031 || view.getUint16(4)!==asset.width || view.getUint16(6)!==asset.height) throw new Rejection(422,'Packet format or dimensions differ from the reference.');
      await reserve(bucket,root+'quota',request,clock);
      let decoded;
      try { decoded=await decodeStill(packet); } catch { throw new Rejection(422,'The packet could not be decoded under SSP1.'); }
      if (decoded.width!==asset.width || decoded.height!==asset.height || decoded.rgb.length!==3*asset.width*asset.height || await digest(decoded.rgb)!==asset.pixelSha256) throw new Rejection(422,'Decoded pixels differ from the reference photograph.');
      const packetSha256 = await digest(packet);
      const result = {verified:true,asset:asset.id,pixelSha256:asset.pixelSha256,packetSha256,packetBytes:packet.length,referenceBytes:asset.referenceBytes,improvementBytes:asset.referenceBytes-packet.length};
      if (!publicPost) return reply(result);
      const storageKey = key(asset);
      for (let i=0;i<5;i++) {
        const old = await bucket.get(storageKey);
        const stored=old && await old.json(), studio=studioRecords[asset.id];
        const previous=bestRecord(stored,studio)?.receipt;
        const duplicate=[stored,studio].find(entry=>entry?.receipt.packetSha256===packetSha256);
        if (duplicate) return reply({...result,accepted:false,duplicate:true,entry:duplicate.receipt});
        if (packet.length>=Math.min(asset.referenceBytes,previous?.packetBytes??Infinity))
          return reply({...result,accepted:false,reason:'A public entry must beat the release and the current record for this photo.'});
        const receipt = {...result,provenance:'public-submission',contributor:name,submittedAt:new Date(clock()).toISOString(),packetUrl:base+'/packet?asset='+encodeURIComponent(asset.id)+'&sha256='+packetSha256};
        if (await bucket.put(storageKey,JSON.stringify({receipt,packet:pack64(packet)}),{onlyIf:condition(old)})) return reply({...result,accepted:true,entry:receipt},201);
      }
      throw new Rejection(503,'Another result arrived concurrently. Retry the same packet.');
    } catch(error) {
      if (error instanceof Rejection) return reply({error:error.message},error.status);
      return reply({error:'The photographic checker is temporarily unavailable.'},503);
    }
  };
}
