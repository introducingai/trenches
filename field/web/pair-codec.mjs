const word=value=>BigInt(value).toString(16).padStart(64,'0');
const body=value=>{
  if(!/^0x(?:[a-f\d]{2})*$/i.test(value))throw Error('Invalid EVM byte string.');
  const hex=value.slice(2);
  return word(hex.length/2)+hex.padEnd(Math.ceil(hex.length/64)*64,'0');
};
// The static Hang tuple occupies ten words, followed by the two signature offsets.
export function encodeHang(selector,a,signature){
  const fields=[a.tokenId,a.policyVersion,a.previous,a.nonce,a.deadline,a.maker,a.fieldRound,a.gesture,a.ink,a.evidence];
  const sig=body(signature);
  return selector+fields.map(word).join('')+word(384)+word(384+sig.length/2)+sig+body('0x');
}
export function decodeString(data){
  if(!/^0x(?:[0-9a-f]{2})+$/i.test(data))throw Error('The contract returned invalid metadata.');
  const hex=data.slice(2), offset=Number(BigInt('0x'+hex.slice(0,64)))*2;
  const size=Number(BigInt('0x'+hex.slice(offset,offset+64)))*2;
  if(!Number.isSafeInteger(size)||offset!==64||size>hex.length-offset-64)throw Error('Incomplete token URI.');
  const chunks=hex.slice(offset+64,offset+64+size).match(/../g)??[];
  return new TextDecoder().decode(Uint8Array.from(chunks,v=>parseInt(v,16)));
}
