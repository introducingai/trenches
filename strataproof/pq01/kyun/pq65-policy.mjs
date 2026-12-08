// Embedded unchanged in the Worker and imported by the public Node verifier.
export function createPolicy() {
  const origin = 'https://strataproof.z3c4.chatgpt.site';
  const base = '/api/proof/pq01/kyun/ml-dsa-65';
  const photoHash = '323e4aae92f26eb00f602fd74354145036c68672b150143fcbd1c8690254bc3b';
  const verbs = Object.freeze({'PQ-01':'regenerated-and-verified','B-01':'schedule-replayed',
    'A-01':'packet-checks-replayed','ARCHIVE-01':'archive-bytes-verified'});
  const hex = bytes => Array.from(bytes, b => b.toString(16).padStart(2,'0')).join('');
  const validHash = value => typeof value === 'string' && value.length === 64 && /^[a-f0-9]{64}$/.test(value);
  function requireHash(value) { if (!validHash(value)) throw Error('Invalid SHA-256 digest'); return value; }
  function decode(value,length) {
    if (typeof value !== 'string' || value.length !== Math.ceil(length/3)*4) throw Error('Invalid base64 length');
    const binary = atob(value);
    if (binary.length !== length || btoa(binary) !== value) throw Error('Invalid base64 encoding');
    return Uint8Array.from(binary,c=>c.charCodeAt(0));
  }
  function publicKey(spki) {
    const der = decode(spki,1974);
    if (hex(der.subarray(0,22)) !== '308207b2300b0609608648016503040312038207a100') throw Error('ML-DSA-65 SPKI required');
    return der.subarray(22);
  }
  function oldKey(spki) {
    const der=decode(spki,44);
    if (hex(der.subarray(0,12)) !== '302a300506032b6570032100') throw Error('Ed25519 predecessor SPKI required');
    return der;
  }
  async function sha(bytes) { return hex(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))); }
  function migration(oldHash,newHash) {
    return JSON.stringify(['strata.kyun.rotate/2',origin,'strata-studio','kyun','Ed25519',requireHash(oldHash),'ML-DSA-65',requireHash(newHash)]);
  }
  function receipt(newHash,problem,hash) {
    if (!Object.hasOwn(verbs,problem)) throw Error('Unregistered problem');
    return JSON.stringify(['strata.kyun.receipt/2',origin,'strata-studio','kyun','ML-DSA-65',requireHash(newHash),problem,verbs[problem],requireHash(hash)]);
  }
  function source(problem,hash,archive) {
    requireHash(hash);
    if (problem==='PQ-01') return '/api/proof/pq01/receipts/'+hash+'.json';
    if (problem==='B-01') return '/api/proof/fleet/receipts/'+hash+'.json';
    if (problem==='A-01' && hash===photoHash) return '/proof/matches/result.json';
    if (problem==='ARCHIVE-01') {
      const entry=archive.find(a=>a.sha256===hash);
      if (entry && typeof entry.path==='string' && /^\/(?:proof|api\/proof|receipts)\/[A-Za-z0-9._/-]+$/.test(entry.path) &&
          new URL(entry.path,origin).pathname===entry.path) return entry.path;
    }
    throw Error('Unregistered receipt source');
  }
  function receiptPath(problem,hash) {
    if (!Object.hasOwn(verbs,problem)) throw Error('Unregistered problem');
    return base+'/receipts/'+problem+'/'+requireHash(hash)+'.json';
  }
  return {origin,base,photoHash,verbs,validHash,decode,publicKey,oldKey,sha,migration,receipt,source,receiptPath};
}
