import assert from 'node:assert/strict';
import {createPublicKey, generateKeyPairSync, sign, verify} from 'node:crypto';
import {appendFile, copyFile, mkdir, mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, sep} from 'node:path';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {verifyRelease} from './verify.mjs';

const envelope = JSON.parse(await readFile(new URL('release-attestation.json', import.meta.url), 'utf8'));
const statement = Buffer.from(envelope.statement);
const signature = Buffer.from(envelope.signatureBase64, 'base64');
const key = createPublicKey({key: Buffer.from(envelope.publicKeySpkiDerBase64, 'base64'), format: 'der', type: 'spki'});

test('the pinned specimen binds ten real corpus, reader and rules files', async () => {
  const result = await verifyRelease(envelope);
  assert.equal(result.verified, true);
  assert.equal(result.digestCheckedFiles, 10);
  assert.equal(result.signatureBytes, 3309);
});

test('the signature fails for other contexts, roles, rounds, revisions and signature bytes', async () => {
  assert.equal(verify(null, statement, key, signature), false);
  assert.equal(verify(null, statement, {key, context: Buffer.from('strata.press')}, signature), false);
  for (const [from, to] of [['research-release-fixture','mint'], ['round-1/', 'round-0/'], ['revision 1', 'revision 2']]) {
    await assert.rejects(verifyRelease({...envelope, statement: envelope.statement.replace(from,to)}), /Invalid ML-DSA/);
  }
  const altered = Buffer.from(signature);
  altered[0] ^= 1;
  await assert.rejects(verifyRelease({...envelope, signatureBase64: altered.toString('base64')}), /Invalid ML-DSA/);
  await assert.rejects(verifyRelease({...envelope, context: ''}), /profile or context/);
  await assert.rejects(verifyRelease({...envelope, mayMint: true}), /profile or context/);
});

test('substituting another key and its own valid signature fails the trust pin', async () => {
  const {publicKey, privateKey} = generateKeyPairSync('ml-dsa-65');
  const context = Buffer.from(envelope.context);
  const otherSignature = sign(null, statement, {key: privateKey, context});
  assert.equal(verify(null, statement, {key: publicKey, context}, otherSignature), true);
  const other = {...envelope,
    publicKeySpkiDerBase64: publicKey.export({type: 'spki', format: 'der'}).toString('base64'),
    signatureBase64: otherSignature.toString('base64'),
  };
  await assert.rejects(verifyRelease(other), /Unexpected fixture key/);
});

test('one byte added to the actual reader file invalidates the signed release', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'strata-attestation-'));
  t.after(() => rm(dir, {recursive:true, force:true}));
  const root = pathToFileURL(dir + sep);
  const original = new URL('../', import.meta.url);
  const paths = [...envelope.statement.matchAll(/^sha256 [0-9a-f]{64}  ([A-Za-z0-9./-]+)$/gm)].map(match => match[1]);
  assert.equal(paths.length, 10);
  for (const file of paths) {
    await mkdir(join(dir, dirname(file)), {recursive:true});
    await copyFile(new URL(file,original), new URL(file,root));
  }
  assert.equal((await verifyRelease(envelope,root)).verified,true);
  await appendFile(new URL('lab/predictor-reader.mjs',root), '\n');
  await assert.rejects(verifyRelease(envelope,root), /Local file digests/);
});
