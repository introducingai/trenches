import assert from 'node:assert/strict';
import { createHash, createPublicKey, verify } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pqCrypto } from '../../host/crypto/vendor.mjs';

const root = new URL('../../../', import.meta.url);
const local = new URL('./', import.meta.url);
const releaseId = 'strata/pq-01/testnet-press/adoption/1';
const role = 'protocol-steward';
const suite = 'ML-DSA-65';
const chainId = 46630;
const sha = data => createHash('sha256').update(data).digest('hex');
const read = file => readFile(new URL(file, root));
const json = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const tx = /^0x[0-9a-f]{64}$/i;
const address = /^0x[0-9a-f]{40}$/i;
const asAddress = value => { assert.match(value, address); return value.toLowerCase(); };
const benchmark = 'pq01/adoption/benchmark/robinhood.json';
const conformance = 'pq01/adoption/conformance/local.json';
const replay = 'pq01/adoption/conformance/robinhood.json';
const artifact = 'pq01/adoption/contract/artifact.json';
const upstream = 'pq03/prior-art/entry.json';
const previous = 'pq01/recurring/robinhood-comparison.json';
const observations = 'pq03/prior-benchmark/robinhood-comparison.json';
const files = [
  'matches/charter.md', 'pq01/press/local-rehearsal.json', previous, upstream, observations, 'pq03/prior-deploy/deployments.json',
  'pq03/zknox/README.md', 'pq03/zknox/PriorArt65.sol', 'pq03/zknox/artifact.json',
  ...['ZKNOX', 'SHAKE', 'SSTORE2', 'INTERFACEVERIFIER'].map(name => 'pq03/zknox/vendor/LICENSE-' + name),
  'pq01/adoption/contract/PreparedFinitePress.sol', 'pq01/adoption/contract/compile.cjs',
  'pq01/adoption/contract/README.md', artifact, benchmark, conformance, replay,
  'pq01/adoption/conformance/local.mjs', 'pq01/adoption/conformance/verify.mjs', 'pq01/adoption/conformance/expired-cap17.json',
  'pq01/adoption/release/steward.mjs', 'pq01/adoption/release/crosscheck.py'
];

// One line pattern for one initial, testnet-scoped release. Receipts use different domains.
function statementForHash(manifestHash) {
  return Buffer.from([
    'STRATA/PQ-01/STEWARD-ADOPTION/1', 'intent=adopt', 'role=' + role, 'suite=' + suite,
    'release=' + releaseId, 'chain-id=' + chainId, 'previous-adoption=genesis',
    'manifest-sha256=' + manifestHash, ''
  ].join('\n'), 'ascii');
}

export const statement = manifestBytes => statementForHash(sha(manifestBytes));

