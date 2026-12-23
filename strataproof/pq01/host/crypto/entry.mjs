import {ml_dsa65} from '@noble/post-quantum/ml-dsa.js';
import {sha3_256} from '@noble/hashes/sha3.js';

// Empty FIPS 204 context and deterministic signing for public research keys.
export const pqCrypto = {
  hash: sha3_256,
  keygen: seed => ml_dsa65.keygen(seed),
  sign: (message, key) => ml_dsa65.sign(message, key, {extraEntropy: false}),
  verify: (signature, message, key) => ml_dsa65.verify(signature, message, key)
};
