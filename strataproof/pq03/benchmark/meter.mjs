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

  function checkedAddress(address) {
    if (typeof address !== 'string' || !/^0x[0-9a-fA-F]{40}$/.test(address) ||
        [meterAddress,sender].includes(address.toLowerCase())) throw Error('Invalid verifier address.');
    return address.toLowerCase();
  }
  function outcome(result) {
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
  const targetFailure=message=>Object.assign(Error(message),{code:'PQ03_TARGET_FAILURE'});
  const wrap=(address,data)=>({from:sender,to:meterAddress,data:address+data,gas:'0x2faf080'});
  // Original v1 calibration has a pinned inner-call reading.
  async function measure({address,case:vector}) {
    const tx=wrap(checkedAddress(address),encode(vector));
    return outcome(await rpc('eth_call',[tx,blockTag,{[meterAddress]:{code:meterRuntime}}]));
  }
  async function measureCase({address,keyMode='stateless',case:vector}) {
    address=checkedAddress(address);
    const direct=encode(vector);
    if(!['stateless','prepared'].includes(keyMode))throw Error('Unknown PQ-03 key mode.');
    const bytes=Uint8Array.from(vector.pk.match(/../g),b=>parseInt(b,16));
    const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
    const keySha256=Array.from(digest,b=>b.toString(16).padStart(2,'0')).join('');
    const prepared=keyMode==='prepared'&&vector.source!=='nist-acvp';
    const freshCheck=prepared&&vector.source==='held-out'&&vector.expected;
    const preparedVerify=handle=>wrap(address,'5e86db93'+handle+vector.message+word(96)+dynamic(vector.signature));
    const verify=prepared?preparedVerify(keySha256):wrap(address,direct);
    const calls=[];
    if(freshCheck)calls.push(verify);
    if(prepared)calls.push({from:sender,to:address,data:'0xb74e938b'+word(32)+dynamic(vector.pk),gas:'0x2faf080'});
    const verificationIndex=calls.push(verify)-1;
    if(freshCheck){
      const different=(parseInt(keySha256.slice(0,2),16)^1).toString(16).padStart(2,'0')+keySha256.slice(2);
      calls.push(preparedVerify(different));
    }
    // Separate transactions within a synthetic block preserve setup storage and clear access warmth.
    const [block]=await rpc('eth_simulateV1',[{blockStateCalls:[{calls,stateOverrides:{[meterAddress]:{code:meterRuntime}}}],validation:false},blockTag]);
    const receipts=block?.calls;
    if(!Array.isArray(receipts)||receipts.length!==calls.length)throw Error('Incomplete simulated transaction sequence.');
    function gasOf(receipt){
      if(!/^0x[0-9a-f]+$/i.test(receipt.gasUsed))throw Error('Malformed transaction gasUsed.');
      const amount=Number(BigInt(receipt.gasUsed));
      if(!Number.isSafeInteger(amount)||amount<21000||amount>50000000)throw Error('Impossible simulation gasUsed.');
      return amount;
    }
    function wrappedResult(receipt) {
      if(receipt.status!=='0x1')throw targetFailure('Verifier simulation failed.');
      return outcome(receipt.returnData);
    }
    function requireUnknown(receipt){
      // A canonical false or an explicit subcall failure both prevent use of an unknown handle.
      if(receipt.status!=='0x1')throw Error('Measurement wrapper failed during the key-binding check.');
      try{if(wrappedResult(receipt).valid)throw targetFailure('An unregistered key handle verified a signature.');}
      catch(e){if(e.code==='PQ03_TARGET_FAILURE'&&/^0x0{63}2/i.test(receipt.returnData))return;throw e;}
    }
    let setupGas=0;
    if(prepared){
      const setup=receipts[verificationIndex-1];
      if(setup.status!=='0x1'||setup.returnData?.toLowerCase()!=='0x'+keySha256)throw targetFailure('Per-key setup failed to return SHA-256 of the exact public key.');
      setupGas=gasOf(setup);
    }
    if(freshCheck){requireUnknown(receipts[0]);requireUnknown(receipts.at(-1));}
    const verified=receipts[verificationIndex],inner=wrappedResult(verified);
    return {valid:inner.valid,verificationGas:gasOf(verified),setupGas,innerGas:inner.gas,keySha256};
  }
  return {measure,measureCase};
}

export const meterExpression = createMeter.toString();
