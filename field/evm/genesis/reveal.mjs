// External IDs are one-based. The internal Feistel domain is 0..4095.
import {AbiCoder, concat, getBytes, id, keccak256} from 'ethers';

export const CAPACITY = 4000;
const ROUNDS = 10;
const profile = id('The Trenches Genesis allocation v1');
const abi = AbiCoder.defaultAbiCoder();

export function allocationKey({chainId,sale,catalogueRoot,sold,entropy}, cabinet) {
  if (cabinet !== 'trench' && cabinet !== 'resident') throw RangeError('Unknown cabinet');
  if (!Number.isInteger(sold) || sold < 1 || sold > CAPACITY) throw RangeError('Invalid closed sale size');
  return keccak256(abi.encode(
    ['bytes32','uint256','address','bytes32','uint16','bytes32','uint8'],
    [profile,chainId,sale,catalogueRoot,sold,entropy,cabinet === 'trench' ? 0 : 1]
  ));
}

export function cabinetPermutation(sale, cabinet) {
  const key = allocationKey(sale, cabinet);
  const {sold} = sale;
  // An offline verifier can reuse all 640 possible round-function answers.
  const table = Array.from({length: ROUNDS}, (_, round) => Uint8Array.from({length: 64}, (_, right) => {
    const digest = getBytes(keccak256(concat([key, new Uint8Array([round,right])])));
    return digest[31] & 63;
  }));
  function permute(id, inverse) {
    if (!Number.isInteger(id) || id < 1 || id > CAPACITY) throw RangeError('Invalid one-based ID');
    let x = id - 1;
    for (let step = 0; step <= 96; step++) {
      let left = x >>> 6, right = x & 63;
      for (let i = 0; i < ROUNDS; i++) {
        if (inverse) [left,right] = [right ^ table[ROUNDS-1-i][left], left];
        else [left,right] = [right, left ^ table[i][right]];
      }
      x = (left << 6) | right;
      if (x < CAPACITY) return x + 1;
    }
    throw Error('Invalid cycle walk');
  }
  return {
    key,
    editionForSeat(seat) {
      if (seat > sold) throw RangeError('Seat was never reserved');
      return permute(seat, false);
    },
    reservedSeatForEdition(edition) {
      const seat = permute(edition, true);
      return seat <= sold ? seat : null;
    }
  };
}