export async function buildCandidate() {
  const contents = new Map(await Promise.all(files.map(async path => [path, await read(path)])));
  const obj = path => JSON.parse(contents.get(path));
  const run = obj(benchmark), localChecks = obj(conformance), live = obj(replay);
  const built = obj(artifact), origin = obj(upstream), old = obj(previous);
  assert.equal(run.schema, 'strata.pq01.zknox-eight.mined/1');
  assert.equal(localChecks.schema, 'strata.pq01.adoption.policy-conformance/1');
  assert.equal(live.schema, 'strata.pq01.adoption.chain-replay/1');
  for (const report of [run, localChecks, live]) assert.equal(report.chainId, chainId);
  for (const result of [localChecks, live]) assert.equal(result.passed, true);
  const press = asAddress(run.press);
  const adapter = asAddress(run.adapter);
  const evidenceHash = sha(contents.get(benchmark));
  assert.equal(live.sourceBenchmarkSha256, evidenceHash);
  assert.equal(live.release.toLowerCase(), run.release.toLowerCase());
  assert.equal(run.pressRuntimeKeccak256, built.runtimeCodeHash);
  assert.equal(live.keySetupTransition.before, false);
  assert.equal(live.keySetupTransition.after, true);
  assert.equal(asAddress(live.press), press);
  assert.equal(asAddress(live.adapter), adapter);
  assert.equal(asAddress(origin.address), adapter);
  assert.equal(live.pressRuntimeKeccak256, built.runtimeCodeHash);
  assert.equal(localChecks.candidate.runtimeCodeHash, built.runtimeCodeHash);
  assert.match(built.runtimeCodeHash, tx);
  assert.equal(live.issued, 8);
  assert.deepEqual(live.impressionIds, [1,2,3,4,5,6,7,8]);
  assert.equal(localChecks.cap.cap, 8);
  assert.equal(localChecks.cap.issued, 8);
  assert.equal(localChecks.cap.refused, 9);
  assert.deepEqual(localChecks.publishedPolicyControls, obj('pq01/press/local-rehearsal.json').policyNegativeControls);
  const rejected = new Set(localChecks.matchedPolicyControls.filter(c => c.outcome === 'rejected').map(c => c.case));
  assert(localChecks.publishedPolicyControls.every(c => rejected.has(c)));
  assert.equal(localChecks.preparedProfile.unpreparedAuthorizationRejected, true);
  assert.equal(localChecks.preparedProfile.oneSetupServesMultipleBatchesAndEditions, true);
  assert.equal(localChecks.reference.runtimeCodeHash, old.runtimeCodeHash);
  assert.equal(localChecks.candidate.release.toLowerCase(), run.release.toLowerCase());
  const expected = ['keySetup','deployPress','open',...Array.from({length:8}, (_, i) => 'claim-' + (i+1))];
  const steps = new Map(run.transactions.map(receipt => [receipt.step, receipt]));
  assert.equal(run.transactions.length, expected.length);
  assert.deepEqual([...steps.keys()].sort(), [...expected].sort());
  for (const receipt of steps.values()) {
    assert.equal(receipt.status, 1);
    assert.match(receipt.transactionHash, tx);
    assert.match(receipt.blockHash, tx);
    assert(Number.isSafeInteger(receipt.gasUsed) && receipt.gasUsed > 0);
    assert(Number.isSafeInteger(receipt.blockNumber) && receipt.blockNumber > 0);
  }
  assert.equal(new Set(run.transactions.map(r => r.transactionHash.toLowerCase())).size, expected.length);
  assert.equal(live.transactions.length, expected.length);
  for (const observed of live.transactions) {
    const r = steps.get(observed.step);
    for (const field of ['transactionHash','blockHash','blockNumber','transactionIndex','gasUsed']) {
      assert.equal(observed[field],r[field], 'Chain replay mismatch for ' + observed.step + ': ' + field);
    }
  }
  assert.equal(new Set(live.transactions.map(r=>r.step)).size, expected.length);
  assert.equal(live.signedCapControl.mined,false);
  const recurringGas = expected.filter(s => s === 'open' || s.startsWith('claim-')).reduce((sum, s) => sum + steps.get(s).gasUsed, 0);
  assert(recurringGas < old.gas.openPlusClaims, 'Expected a strict eight-claim recurring improvement');
  assert.equal(live.gas.totalForPreparedKey, recurringGas);
  assert.equal(run.gas.recurringTotal, recurringGas);
  assert.equal(live.gas.keySetup, steps.get('keySetup').gasUsed);
  const zk = origin.verifierSources.find(s => s.author === 'ZKNox');
  assert.equal(zk?.sourceRepository, 'https://github.com/ZKNoxHQ/ETHDILITHIUM');
  assert.equal(zk?.sourceCommit, '4c370bb5ff90d98e1ce8fb96f867126f0fbb9046');
  return json({
    schema:'strata.pq01.protocol-adoption-candidate/1', releaseId, previousAdoption:null,
    scope:'Testnet PQ-01 press implementation and its prepared-key ML-DSA-65 verification path for the specified deployment.',
    authority:{role,suite,scope:'Protocol release adoption',checkpoint:'External designation for this exact statement and public key'},
    chainId,press,pressRuntimeKeccak256:built.runtimeCodeHash,adapter,
    adoptionEvidence:{priorArtMatch:'PQ-03 public calibration',qualifyingWorkload:'PQ-01 one open and eight mined claims',referenceRecurringGas:old.gas.openPlusClaims,candidateRecurringGas:recurringGas,setupGas:steps.get('keySetup').gasUsed,conformance:conformance,chainReplay:replay},
    credit:{verifier:{author:zk.author,repository:zk.sourceRepository,commit:zk.sourceCommit,license:'MIT'},adapter:{author:'The Trenches studio',repository:origin.sourceRepository,commit:origin.sourceCommit},notices:files.filter(f=>f.includes('/LICENSE-'))},
    files:[...contents].map(([path, bytes]) => ({path,sha256:sha(bytes)}))
  });
}

