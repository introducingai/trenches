import { ml_dsa65 } from '@noble/post-quantum/ml-dsa.js';

const work = 'strata:captionist:0852:print-rehearsal';
const historicalHash = 'f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab';
const fileNames = [
  'checkpoint.json', 'handoff.json', 'revision.json', 'original.svg', 'revision.svg',
  'handoff.old.sig', 'handoff.new.sig', 'candidate-a.sig', 'candidate-b.sig'
];
const p256 = {name: 'ECDSA', namedCurve: 'P-256'};
const p256Verify = {name: 'ECDSA', hash: 'SHA-256'};
const utf8 = new TextEncoder();

function failure(code, message) {
  const error = new Error(message);
  error.code = code;
  return error;
}

function requireValue(condition, message) {
  if (!condition) throw failure('INVALID_BUNDLE', message);
}

function bytesFromBase64(value) {
  requireValue(typeof value === 'string' && value.length > 0, 'A file or public key is missing.');
  const binary = atob(value);
  requireValue(btoa(binary) === value, 'A file or public key has invalid Base64 encoding.');
  return Uint8Array.from(binary, char => char.charCodeAt(0));
}

function hex(bytes) {
  return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
}

async function sha256(bytes) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));
}

function exactRecord(bytes, keys) {
  const text = new TextDecoder('utf-8', {fatal:true, ignoreBOM:true}).decode(bytes);
  const record = JSON.parse(text);
  requireValue(record !== null && typeof record === 'object' && !Array.isArray(record)
    && Object.keys(record).join('|') === keys.join('|')
    && JSON.stringify(record) + '\n' === text, 'A signed record has an unsupported format.');
  return record;
}

function signedBytes(step, bytes) {
  const prefix = utf8.encode('strata/pass-the-print/' + step + '/v1\n');
  const message = new Uint8Array(prefix.length + bytes.length);
  message.set(prefix);
  message.set(bytes, prefix.length);
  return message;
}

// DER SubjectPublicKeyInfo for id-ml-dsa-65, absent parameters, 1952 key bytes.
// Checking the complete fixed header also verifies the algorithm, lengths, and unused-bit count.
function readMlDsa65Key(spki) {
  const header = '308207b2300b0609608648016503040312038207a100';
  const offset = header.length / 2;
  requireValue(spki.length === offset + ml_dsa65.lengths.publicKey
    && hex(spki.subarray(0, offset)) === header, 'The successor key is not an ML-DSA-65 public key.');
  return spki.subarray(offset);
}

function validPostQuantumSignature(signature, message, key) {
  return signature.length === ml_dsa65.lengths.signature
    && ml_dsa65.verify(signature, message, key);
}

async function verifyFiles(envelopes, checkpointHash) {
  requireValue(envelopes !== null && typeof envelopes === 'object' && !Array.isArray(envelopes)
    && Object.keys(envelopes).length === fileNames.length
    && fileNames.every(name => Object.hasOwn(envelopes, name)), 'The file set is incomplete or includes an unknown file.');
  const files = Object.fromEntries(fileNames.map(name => [name, bytesFromBase64(envelopes[name])]));

  if (await sha256(files['checkpoint.json']) !== checkpointHash)
    throw failure('PIN_MISMATCH', 'The checkpoint fingerprint differs from the one you entered.');

  const c = exactRecord(files['checkpoint.json'], ['type','work','epoch','originalSha256',
    'legacyAlgorithm','legacySpki','successorAlgorithm','successorSpki','policy']);
  const originalHash = await sha256(files['original.svg']);
  requireValue(c.type === 'strata.print.checkpoint.v1' && c.work === work && c.epoch === 0
    && c.originalSha256 === historicalHash && c.originalSha256 === originalHash
    && c.legacyAlgorithm === 'ECDSA-P256-SHA256' && c.successorAlgorithm === 'ML-DSA-65'
    && c.policy === 'both-for-handoff;successor-only-for-revision-1', 'The checkpoint does not describe this print and signing policy.');
  const newKey = readMlDsa65Key(bytesFromBase64(c.successorSpki));
  const oldSpki = bytesFromBase64(c.legacySpki);
  const oldKey = await crypto.subtle.importKey('spki', oldSpki, p256, true, ['verify']);
  const exported = new Uint8Array(await crypto.subtle.exportKey('spki', oldKey));
  requireValue(exported.length === oldSpki.length && exported.every((b,i) => b === oldSpki[i]),
    'The retired public key has a noncanonical encoding.');

  const h = exactRecord(files['handoff.json'], ['type','work','checkpointSha256','epoch','policy']);
  requireValue(h.type === 'strata.print.handoff.v1' && h.work === work
    && h.checkpointSha256 === checkpointHash && h.epoch === 1
    && h.policy === 'successor-only-for-revision-1', 'The handoff does not follow this checkpoint.');
  const handoffBytes = signedBytes('handoff', files['handoff.json']);
  requireValue(files['handoff.old.sig'].length === 64
    && await crypto.subtle.verify(p256Verify, oldKey, files['handoff.old.sig'], handoffBytes)
    && validPostQuantumSignature(files['handoff.new.sig'], handoffBytes, newKey),
    'The handoff is missing a valid signature from one or both keys.');

  const r = exactRecord(files['revision.json'], ['type','work','handoffSha256','epoch','revision','baseSvgSha256','svgSha256']);
  const handoffHash = await sha256(files['handoff.json']);
  const revisionHash = await sha256(files['revision.svg']);
  requireValue(r.type === 'strata.print.revision.v1' && r.work === work && r.epoch === 1 && r.revision === 1
    && r.handoffSha256 === handoffHash && r.baseSvgSha256 === originalHash && r.svgSha256 === revisionHash,
    'The revision, its parent record, or its artwork differs from the approved inputs.');
  const revisionBytes = signedBytes('revision', files['revision.json']);
  const candidates = {};
  for (const id of ['a', 'b']) {
    const signature = files['candidate-' + id + '.sig'];
    const accepted = validPostQuantumSignature(signature, revisionBytes, newKey);
    // This separate diagnostic never authorizes a revision.
    const retiredSignatureValid = signature.length === 64
      && await crypto.subtle.verify(p256Verify, oldKey, signature, revisionBytes);
    candidates[id] = {accepted, retiredSignatureValid};
  }
  return {checkpointHash, originalHash, handoffHash, revisionHash, candidates};
}

export async function strataVerify(files, externalPin) {
  if (typeof externalPin !== 'string' || !/^(?:0x)?[\da-f]{64}$/i.test(externalPin.trim()))
    throw failure('PIN_REQUIRED', 'Enter the 64-character checkpoint fingerprint obtained through another channel.');
  if (!globalThis.crypto?.subtle)
    throw failure('UNSUPPORTED', 'This viewer cannot verify signatures. Open the saved edition in a browser with Web Crypto, or use the offline Node reader.');
  try {
    return await verifyFiles(files, externalPin.trim().replace(/^0x/i, '').toLowerCase());
  } catch (error) {
    if (error.code && typeof error.code === 'string') throw error;
    if (error.name === 'NotSupportedError')
      throw failure('UNSUPPORTED', 'This browser cannot verify the retired P-256 key. Use the offline Node reader.');
    throw failure('INVALID_BUNDLE', 'A signed record, public key, or signature could not be decoded.');
  }
}

globalThis.strataVerify = strataVerify;
