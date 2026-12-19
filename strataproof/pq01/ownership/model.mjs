import { createHash, createPublicKey, verify } from 'node:crypto';

// Protocol research model. Node supplies the FIPS 204 primitive through OpenSSL.
export const ZERO = '0x' + '00'.repeat(20);
export const EMPTY = '00'.repeat(32);
export const RECEIVED = '0x150b7a02';
const SPKI = Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex');
const DOMAIN = Buffer.from('strata.pq02.ownership.v1\0', 'ascii');
const KEY_DOMAIN = Buffer.from('strata.pq02.key.ml-dsa-65.v1\0', 'ascii');
const ACTION = { recipient: 1, arm: 2, move: 3, accept: 4 };
const MAX = 2n ** 256n - 1n;

function requireThat(condition, message) {
  if (!condition) throw new Error(message);
}

function word(n) {
  requireThat(typeof n === 'bigint' && n >= 0n && n <= MAX, 'invalid uint256');
  return Buffer.from(n.toString(16).padStart(64, '0'), 'hex');
}

function address(a) {
  requireThat(typeof a === 'string' && a.length === 42 && /^0x[0-9a-f]{40}$/.test(a) && a !== ZERO, 'invalid address');
  return Buffer.from(a.slice(2), 'hex');
}

function rawHash(hex) {
  requireThat(typeof hex === 'string' && hex.length === 64 && /^[0-9a-f]{64}$/.test(hex), 'invalid digest');
  return Buffer.from(hex, 'hex');
}

const digest = bytes => createHash('sha256').update(bytes).digest();

export function commitment(publicKey) {
  requireThat(Buffer.isBuffer(publicKey) && publicKey.length === 1952, 'invalid ML-DSA-65 key');
  return digest(Buffer.concat([KEY_DOMAIN, publicKey])).toString('hex');
}

export function message(scope, kind, fields) {
  requireThat(Object.hasOwn(ACTION, kind), 'invalid action');
  const parts = [DOMAIN, Buffer.from([ACTION[kind]]), word(scope.chainId),
    address(scope.collection), word(scope.activationBlock)];
  if (kind === 'recipient') {
    parts.push(address(fields.owner), rawHash(fields.key));
  } else if (kind === 'arm') {
    parts.push(word(fields.id), address(fields.owner), word(fields.nonce), rawHash(fields.key));
  } else {
    parts.push(word(fields.id), address(fields.from), address(fields.to), word(fields.nonce),
      word(fields.deadline), rawHash(fields.key), rawHash(fields.nextKey), digest(fields.data));
  }
  return Buffer.concat(parts);
}

function verifies(scope, kind, fields, key, signature) {
  commitment(key);
  requireThat(Buffer.isBuffer(signature) && signature.length === 3309, 'invalid signature length');
  const publicKey = createPublicKey({ key: Buffer.concat([SPKI, key]), type: 'spki', format: 'der' });
  requireThat(verify(null, message(scope, kind, fields), publicKey, signature), 'invalid signature');
}

export class OwnershipModel {
  #tokens = new Map();
  #directory = new Map();
  #operators = new Map();
  #busy = false;
  #block = 0n;
  #scope;

  constructor(scope, genesis) {
    word(scope.chainId); address(scope.collection); word(scope.activationBlock);
    requireThat(scope.activationBlock > 0n, 'activation must be in the future at genesis');
    this.#scope = Object.freeze({ ...scope });
    for (const [id, owner] of genesis) {
      word(id); address(owner);
      requireThat(!this.#tokens.has(id), 'duplicate genesis token');
      this.#tokens.set(id, { owner, key: EMPTY, nonce: 0n, approved: ZERO });
    }
  }

  get scope() { return this.#scope; }
  advanceTo(block) {
    word(block);
    requireThat(!this.#busy && block >= this.#block, 'invalid block advance');
    this.#block = block;
  }

  #token(id) {
    const token = this.#tokens.get(id);
    requireThat(token, 'unknown token');
    return token;
  }

  pqState(id) { return { ...this.#token(id) }; }
  ownerOf(id) { return this.#token(id).owner; }
  recipientKey(owner) { return this.#directory.get(owner) ?? EMPTY; }

  #beforeActivation() {
    requireThat(!this.#busy && this.#block < this.#scope.activationBlock, 'classical window closed');
  }

  registerRecipient(caller, key, signature) {
    this.#beforeActivation();
    const keyHash = commitment(key);
    requireThat(!this.#directory.has(caller), 'recipient already enrolled');
    verifies(this.scope, 'recipient', { owner: caller, key: keyHash }, key, signature);
    this.#directory.set(caller, keyHash);
  }

  arm(caller, id, key, signature) {
    this.#beforeActivation();
    const token = this.#token(id);
    requireThat(caller === token.owner, 'owner required');
    const keyHash = commitment(key);
    verifies(this.scope, 'arm', { id, owner: caller, nonce: token.nonce, key: keyHash }, key, signature);
    word(token.nonce + 1n);
    token.key = keyHash;
    token.nonce += 1n;
  }

  setApprovalForAll(caller, operator, enabled) {
    requireThat(!this.#busy && caller !== operator, 'invalid operator change');
    address(caller); address(operator);
    this.#operators.set(caller + operator, Boolean(enabled));
  }

  approve(caller, id, operator) {
    const token = this.#token(id);
    requireThat(!this.#busy && (caller === token.owner || this.#operators.get(token.owner + caller)), 'unauthorized approval');
    if (operator !== ZERO) address(operator);
    requireThat(operator !== token.owner, 'cannot approve owner');
    token.approved = operator;
  }

  // A harness supplies a resolver for code-bearing addresses, paralleling EVM code checks.
  #move(caller, id, from, to, key, data, receiver) {
    address(caller); address(from); address(to);
    const old = this.#token(id);
    word(old.nonce + 1n);
    requireThat(old.owner === from && !this.#busy, 'invalid transfer');
    const updated = { owner: to, key, nonce: old.nonce + 1n, approved: ZERO };
    this.#busy = true;
    this.#tokens.set(id, updated);
    try {
      if (receiver) requireThat(receiver(caller, from, id, data) === RECEIVED, 'receiver refused transfer');
    } catch (error) {
      this.#tokens.set(id, old);
      throw error;
    } finally {
      this.#busy = false;
    }
  }

  transfer(caller, id, from, to, data = Buffer.alloc(0), receiver = undefined) {
    this.#beforeActivation();
    const token = this.#token(id);
    requireThat(caller === token.owner || caller === token.approved || this.#operators.get(token.owner + caller), 'unauthorized transfer');
    this.#move(caller, id, from, to, EMPTY, data, receiver);
  }

  transferPQ(caller, { id, from, to, nonce, deadline, data, oldPublicKey, newPublicKey,
    authorization, acceptance }, receiver = undefined) {
    requireThat(!this.#busy && this.#block >= this.scope.activationBlock, 'PQ window closed');
    requireThat(deadline >= this.#block, 'expired authorization');
    const token = this.#token(id);
    const key = commitment(oldPublicKey);
    const nextKey = commitment(newPublicKey);
    requireThat(token.owner === from && token.nonce === nonce && token.key === key, 'holder binding mismatch');
    requireThat(this.recipientKey(to) === nextKey, 'recipient binding mismatch');
    const fields = { id, from, to, nonce, deadline, key, nextKey, data };
    verifies(this.scope, 'move', fields, oldPublicKey, authorization);
    verifies(this.scope, 'accept', fields, newPublicKey, acceptance);
    this.#move(caller, id, from, to, nextKey, data, receiver);
  }
}
