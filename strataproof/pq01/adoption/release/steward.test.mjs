import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import test from 'node:test';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { statement, verifyAuthorization } from './steward.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');

// This ephemeral test key signs a fixed unit-test manifest outside the adoption packet.
// No generated key, signature or checkpoint is exported or written to the release.
test('two verifiers agree on the fixed purpose, candidate, public key and external authority checkpoint', () => {
  const {privateKey, publicKey} = generateKeyPairSync('ml-dsa-65');
  const message = statement(Buffer.from('isolated unit-test fixture'));
  const publicKeyPem = publicKey.export({format:'pem',type:'spki'});
  const signature = sign(null, message, privateKey);
  function makeInput(overrides = {}, checkpointFields = {}) {
    const m = overrides.message ?? message;
    const bytes = Buffer.from(JSON.stringify({
      schema:'strata.steward-checkpoint/1',releaseId:'strata/pq-01/testnet-press/adoption/1',chainId:46630,
      role:'protocol-steward',suite:'ML-DSA-65',previousAdoption:null,statementSha256:sha(m),
      stewardSpkiSha256:sha(publicKey.export({format:'der',type:'spki'})),...checkpointFields
    }));
    return {message:m,checkpointBytes:bytes,expectedPin:sha(bytes),publicKeyPem,signature,...overrides};
  }
  const valid = makeInput();
  assert.equal(verifyAuthorization(valid).verified, true);
  const scratch = mkdtempSync(join(tmpdir(), 'strata-steward-unit-'));
  try {
    for (const [name, data] of Object.entries({message,checkpoint:valid.checkpointBytes,key:publicKeyPem,sig:signature})) {
      writeFileSync(join(scratch,name), data);
    }
    const script = "import sys;from pathlib import Path;sys.path.insert(0,sys.argv[1]);from crosscheck import authorize;d=Path(sys.argv[2]);authorize((d/'message').read_bytes(),d/'checkpoint',sys.argv[3],d/'key',d/'sig')";
    const invoke = () => execFileSync('python3',['-B','-c',script,fileURLToPath(new URL('.',import.meta.url)),scratch,valid.expectedPin],{stdio:'pipe'});
    invoke();
    writeFileSync(join(scratch,'sig'), Buffer.alloc(3309));
    assert.throws(invoke);
  } finally { rmSync(scratch,{recursive:true,force:true}); }
  assert.throws(()=>verifyAuthorization(makeInput({expectedPin:'0'.repeat(64)})));
  for (const checkpointFields of [{role:'archivist'},{chainId:1},{previousAdoption:'0'.repeat(64)},{stewardSpkiSha256:'0'.repeat(64)},{statementSha256:'0'.repeat(64)},{extraField:true}]) {
    assert.throws(()=>verifyAuthorization(makeInput({},checkpointFields)));
  }
  assert.throws(()=>verifyAuthorization(makeInput({message:statement(Buffer.from('different fixture'))})));
  assert.throws(()=>verifyAuthorization(makeInput({signature:Buffer.alloc(3309)})));
  const otherPem = generateKeyPairSync('ml-dsa-65').publicKey.export({format:'pem',type:'spki'});
  assert.throws(()=>verifyAuthorization(makeInput({publicKeyPem:otherPem})));
  const receipt = Buffer.from('STRATA/PQ-01/HOSTED-EVIDENCE/1\nexample\n');
  assert.throws(()=>verifyAuthorization(makeInput({message:receipt,signature:sign(null,receipt,privateKey)})));
  const foreign = sign(null,message,{key:privateKey,context:Buffer.from('fixture-only')});
  assert.throws(()=>verifyAuthorization(makeInput({signature:foreign})));
});
