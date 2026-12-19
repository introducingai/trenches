import {createHash, createPublicKey, verify} from 'node:crypto';

export const profile = 'strata.still.representation-issuer.v1';
export const role = 'representation-issuer-fixture';
export const zero = '0'.repeat(64);
export const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const magic = sha(Buffer.from(profile, 'ascii'));
export const signatureContext = Buffer.from('', 'ascii');
const digestPattern = /^[0-9a-f]{64}$/;
const spkiPrefix = '308207b2300b0609608648016503040312038207a100';
const claimKeys = [
  'chainId', 'collection', 'tokenId', 'revision', 'parent', 'width', 'height',
  'pixelSha256', 'packetSha256', 'packetBytes', 'readerSha256', 'readerBytes', 'keyId',
];

function reject(message) { throw new Error(message); }

function word(value) {
  if (typeof value === 'number' && (!Number.isSafeInteger(value) || value < 0)) reject('Invalid integer');
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^(?:0|[1-9][0-9]{0,77})$/.test(value))) reject('Noncanonical integer');
  const result = BigInt(value).toString(16);
  if (result.length > 64) reject('Value outside uint256');
  return result.padStart(64, '0');
}

function digest(value) {
  if (typeof value !== 'string' || !digestPattern.test(value)) reject('Malformed SHA-256 digest');
  return value;
}

function positive(value) {
  if (!Number.isSafeInteger(value) || value < 1) reject('Invalid byte count or dimension');
  return word(value);
}

// 14 fixed-width ABI words, in the contract's declaration order. All digests use SHA-256.
export function claimBytes(c) {
  if (!c || Object.keys(c).length !== claimKeys.length || !claimKeys.every(k => Object.hasOwn(c, k))) reject('Unexpected claim shape');
  if (typeof c.chainId !== 'string' || typeof c.tokenId !== 'string') reject('Chain and token identifiers must be decimal strings');
  if (typeof c.collection !== 'string' || !/^0x[0-9a-f]{40}$/.test(c.collection)) reject('Invalid collection');
  if (!Number.isSafeInteger(c.revision) || c.revision < 0) reject('Invalid revision');
  const fields = [
    magic, word(c.chainId), c.collection.slice(2).padStart(64, '0'), word(c.tokenId),
    word(c.revision), digest(c.parent), positive(c.width), positive(c.height), digest(c.pixelSha256),
    digest(c.packetSha256), positive(c.packetBytes), digest(c.readerSha256), positive(c.readerBytes), digest(c.keyId),
  ];
  return Buffer.from(fields.join(''), 'hex');
}

export function messageOf(claim) {
  return Buffer.from(sha(claimBytes(claim)), 'hex');
}

function exactBase64(value, bytes) {
  if (typeof value !== 'string' || value.length !== 4 * Math.ceil(bytes / 3)) reject('Invalid base64 length');
  const result = Buffer.from(value, 'base64');
  if (result.length !== bytes || result.toString('base64') !== value) reject('Invalid base64 encoding');
  return result;
}

export function authorityOf(authority, policy) {
  const der = exactBase64(authority.publicKeySpkiBase64, 1974);
  if (!der.subarray(0, 22).equals(Buffer.from(spkiPrefix, 'hex'))) reject('Expected an ML-DSA-65 SPKI');
  const keyId = sha(der.subarray(22));
  if (authority.algorithm !== 'ML-DSA-65' || authority.keyId !== keyId || policy.keyId !== keyId ||
      authority.spkiSha256 !== sha(der)) reject('Unexpected authority or key');
  const key = createPublicKey({key: der, type: 'spki', format: 'der'});
  if (key.asymmetricKeyType !== 'ml-dsa-65') reject('Unexpected signing algorithm');
  return {keyId, key};
}

export const chargedBytes = c => c.packetBytes + c.readerBytes;

export function checkNext(c, prior, identity, policy) {
  if (c.chainId !== policy.chainId || c.collection !== policy.collection || c.keyId !== policy.keyId ||
      c.tokenId !== identity.tokenId || c.width !== identity.width || c.height !== identity.height ||
      c.pixelSha256 !== identity.pixelSha256) reject('Wrong chain, collection, token, authority or pixel identity');
  if (!prior) {
    if (c.revision !== 0 || c.parent !== zero) reject('Invalid genesis revision');
  } else {
    if (c.revision !== prior.revision + 1 || c.parent !== messageOf(prior).toString('hex')) reject('Stale or wrong parent revision');
    if (c.readerSha256 !== prior.readerSha256 || c.readerBytes !== prior.readerBytes) reject('Reader substitution requires a new profile');
    if (chargedBytes(c) >= chargedBytes(prior)) reject('No strict byte improvement');
  }
}

export function checkSignature(entry, signer) {
  const data = messageOf(entry.claim);
  if (entry.claimSha256 !== data.toString('hex')) reject('Claim digest mismatch');
  const sig = exactBase64(entry.signatureBase64, 3309);
  if (!verify(null, data, {key: signer.key, context: signatureContext}, sig)) reject('Invalid ML-DSA-65 signature');
}
