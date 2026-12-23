// Independent, offline replay of the six public authorizations in the Captionist
// testnet release. Node 24 + OpenSSL with ML-DSA-65 and keccak-256 required.
// Ethereum ABI layouts are from the published launcher release-status.mjs.
import assert from 'node:assert/strict';
import {createHash, createPublicKey, getHashes, verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import { existsSync } from 'node:fs';

assert(getHashes().includes('keccak-256'), 'This runtime needs OpenSSL Keccak-256');
const sibling = new URL('./press-vector.json', import.meta.url);
const fixtureUrl = existsSync(sibling) ? sibling : new URL('../engine/fixtures/press-vector.json', import.meta.url);
const raw = await readFile(fixtureUrl);
const v = JSON.parse(raw);
assert.equal(createHash('sha256').update(raw).digest('hex'),
  '857e7f31eaa20dd177eb7db73f70c1d6924871be10162f74201b2e0d06c79af6',
  'Expected the pinned public Captionist vector file');
const hash = bytes => '0x' + createHash('keccak-256').update(bytes).digest('hex');
const tag = label => hash(Buffer.from(label, 'utf8'));
function word(value) {
  const hex = typeof value === 'number' ? value.toString(16) : value.slice(2);
  assert(/^[\da-f]{1,64}$/i.test(hex), 'Malformed unsigned ABI word');
  return Buffer.from(hex.padStart(64, '0'), 'hex');
}
const abiHash = words => hash(Buffer.concat(words.map(word)));
function domainFor(chainId, registry, anchor) {
  return abiHash([tag('StrataPressDomainV1'), chainId, registry, anchor]);
}
const domain = domainFor(v.chainId, v.registry, v.anchor);
function actionDigest(a, domain) {
  const branchWords = [a.branch, a.parentHead, a.sequence, a.parentRevision];
  const outputWords = a.outputs.flatMap(o => [o.outputId, o.revision, o.recipientKeyHash]);
  if (a.kind === 'batch') {
    // The first two fields plus four static tuple words and the array offset
    // occupy seven words before the dynamic output tuple array.
    return abiHash([tag('StrataPressPrintBatchV2'), domain, ...branchWords,
      7 * 32, a.outputs.length, ...outputWords]);
  }
  assert(['fork', 'print'].includes(a.kind));
  assert.equal(a.outputs.length, 1);
  return abiHash([tag('StrataPressActionV1'), domain, a.kind === 'fork' ? 1 : 2,
    ...branchWords, ...outputWords, a.amount]);
}
const derPrefix = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
function verifierFor(a) {
  const pub = Buffer.from(v.publicKeys[a.keyHash], 'base64');
  const signature = Buffer.from(a.signature, 'base64');
  assert.equal(pub.length, 1952); assert.equal(signature.length, 3309);
  assert.equal(hash(pub), a.keyHash);
  const key = createPublicKey({format:'der',type:'spki',key:Buffer.concat([derPrefix,pub])});
  return (digest, context = Buffer.alloc(0)) => verify(null, word(digest), {key, context}, signature);
}
const rootHead = abiHash([tag('StrataPressGenesisV1'), domain, v.root, v.genesisRevision, v.genesisControllerKeyHash, 8]);
const branches = new Map([[v.root, {controller:v.genesisControllerKeyHash, head:rootHead, sequence:0, remaining:8, revision:v.genesisRevision}]]);
const used = new Set([v.root]);
let accepted = 0, impressions = 0, validSignatures = 0, refusals = 0;
const alternateWord = value => value.slice(0,-1) + (value.endsWith('0') ? '1' : '0');
for (const [index,a] of v.actions.entries()) {
  const parent = branches.get(a.branch);
  assert(parent, 'Missing parent branch');
  assert.deepEqual([parent.controller, parent.head, parent.sequence, parent.revision],
    [a.keyHash,a.parentHead,a.sequence,a.parentRevision], 'Parent/controller mismatch');
  const digest = actionDigest(a, domain);
  assert.equal(digest, a.signedDigest);
  const verifies = verifierFor(a);
  assert(verifies(digest), 'Published ML-DSA-65 signature failed');
  ++validSignatures;
  for (const otherDomain of [
    domainFor(v.chainId+1, v.registry, v.anchor),
    domainFor(v.chainId, alternateWord(v.registry), v.anchor),
    domainFor(v.chainId, v.registry, alternateWord(v.anchor)),
  ]) assert(!verifies(actionDigest(a, otherDomain)), 'Changed domain verified');
  const altered = structuredClone(a);
  altered.outputs[0].recipientKeyHash = alternateWord(altered.outputs[0].recipientKeyHash);
  assert(!verifies(actionDigest(altered,domain)), 'Changed recipient verified');
  assert(!verifies(digest,Buffer.from('other')), 'Unexpected FIPS context accepted');
  const amount = a.kind === 'batch' ? a.outputs.length : a.amount;
  assert(amount > 0 && (a.kind !== 'print' || amount === 1));
  assert.equal(new Set(a.outputs.map(o => o.outputId)).size, a.outputs.length,
    'Duplicate output ID within a batch');
  for (const o of a.outputs) assert(!used.has(o.outputId), 'Output ID already in use');
  if (amount > parent.remaining) {
    assert.equal(index, 5); assert.equal(parent.remaining, 0); assert.equal(amount, 1);
    ++refusals;
    continue;
  }
  for (const [i,o] of a.outputs.entries()) {
    used.add(o.outputId);
    const head = a.kind === 'batch'
      ? abiHash([tag('StrataPressPrintReceiptV2'), digest, i, parent.head])
      : digest;
    if (a.kind === 'fork') {
      branches.set(o.outputId,{controller:o.recipientKeyHash,head,sequence:0,remaining:amount,revision:o.revision});
    } else { ++impressions; }
    parent.head = head;
    ++parent.sequence;
  }
  parent.remaining -= amount;
  const unspent = [...branches.values()].reduce((total, branch) => total + branch.remaining, 0);
  assert.equal(unspent + impressions, 8, 'Edition cap differs after an accepted action');
  ++accepted;
}
assert.deepEqual([validSignatures,accepted,impressions,refusals],[6,5,8,1]);
assert([...branches.values()].every(branch => branch.remaining === 0));
console.log('Captionist public fixture: 6 valid ML-DSA-65 signatures; 5 authorized transitions; 8 prints; ninth refused by offline capacity replay.');
console.log('Each signature rejected changed chain, registry, exhibition anchor, recipient and FIPS context.');