export async function checkPacket() {
  const [manifest, message, expected] = await Promise.all([
    readFile(new URL('candidate.json', local)), readFile(new URL('statement.txt', local)), buildCandidate()
  ]);
  assert.deepEqual(manifest, expected, 'Pinned evidence or prepared manifest differs');
  assert.deepEqual(message, statement(expected), 'Statement must match exact purpose, scope, revision, previous head and manifest');
  return message;
}

// expectedPin must come from the project's independent authority channel.
// The checkpoint commits this exact first adoption, rather than all actions by a key.
export function verifyAuthorization({message, checkpointBytes, expectedPin, publicKeyPem, signature}) {
  const manifestHash = /manifest-sha256=([a-f0-9]{64})\n$/.exec(message.toString('ascii'))?.[1];
  assert(manifestHash && statementForHash(manifestHash).equals(message), 'Invalid adoption message pattern');
  assert.match(expectedPin, /^[0-9a-f]{64}$/);
  assert.equal(sha(checkpointBytes), expectedPin, 'Untrusted authority checkpoint');
  assert(publicKeyPem.toString('ascii').startsWith('-----BEGIN PUBLIC KEY-----'), 'Use a public SPKI PEM');
  const key = createPublicKey(publicKeyPem);
  assert.equal(key.asymmetricKeyType, 'ml-dsa-65');
  const spki = key.export({type:'spki',format:'der'});
  const checkpoint = JSON.parse(checkpointBytes);
  assert.deepEqual(checkpoint,{
    schema:'strata.steward-checkpoint/1', releaseId, chainId, role, suite, previousAdoption:null,
    statementSha256:sha(message), stewardSpkiSha256:sha(spki)
  }, 'The external policy must authorize this role, key, scope and statement');
  const raw = spki.subarray(-1952);
  assert.equal(spki.length, 1974);
  assert.equal(signature.length, 3309);
  assert(verify(null, message, key, signature), 'OpenSSL rejected the adoption signature');
  assert(pqCrypto.verify(signature, message, raw), 'Noble rejected the adoption signature');
  return {verified:true,scope:releaseId,statementSha256:checkpoint.statementSha256,stewardSpkiSha256:checkpoint.stewardSpkiSha256,checkpointSha256:expectedPin};
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [action, ...args] = process.argv.slice(2);
  if (action === 'prepare' && !args.length) {
    const manifest = await buildCandidate(), msg = statement(manifest);
    await writeFile(new URL('candidate.json', local), manifest);
    await writeFile(new URL('statement.txt', local), msg);
    console.log(JSON.stringify({stage:'prepared-unsigned',manifestSha256:sha(manifest),statementSha256:sha(msg)}));
  } else if (action === 'check' && !args.length) {
    console.log(JSON.stringify({stage:'prepared-unsigned',statementSha256:sha(await checkPacket())}));
  } else if (action === 'verify' && args.length === 4) {
    const [checkpoint, expectedPin, publicKey, signed] = args;
    const [message, checkpointBytes, publicKeyPem, signature] = await Promise.all([checkPacket(),readFile(checkpoint),readFile(publicKey),readFile(signed)]);
    console.log(JSON.stringify(verifyAuthorization({message,checkpointBytes,expectedPin,publicKeyPem,signature})));
  } else {
    throw Error('Usage: node steward.mjs prepare | check | verify CHECKPOINT.json TRUSTED_CHECKPOINT_SHA256 STEWARD_PUBLIC.pem SIGNATURE.bin');
  }
}
