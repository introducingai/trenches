import {createHash, createPublicKey, verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';

const roundRoot = new URL('../', import.meta.url);
const fixture = new URL('release-attestation.json', import.meta.url);
const keyPin = 'b09560b2d437df66279400e392b5308c7c7b371f6638736accd326da257c3cff';
const context = 'strata.round1.research-release.v1';
const round = 'strata/round-1/chain-native-motion/1';
const files = [
  'science/S1.md',
  'science/round-one.mjs',
  'bench/work-fixtures.json',
  'lab/holdout.mjs',
  'lab/predictor-engine.mjs',
  'lab/predictor-reader.mjs',
  'lab/predictors.json',
  'evm/fused/FusedMotion.sol',
  'evm/fused/fused-deployments.json',
  'evm/fused/fused-evidence.json',
];
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Fixed paths and field order define the bytes of this versioned, line-oriented profile.
export async function buildStatement(root = roundRoot) {
  const lines = [
    'STRATA-RESEARCH-RELEASE/1',
    'algorithm ML-DSA-65',
    'role research-release-fixture',
    'round ' + round,
    'revision 1',
    'public-key-spki-sha256 ' + keyPin,
  ];
  for (const file of files) {
    const data = await readFile(new URL(file, root));
    lines.push('sha256 ' + sha256(data) + '  ' + file);
  }
  return lines.join('\n') + '\n';
}

function readBase64(value, length, label) {
  if (typeof value !== 'string' || value.length !== 4 * Math.ceil(length / 3)) {
    throw Error('Invalid ' + label + ' length.');
  }
  const bytes = Buffer.from(value, 'base64');
  if (bytes.length !== length || bytes.toString('base64') !== value) throw Error('Invalid ' + label + ' encoding.');
  return bytes;
}

export async function verifyRelease(envelope, root = roundRoot) {
  const names = ['context', 'profile', 'publicKeySpkiDerBase64', 'signatureBase64', 'statement'];
  if (!envelope || Object.keys(envelope).sort().join(',') !== names.join(',') ||
      envelope.profile !== 'strata.research-release-attestation/1' || envelope.context !== context ||
      typeof envelope.statement !== 'string' || Buffer.byteLength(envelope.statement) > 4096) {
    throw Error('Unknown release attestation profile or context.');
  }
  const spki = readBase64(envelope.publicKeySpkiDerBase64, 1974, 'ML-DSA-65 public key');
  if (sha256(spki) !== keyPin) throw Error('Unexpected fixture key.');
  const key = createPublicKey({key: spki, format: 'der', type: 'spki'});
  const signature = readBase64(envelope.signatureBase64, 3309, 'ML-DSA-65 signature');
  if (key.asymmetricKeyType !== 'ml-dsa-65' ||
      !verify(null, Buffer.from(envelope.statement, 'utf8'), {key, context: Buffer.from(context)}, signature)) {
    throw Error('Invalid ML-DSA-65 research-release signature.');
  }
  if (envelope.statement !== await buildStatement(root)) throw Error('Local file digests or release scope differ from the signed statement.');
  return {
    verified: true,
    round,
    role: 'research-release-fixture',
    digestCheckedFiles: files.length,
    signatureBytes: signature.length,
    publicKeySpkiSha256: keyPin,
    statementSha256: sha256(Buffer.from(envelope.statement, 'utf8')),
  };
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  try {
    const envelope = JSON.parse(await readFile(fixture, 'utf8'));
    console.log(JSON.stringify(await verifyRelease(envelope), null, 2));
  } catch (error) {
    console.error('Attestation check failed:', error.message);
    process.exitCode = 1;
  }
}
