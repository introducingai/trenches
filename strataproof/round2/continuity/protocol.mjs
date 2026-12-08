import { createHash, createPublicKey, verify } from 'node:crypto';

export const profile = 'strata.still.continuity.v1';
export const suite = 'ML-DSA-65';
export const zero = '0'.repeat(96);
export const sha384 = bytes => createHash('sha384').update(bytes).digest('hex');
export const scopeFields = ['chainId','collection','tokenId','legacyHead','pixelSha256','width','height'];
const fields = ['profile','action','suite',...scopeFields,'seq','epoch','parent','signer','successor','rgbSha384','jpegSha384','evidenceSha384'];
export const spkiPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100','hex');

function requireCondition(pass, message) {
  if (!pass) throw new Error(message);
}

function exactKeys(object, expected) {
  requireCondition(object && typeof object === 'object' && !Array.isArray(object) &&
    Object.keys(object).length === expected.length && expected.every(k => Object.hasOwn(object,k)), 'Invalid record shape');
}

function digest(value, length) {
  requireCondition(typeof value === 'string' && value.length === length && !/[^0-9a-f]/.test(value), 'Invalid digest');
}

function base64(text, size) {
  requireCondition(typeof text === 'string' && text.length === 4 * Math.ceil(size/3), 'Invalid base64 length');
  const bytes = Buffer.from(text,'base64');
  requireCondition(bytes.length === size && bytes.toString('base64') === text, 'Invalid base64');
  return bytes;
}

function sequenceNumber(value) {
  requireCondition(Number.isInteger(value) && value >= 0 && value <= 0xffffffff && !Object.is(value,-0), 'Invalid integer');
}

export function claimBytes(claim) {
  exactKeys(claim,fields);
  requireCondition(claim.profile === profile && claim.suite === suite, 'Unsupported profile or suite');
  requireCondition(['open','rotate','renew'].includes(claim.action), 'Unknown action');
  requireCondition(typeof claim.collection === 'string' && /^0x[0-9a-f]{40}$/.test(claim.collection) && claim.collection.length === 42, 'Invalid collection');
  for (const k of ['chainId','tokenId']) {
    const id = claim[k];
    requireCondition(typeof id === 'string' && id.length <= 78 && !/[^0-9]/.test(id) &&
      /^(0|[1-9][0-9]*)$/.test(id) && BigInt(id) < 2n**256n, 'Invalid token scope');
  }
  for (const field of ['seq','epoch','width','height']) sequenceNumber(claim[field]);
  requireCondition(claim.width > 0 && claim.height > 0, 'Invalid dimensions');
  for (const field of ['legacyHead','pixelSha256']) digest(claim[field],64);
  for (const field of ['parent','signer']) digest(claim[field],96);
  if (claim.action === 'rotate') digest(claim.successor,96);
  else requireCondition(claim.successor === '', 'Unexpected successor');
  for (const field of ['rgbSha384','jpegSha384','evidenceSha384']) {
    if (claim.action === 'renew') digest(claim[field],96);
    else requireCondition(claim[field] === '', 'Unexpected evidence');
  }
  // Every permitted field is ASCII and excludes LF. Field order and final LF are part of v1.
  return Buffer.from(fields.map(field => String(claim[field])+'\n').join(''),'ascii');
}

export const claimDigest = claim => Buffer.from(sha384(claimBytes(claim)),'hex');

function frames(parts) {
  const pieces = [];
  for (const value of parts) {
    const content = Buffer.from(value);
    const length = Buffer.alloc(4);
    length.writeUInt32BE(content.length);
    pieces.push(length,content);
  }
  return Buffer.concat(pieces);
}

function evidenceTranscript(legacyRecords) {
  const hash = createHash('sha384');
  hash.update(frames(['strata.still.signed-evidence.v1']));
  for (const legacy of legacyRecords) {
    hash.update(frames([frames(['legacy',legacy.publicKey,legacy.claimBytes,legacy.signature])]));
  }
  return hash;
}

