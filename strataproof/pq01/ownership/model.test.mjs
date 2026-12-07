import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash, generateKeyPairSync, sign } from 'node:crypto';
import { OwnershipModel, commitment, EMPTY, message, RECEIVED, ZERO } from './model.mjs';

const addr = digit => '0x' + digit.repeat(40);
const alice = addr('1'), bob = addr('2'), relay = addr('3');
const scope = Object.freeze({ chainId: 46630n, collection: addr('4'), activationBlock: 100n });
const id = 7n;

function pair() {
  const { privateKey, publicKey } = generateKeyPairSync('ml-dsa-65');
  const raw = publicKey.export({ type: 'spki', format: 'der' }).subarray(-1952);
  return { raw, hash: commitment(raw), sign: (kind, fields, domain = scope) =>
    sign(null, message(domain, kind, fields), privateKey) };
}

const a = pair(), b = pair(), spare = pair();
const fresh = () => new OwnershipModel(scope, [[id, alice], [8n, alice]]);
function arm(model, owner = alice, key = a) {
  const fields = { id, owner, nonce: model.pqState(id).nonce, key: key.hash };
  model.arm(owner, id, key.raw, key.sign('arm', fields));
}
function register(model, owner, key) {
  model.registerRecipient(owner, key.raw, key.sign('recipient', { owner, key: key.hash }));
}
function ready() {
  const model = fresh(); arm(model);
  register(model, bob, b); register(model, alice, a);
  model.approve(alice, id, relay);
  model.setApprovalForAll(alice, relay, true);
  model.advanceTo(scope.activationBlock);
  return model;
}
function transfer(model, options = {}) {
  const { from = alice, to = bob, old = a, next = b, domain = scope, data = Buffer.from('memo') } = options;
  const fields = { id, from, to, nonce: model.pqState(id).nonce, deadline: 110n,
    data, key: old.hash, nextKey: next.hash };
  return { ...fields, oldPublicKey: old.raw, newPublicKey: next.raw,
    authorization: old.sign('move', fields, domain), acceptance: next.sign('accept', fields, domain) };
}

