import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

export const WORK = 'strata:captionist:0852:print-rehearsal';
export const ORIGINAL = 'f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab';
export const digest = bytes => createHash('sha256').update(bytes).digest('hex');
export const jsonBytes = value => Buffer.from(JSON.stringify(value) + '\n');
export const signedBytes = (kind, bytes) =>
  Buffer.concat([Buffer.from('strata/pass-the-print/' + kind + '/v1\n'), bytes]);

export function checkpointRecord(legacySpki, successorSpki) {
  return {
    type: 'strata.print.checkpoint.v1', work: WORK, epoch: 0, originalSha256: ORIGINAL,
    legacyAlgorithm: 'ECDSA-P256-SHA256', legacySpki,
    successorAlgorithm: 'ML-DSA-65', successorSpki,
    policy: 'both-for-handoff;successor-only-for-revision-1'
  };
}

export function handoffRecord(pin) {
  return {
    type: 'strata.print.handoff.v1', work: WORK, checkpointSha256: pin,
    epoch: 1, policy: 'successor-only-for-revision-1'
  };
}

export function revisionRecord(handoffSha256, svgSha256) {
  return {
    type: 'strata.print.revision.v1', work: WORK, handoffSha256,
    epoch: 1, revision: 1, baseSvgSha256: ORIGINAL, svgSha256
  };
}

function requireCheck(condition, reason) {
  if (!condition) throw new Error(reason);
}

function matchRecord(bytes, expected, name) {
  requireCheck(bytes.equals(jsonBytes(expected)), name + ' does not match the required record');
}

function importSpki(encoded, requiredType) {
  requireCheck(typeof encoded === 'string', 'Missing checkpoint public key');
  const der = Buffer.from(encoded, 'base64');
  requireCheck(der.toString('base64') === encoded, 'Invalid SPKI base64');
  const key = createPublicKey({ key: der, type: 'spki', format: 'der' });
  requireCheck(key.asymmetricKeyType === requiredType, 'Incorrect checkpoint key algorithm');
  requireCheck(der.equals(key.export({ type: 'spki', format: 'der' })), 'Invalid SPKI encoding');
  if (requiredType === 'ec') {
    requireCheck(key.asymmetricKeyDetails.namedCurve === 'prime256v1', 'Legacy key must be P-256');
  }
  return key;
}

export async function verifyCandidate(directory, pin, candidate) {
  requireCheck(typeof pin === 'string' && /^[a-f0-9]{64}$/.test(pin), 'An external checkpoint SHA-256 is required');
  requireCheck(candidate === 'a' || candidate === 'b', 'Unknown candidate');
  const read = name => readFile(join(directory, name));
  const checkpoint = await read('checkpoint.json');
  requireCheck(digest(checkpoint) === pin, 'Checkpoint fingerprint mismatch');
  const keys = JSON.parse(checkpoint.toString('utf8'));
  matchRecord(checkpoint, checkpointRecord(keys.legacySpki, keys.successorSpki), 'Checkpoint');
  const legacy = importSpki(keys.legacySpki, 'ec');
  const successor = importSpki(keys.successorSpki, 'ml-dsa-65');

  const original = await read('original.svg');
  requireCheck(digest(original) === ORIGINAL, 'Historical SVG fingerprint mismatch');
  const handoff = await read('handoff.json');
  matchRecord(handoff, handoffRecord(pin), 'Handoff');
  const message = signedBytes('handoff', handoff);
  const oldSig = await read('handoff.old.sig');
  requireCheck(oldSig.length === 64 && verify('sha256', message,
    { key: legacy, dsaEncoding: 'ieee-p1363' }, oldSig), 'Handoff lacks valid legacy approval');
  const newSig = await read('handoff.new.sig');
  requireCheck(newSig.length === 3309 && verify(null, message, successor, newSig),
    'Handoff lacks valid successor approval');

  const revision = await read('revision.json');
  const svg = await read('revision.svg');
  const svgSha256 = digest(svg);
  matchRecord(revision, revisionRecord(digest(handoff), svgSha256), 'Revision');
  const signature = await read('candidate-' + candidate + '.sig');
  requireCheck(signature.length === 3309 && verify(null, signedBytes('revision', revision), successor, signature),
    'Revision lacks valid successor authorization');
  return { work: WORK, candidate, checkpointSha256: pin, originalSha256: ORIGINAL, svgSha256, revision: 1 };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [directory, pin, candidate] = process.argv.slice(2);
  if (process.argv.length !== 5 || !/^[a-f0-9]{64}$/.test(pin ?? '') || !['a', 'b'].includes(candidate)) {
    console.error('Usage: node reader.mjs BUNDLE_DIRECTORY EXTERNAL_CHECKPOINT_SHA256 a|b');
    process.exitCode = 2;
  } else {
    try {
      console.log(JSON.stringify({ status: 'accepted', ...await verifyCandidate(directory, pin, candidate) }, null, 2));
    } catch (error) {
      console.error('Rejected: ' + error.message);
      process.exitCode = 1;
    }
  }
}