function appendReceipt(hash,record,raws) {
    const signers = record.claim.action === 'rotate' ? [record.claim.signer,record.claim.successor] : [record.claim.signer];
    const parts = ['continuity',claimBytes(record.claim)];
    for (const [index,id] of signers.entries()) parts.push(raws.get(id),base64(record.signatures[index],3309));
    hash.update(frames([frames(parts)]));
}

export function evidenceDigest(legacyRecords,records,descriptors) {
  const raws = new Map(descriptors.map(key => [key.id,base64(key.rawBase64,1952)]));
  const hash = evidenceTranscript(legacyRecords);
  for (const record of records) appendReceipt(hash,record,raws);
  return hash.digest('hex');
}

function publicKeys(descriptors) {
  requireCondition(Array.isArray(descriptors) && descriptors.length > 0 && descriptors.length <= 256, 'Invalid key list');
  const keys = new Map();
  for (const entry of descriptors) {
    exactKeys(entry,['id','rawBase64']);
    const raw = base64(entry.rawBase64,1952);
    const id = sha384(raw);
    requireCondition(id === entry.id && !keys.has(id), 'Public key fingerprint mismatch or duplicate');
    keys.set(id,createPublicKey({key:Buffer.concat([spkiPrefix,raw]),type:'spki',format:'der'}));
  }
  return keys;
}

export function verifyBook(book, trusted, reference) {
  exactKeys(book,['profile','keys','records']);
  requireCondition(book.profile === profile, 'Unknown continuity book');
  digest(trusted.root,96);
  digest(trusted.head,96);
  requireCondition(Array.isArray(book.records) && book.records.length > 0 && book.records.length <= 4096,'Invalid history length');
  const keys = publicKeys(book.keys);
  const raws = new Map(book.keys.map(key => [key.id,base64(key.rawBase64,1952)]));
  const transcript = evidenceTranscript(reference.legacyRecords);
  let signer = trusted.root, parent = zero, epoch = 0;
  const usedKeys = new Set([signer]), history = [];
  for (const [seq,record] of book.records.entries()) {
    exactKeys(record,['claim','signatures']);
    const c = record.claim;
    const message = claimDigest(c);
    requireCondition(scopeFields.every(field => c[field] === reference.scope[field]), 'Wrong legacy scope or pixels');
    requireCondition(c.seq === seq && c.parent === parent, 'Stale sequence or parent');
    requireCondition((seq === 0) === (c.action === 'open'), 'Invalid opening');
    requireCondition(c.signer === signer, 'Wrong active signer');
    const rotating = c.action === 'rotate';
    requireCondition(c.epoch === epoch + (rotating ? 1 : 0), 'Wrong key epoch');
    if (rotating) requireCondition(!usedKeys.has(c.successor), 'Cannot reuse an old key');
    if (c.action === 'renew') {
      requireCondition(c.evidenceSha384 === transcript.copy().digest('hex'), 'Prior signed evidence mismatch');
      requireCondition(c.rgbSha384 === sha384(reference.rgb) && c.jpegSha384 === sha384(reference.jpeg), 'Evidence digest mismatch');
      requireCondition(createHash('sha256').update(reference.rgb).digest('hex') === c.pixelSha256 &&
        reference.rgb.length === c.width*c.height*3,'Reference RGB mismatch');
    }
    const signers = rotating ? [signer,c.successor] : [signer];
    requireCondition(Array.isArray(record.signatures) && record.signatures.length === signers.length, 'Wrong signature count');
    for (const [index,id] of signers.entries()) {
      requireCondition(keys.has(id) && verify(null,message,{key:keys.get(id),context:Buffer.alloc(0)},base64(record.signatures[index],3309)),
        'Invalid ML-DSA-65 signature or missing public key');
    }
    if (rotating) {
      signer = c.successor;
      usedKeys.add(signer);
    }
    appendReceipt(transcript,record,raws);
    parent = message.toString('hex');
    epoch = c.epoch;
    history.push({seq,epoch,action:c.action,head:parent,signer:c.signer});
  }
  requireCondition(parent === trusted.head, 'History differs from the trusted checkpoint');
  requireCondition(keys.size === usedKeys.size,'Unused key in book');
  return {verified:true,profile,scope:reference.scope,activeKey:signer,root:trusted.root,head:parent,epoch,history};
}
