import { generateKeyPairSync, randomInt, sign } from 'node:crypto';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { checkpointRecord, digest, handoffRecord, jsonBytes, ORIGINAL, revisionRecord, signedBytes } from './reader.mjs';

function publicSpki(key) {
  return key.export({ type: 'spki', format: 'der' }).toString('base64');
}

export function createFixture(original) {
  if (digest(original) !== ORIGINAL) throw new Error('Supply the original Captionist #0852 SVG');
  const legacy = generateKeyPairSync('ec', { namedCurve: 'prime256v1' });
  const successor = generateKeyPairSync('ml-dsa-65');
  const signOld = message => sign('sha256', message, { key: legacy.privateKey, dsaEncoding: 'ieee-p1363' });
  const signNew = message => sign(null, message, successor.privateKey);
  const checkpoint = jsonBytes(checkpointRecord(publicSpki(legacy.publicKey), publicSpki(successor.publicKey)));
  const handoff = jsonBytes(handoffRecord(digest(checkpoint)));
  const originalPaper = '<rect width="240" height="240" fill="#e7d7be"/>';
  const bluePaper = '<rect width="240" height="240" fill="#b7d3f1"/>';
  const source = original.toString('utf8');
  if (!source.includes(originalPaper)) throw new Error('Historical background missing');
  const svg = Buffer.from(source.replace(originalPaper, bluePaper));
  const revision = jsonBytes(revisionRecord(digest(handoff), digest(svg)));
  const handoffMessage = signedBytes('handoff', handoff);
  const revisionMessage = signedBytes('revision', revision);
  const candidates = [signOld(revisionMessage), signNew(revisionMessage)];
  if (randomInt(2)) candidates.reverse();
  return {
    'checkpoint.json': checkpoint, 'original.svg': original, 'handoff.json': handoff,
    'handoff.old.sig': signOld(handoffMessage), 'handoff.new.sig': signNew(handoffMessage),
    'revision.json': revision, 'revision.svg': svg,
    'candidate-a.sig': candidates[0], 'candidate-b.sig': candidates[1]
  };
}

export async function generate(originalFile, output) {
  const files = createFixture(await readFile(originalFile));
  // Creating the directory exclusively prevents replacing a previously published trust anchor.
  await mkdir(output);
  try {
    for (const [name, data] of Object.entries(files)) {
      await writeFile(join(output, name), data, { flag: 'wx' });
    }
  } catch (error) {
    await rm(output, { recursive: true, force: true });
    throw error;
  }
  return digest(files['checkpoint.json']);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [originalFile, output] = process.argv.slice(2);
  if (process.argv.length !== 4) {
    console.error('Usage: node make-fixture.mjs ORIGINAL.svg FRESH_OUTPUT_DIRECTORY');
    process.exitCode = 2;
  } else {
    try {
      console.log(await generate(originalFile, output));
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
