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
