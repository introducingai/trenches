// Also embedded in the hosted Worker. Keep all meter constants inside this factory.
export function createMeter({rpc, blockTag}) {
  if (typeof rpc !== 'function' || !/^0x(?:0|[1-9a-f][0-9a-f]*)$/.test(blockTag)) {
    throw new Error('PQ-03 requires an RPC client and a fixed hexadecimal block number.');
  }
  const meterAddress = '0x0000000000000000000000000000000000037063';
  const sender = '0x0000000000000000000000000000000000037064';
  const meterRuntime = '0x60143610604b57366013190180601460403760205f5a926040823560601c6302625a00fa905a5f51910391153d602014151760018211176044575b5f5260205260405ff35b506002603a565b5f80fd';
  const word = n => Number(n).toString(16).padStart(64,'0');
  const validHex = value => typeof value === 'string' && /^(?:[a-f0-9]{2})*$/.test(value);
  const dynamic = h => word(h.length/2) + h.padEnd(Math.ceil(h.length/64)*64,'0');

  function encode(vector) {
    const {source,pk,message,context,signature} = vector;
    if (![pk,message,context,signature].every(validHex) || pk.length !== 3904 || signature.length !== 6618 ||
        context.length > 510 || message.length > 131072) throw Error('Invalid PQ-03 case fields.');
    let selector, fields, fixedSlot = -1;
    if (source === 'nist-acvp') {
      selector = 'b136cf97'; // verifyRaw(bytes,bytes,bytes,bytes)
      fields = [pk,message,context,signature];
    } else {
      if (!['captionist','held-out'].includes(source) || context.length !== 0 || message.length !== 64) {
        throw Error('Digest cases require exactly 32 message bytes and empty context.');
      }
      selector = '024ad318'; // verify(bytes,bytes32,bytes)
      fields = [pk,message,signature];
      fixedSlot = 1;
    }
    let tail = '';
    const head = fields.map((field,index) => {
      if (index === fixedSlot) return field;
      const offset = word(fields.length*32 + tail.length/2);
      tail += dynamic(field);
      return offset;
    }).join('');
    return selector + head + tail;
  }

  async function measure({address,case:vector}) {
    if (typeof address !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(address) ||
        [meterAddress,sender].includes(address.toLowerCase())) throw Error('Invalid verifier address.');
    const tx = {from:sender,to:meterAddress,data:address.toLowerCase()+encode(vector),gas:'0x2faf080'};
    const result = await rpc('eth_call',[tx,blockTag,{[meterAddress]:{code:meterRuntime}}]);
    if (typeof result !== 'string' || !/^0x[\da-f]{128}$/i.test(result)) throw Error('RPC returned malformed PQ-03 meter output.');
    const status = BigInt('0x'+result.slice(2,66));
    const gas = Number(BigInt('0x'+result.slice(66)));
    if (!Number.isSafeInteger(gas) || gas < 1 || gas > 40_010_000) throw Error('RPC returned an impossible PQ-03 gas value.');
    if (status === 2n) {
      const error = Error('Verifier reverted, exceeded its gas budget or did not return a canonical bool.');
      error.code = 'PQ03_TARGET_FAILURE';
      throw error;
    }
    if (status !== 0n && status !== 1n) throw Error('RPC returned an invalid PQ-03 meter status.');
    return {valid:status === 1n,gas};
  }
  return {measure};
}

export const meterExpression = createMeter.toString();