test('pre-trigger approved transfer clears token key and approval, including return to previous owner', () => {
  const m = fresh(); arm(m); m.approve(alice, id, relay);
  m.transfer(relay, id, alice, bob);
  assert.deepEqual(m.pqState(id), { owner: bob, approved: ZERO, key: EMPTY, nonce: 2n });
  m.transfer(bob, id, bob, alice);
  assert.equal(m.pqState(id).key, EMPTY);
  assert.equal(m.pqState(id).nonce, 3n);
});
test('only owner enrolls token and provides fresh proof of key possession', () => {
  const m = fresh(), proof = a.sign('arm', { id, owner: alice, nonce: 0n, key: a.hash });
  m.approve(alice, id, relay);
  assert.throws(() => m.arm(relay, id, a.raw, proof));
  assert.throws(() => m.arm(alice, id, b.raw, proof));
  m.arm(alice, id, a.raw, proof);
  assert.throws(() => m.arm(alice, id, a.raw, proof));
});
test('receiver enrollment requires address-bound possession; registry entry is immutable', () => {
  const m = fresh(), proof = b.sign('recipient', { owner: bob, key: b.hash });
  assert.throws(() => m.registerRecipient(alice, b.raw, proof));
  m.registerRecipient(bob, b.raw, proof);
  assert.throws(() => register(m, bob, spare));
});
test('activation is inclusive and disables ordinary transfers plus late registrations', () => {
  const m = ready();
  for (const caller of [alice, relay]) assert.throws(() => m.transfer(caller, id, alice, bob));
  assert.throws(() => arm(m)); assert.throws(() => register(m, relay, spare));
  assert.throws(() => m.advanceTo(99n));
});
test('post-trigger an unarmed token freezes even if the classical owner still controls its address', () => {
  const m = fresh(); register(m, bob, b); m.advanceTo(100n);
  assert.throws(() => m.transferPQ(relay, transfer(m)));
  assert.equal(m.ownerOf(id), alice);
});
test('two genuine ML-DSA-65 signatures deliver to the bound receiver, who can transfer onward', () => {
  const m = ready(), first = transfer(m);
  m.transferPQ(relay, first, (caller, from, token, data) => {
    assert.equal(m.ownerOf(id), bob); assert.equal(caller, relay); assert.equal(from, alice);
    assert.equal(token, id); assert.deepEqual(data, first.data); return RECEIVED;
  });
  assert.deepEqual(m.pqState(id), { owner: bob, nonce: 2n, key: b.hash, approved: ZERO });
  assert.throws(() => m.transferPQ(relay, first));
  const back = transfer(m, { from: bob, to: alice, old: b, next: a }); m.transferPQ(relay, back);
  assert.equal(m.ownerOf(id), alice); assert.throws(() => m.transferPQ(relay, first));
});
test('holdership and receiver signature roles cannot be swapped, including self-transfer', () => {
  const m = ready(), req = transfer(m, { to: alice, next: a });
  assert.throws(() => m.transferPQ(relay, { ...req, acceptance: req.authorization }));
  m.transferPQ(relay, req);
  assert.equal(m.pqState(id).nonce, 2n);
});
test('cross-chain, cross-collection and cross-policy authorizations fail', () => {
  for (const change of [{ chainId: 1n }, { collection: addr('5') }, { activationBlock: 90n }]) {
    const m = ready(), req = transfer(m, { domain: { ...scope, ...change } });
    assert.throws(() => m.transferPQ(relay, req));
  }
});
test('wrong token, next key, nonce, calldata, deadline, recipient or receipt signature fail closed', () => {
  const m = ready(), req = transfer(m);
  const flipped = Buffer.from(req.authorization); flipped[500] ^= 1;
  for (const changes of [{ id: 8n }, { newPublicKey: spare.raw }, { nonce: 2n }, { data: Buffer.from('other') },
    { deadline: 111n }, { deadline: 99n }, { to: relay }, { acceptance: req.authorization },
    { authorization: flipped }, { authorization: Buffer.alloc(0) }, { to: ZERO }]) {
    assert.throws(() => m.transferPQ(relay, { ...req, ...changes }));
    assert.equal(m.ownerOf(id), alice); assert.equal(m.pqState(id).nonce, 1n);
  }
});
test('an address without a registered receiving key cannot receive after activation', () => {
  const m = ready(), req = transfer(m, { to: relay, next: spare });
  assert.throws(() => m.transferPQ(relay, req));
});
test('an expired approval fails and a live approval is valid through its final block', () => {
  const m = ready(), req = transfer(m); m.advanceTo(111n);
  assert.throws(() => m.transferPQ(relay, req));
  const n = ready(), valid = transfer(n); n.advanceTo(110n); n.transferPQ(relay, valid);
  assert.equal(n.ownerOf(id), bob);
});
test('receiver revert or refusal rolls back the token; receiver cannot reenter mutation', () => {
  const m = ready(), req = transfer(m), start = m.pqState(id);
  for (const cb of [() => '0x00000000', () => { throw Error('receiver reverted'); }]) {
    assert.throws(() => m.transferPQ(relay, req, cb)); assert.deepEqual(m.pqState(id), start);
  }
  m.transferPQ(relay, req, () => {
    assert.throws(() => m.transferPQ(relay, req));
    assert.throws(() => m.approve(bob, id, relay));
    return RECEIVED;
  });
});
test('wire fixture pins field order and public-key commitment domain', () => {
  const fields = { id, from: alice, to: bob, nonce: 1n, deadline: 110n,
    key: '11'.repeat(32), nextKey: '22'.repeat(32), data: Buffer.from('memo') };
  assert.equal(createHash('sha256').update(message(scope, 'move', fields)).digest('hex'), '06c308e3839af2a3652ccac17714abfa3b394e0d937db58ea1a77e9b9d94cec6');
  assert.equal(commitment(Buffer.alloc(1952, 7)), '9ede986fbdedda4ad3382bb888ec049cb57fd6c685705ec2039163e36085612a');
});

test('the published two-party vector executes from pre-trigger enrollment through safe delivery', async () => {
  const { readFile } = await import('node:fs/promises');
  const v = JSON.parse(await readFile(new URL('./transfer-vector.json', import.meta.url), 'utf8'));
  const r = v.request, reqId = BigInt(r.id);
  const m = new OwnershipModel({ chainId: BigInt(v.scope.chainId), collection: v.scope.collection,
    activationBlock: BigInt(v.scope.activationBlock) }, [[reqId, r.from]]);
  const keys = Object.fromEntries(Object.entries(v.keys).map(([k, text]) => [k, Buffer.from(text, 'base64')]));
  const signatures = Object.fromEntries(v.records.map(rec => [rec.action, Buffer.from(rec.signature, 'base64')]));
  m.arm(r.from, reqId, keys.old, signatures.arm);
  m.registerRecipient(r.to, keys.next, signatures.recipient);
  m.advanceTo(m.scope.activationBlock);
  m.transferPQ(relay, { id: reqId, from: r.from, to: r.to, nonce: BigInt(r.nonce), deadline: BigInt(r.deadline),
    data: Buffer.from(r.data, 'hex'), oldPublicKey: keys.old, newPublicKey: keys.next,
    authorization: signatures.move, acceptance: signatures.accept });
  assert.equal(m.ownerOf(reqId), r.to);
  assert.equal(m.pqState(reqId).key, commitment(keys.next));
});
