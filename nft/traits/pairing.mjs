import { createHash } from 'node:crypto';
import { residentBirth, supply } from '../../field/web/pair-profile.mjs';


// Byte-exact offchain reference for the proposed collection reveal. Every accepted
// 32-bit word samples an unbiased index in [0,bound). Production entropy is external.
function permutation(entropy, domain) {
  const deck = Array.from({length:supply},(_,i)=>i+1);
  let counter = 0, offset = 0, block = Buffer.alloc(0);
  function word() {
    if (offset === block.length) {
      const encoded = Buffer.alloc(4);
      encoded.writeUInt32BE(counter++);
      block = createHash('sha256').update('trenches/pairing/v1/'+domain+'\0','utf8')
        .update(entropy).update(encoded).digest();
      offset = 0;
    }
    const result = block.readUInt32BE(offset);
    offset += 4;
    return result;
  }
  for (let end=deck.length-1; end>0; end--) {
    const bound = end+1, limit = Math.floor(2**32/bound)*bound;
    let draw;
    do { draw = word(); } while (draw >= limit);
    const j = draw % bound;
    [deck[end],deck[j]]=[deck[j],deck[end]];
  }
  return deck;
}

export function residentCard(card) {
  if (!Number.isInteger(card) || card < 1 || card > supply) throw RangeError('Choose a character card from 1 to 4000');
  const birth = residentBirth(card);
  return {card,role:birth.craft.name,plateSeed:birth.seed,habit:birth.habit,preferredMethod:birth.preferredMethod};
}

export function previewPairs(entropyHex) {
  if (typeof entropyHex !== 'string' || !/^[0-9a-f]{64}$/i.test(entropyHex)) throw TypeError('Pass exactly 32 bytes of entropy as hex');
  const entropy = Buffer.from(entropyHex,'hex');
  const places=permutation(entropy,'places'), residents=permutation(entropy,'residents');
  return places.map((place,i)=>({token:i+1,place,resident:residentCard(residents[i])}));
}
