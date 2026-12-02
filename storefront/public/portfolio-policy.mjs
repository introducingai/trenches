export function validateHolding(record, registration, holder) {
  if(record.chainId!==registration.chainId ||
     record.contract?.toLowerCase()!==registration.address.toLowerCase() ||
     String(record.tokenId)!==String(registration.tokenId) ||
     !/^0x[0-9a-f]{40}$/i.test(record.owner||'') ||
     !/^\d+$/.test(String(record.block)) ||
     typeof record.locked!=='boolean') throw Error('Invalid ownership record');
  if(record.locked===registration.transferable) throw Error('Transfer policy mismatch');
  return record.owner.toLowerCase()===holder.toLowerCase();
}
export async function verifyCanaryImage(record, registration) {
  if(typeof record.image!=='string' || record.image.length>1500000 ||
     !record.image.startsWith('data:image/svg+xml;base64,')) throw Error('Invalid artwork');
  const bytes=Uint8Array.from(atob(record.image.split(',')[1]),c=>c.charCodeAt(0));
  const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
  if(digest!==registration.imageSha256) throw Error('Artwork requires review');
  return record.image;
}

const address = v => typeof v==='string' && /^0x[0-9a-f]{40}$/i.test(v) && !/^0x0{40}$/i.test(v);
const same = (a,b) => address(a)&&address(b)&&a.toLowerCase()===b.toLowerCase();
export function registerProfiles(canaries, pairs=[]) {
  const profiles=canaries.map(registration=>({id:'canary-'+registration.kind, custody:'wallet', registration}));
  profiles.push(...pairs.map(pair=>({...pair,custody:'trench'})));
  if(new Set(profiles.map(p=>p.id)).size!==profiles.length)throw Error('Duplicate profile');
  return Object.freeze(profiles.map(Object.freeze));
}
export function resolvePair(profile, proof, holder) {
  if(!profile.trench || !profile.resident) return {state:'not-configured'};
  if(!proof) return {state:'unavailable'};
  if(!/^0x[0-9a-f]{64}$/i.test(proof.blockHash||''))return {state:'invalid'};
  try {
    if(!address(holder)||!address(proof.desk)||same(proof.desk,profile.trench.address)||same(proof.desk,profile.resident.address)||same(proof.desk,proof.holder)||!same(proof.residentContract,profile.resident.address)||
       !same(proof.trench.owner,proof.holder)||!same(proof.resident.owner,proof.desk)||
       profile.trench.chainId!==profile.resident.chainId||
       String(proof.trench.block)!==String(proof.resident.block)||
       String(proof.block)!==String(proof.trench.block)||
       !same(proof.pairContract,profile.trench.address)||
       profile.trench.transferable!==true||profile.resident.transferable!==false)throw Error('Invalid pair');
    const owned=validateHolding(proof.trench,profile.trench,holder);
    if(!validateHolding(proof.resident,profile.resident,proof.desk))throw Error('Invalid custody');
    return {state:owned?'confirmed':'not-owned',effectiveHolder:proof.trench.owner,custodian:proof.desk,
      block:proof.block,blockHash:proof.blockHash,transferPolicy:'trench-only',artwork:'unverified',replay:'pending'};
  } catch {return {state:'invalid'};}
}
export async function readProfile(profile, holder, read) {
  if(profile.custody==='trench'&&(!profile.trench||!profile.resident||!profile.readUrl))return {state:'not-configured'};
  let record;
  try {record=await read(profile);}catch{return {state:'unavailable'};}
  if(profile.custody==='trench')return {...resolvePair(profile,record,holder),record};
  try {
    if(!validateHolding(record,profile.registration,holder))return {state:'not-owned'};
    let image=null;
    try{image=await verifyCanaryImage(record,profile.registration);}catch{}
    return {state:'confirmed',record,registration:profile.registration,image};
  } catch{return {state:'invalid'};}
}

// Resolve only candidates supported by an explicitly registered custody adapter.
// The reference pair supports token 1; collection adapters must supply their own resolver.
export async function resolveDiscoveredPairs(snapshot, registration, holder, adapter, read) {
 if(!address(holder)||snapshot?.state!=='candidate-only'||!Array.isArray(snapshot.assets)||!/^\\d+$/.test(String(snapshot.block))||!/^0x[0-9a-f]{64}$/i.test(snapshot.blockHash||''))throw Error('Invalid discovery snapshot');
 const seen=new Set(), results=[];
 for(const asset of snapshot.assets){
  if(asset.state!=='candidate'||asset.chainId!==registration.chainId||!same(asset.contract,registration.address)||!same(asset.owner,holder)||String(asset.block)!==String(snapshot.block)||! /^(0|[1-9]\\d*)$/.test(String(asset.tokenId)))throw Error('Invalid candidate');
  const id=String(asset.tokenId);
  if(seen.has(id))throw Error('Duplicate candidate');
  seen.add(id);
  const profile=adapter(id);
  if(!profile){results.push({tokenId:id,state:'not-configured'});continue;}
  if(profile.custody!=='trench'||profile.trench?.chainId!==registration.chainId||!same(profile.trench.address,registration.address)||String(profile.trench.tokenId)!==id)throw Error('Adapter identity mismatch');
  results.push({tokenId:id,profile,...await readProfile(profile,holder,read)});
 }
 return results;
}
