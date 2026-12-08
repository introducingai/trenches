import assert from 'node:assert/strict';
import {AbiCoder,getBytes,keccak256,sha256,toBeHex} from 'ethers';

const abi=AbiCoder.defaultAbiCoder();
const raw=value=>Buffer.from(getBytes(value));
const bytes32=value=>raw(toBeHex(BigInt(value),32));
const word=value=>{const b=Buffer.alloc(4); b.writeUInt32LE(value);return b;};
function crc32(bytes){
  let c=0xffffffff;
  for(const b of bytes){
    c ^= b;
    for(let bit=0;bit<8;bit++) c=(c>>>1)^((c&1)?0xedb88320:0);
  }
  return (c^0xffffffff)>>>0;
}

// Decode independently of the Python encoder. Compare every sample, chunk,
// pad byte and descriptor copy, including blocks beyond the first.
export function verifyArchive(file,s){
  const definition=Buffer.from(s.definitionBytes,'base64');
  assert.equal(sha256(definition),s.definition);
  const {sineQ15:table,rulesSha256}=JSON.parse(definition);
  assert.equal(sha256(Buffer.from(s.rulesBytes,'base64')).slice(2),rulesSha256);
  assert.equal(keccak256(abi.encode(['uint256','address','uint256'],[s.chain,s.collection,s.token])),s.asset);
  assert.equal(keccak256(abi.encode(['bytes32','address','bytes32','bytes32'],[s.asset,s.ledger,sha256(s.birth),s.definition])),s.ground);
  assert.equal(file.toString('ascii',0,4),'RIFF');
  assert.equal(file.readUInt32LE(4)+8,file.length);
  assert.equal(file.toString('ascii',8,12),'WAVE');
  let cursor=12;
  function readChunk(name){
    assert.equal(file.toString('ascii',cursor,cursor+4),name);
    const size=file.readUInt32LE(cursor+4);
    const start=cursor+8;cursor=start+size;
    if(size%2)assert.equal(file[cursor++],0);
    return file.subarray(start,start+size);
  }
  assert.deepEqual(readChunk('fmt '),Buffer.from('0100020080bb000000ee020004001000','hex'));
  const birth=raw(s.birth), env=readChunk('cs04');
  assert.deepEqual(env,Buffer.concat([Buffer.from('CS04'),bytes32(s.chain),raw(s.collection),bytes32(s.token),word(s.depth),
    ...[s.asset,s.head,s.ground,s.definition].map(raw),birth]));
  const pcm=readChunk('data');
  assert.equal(cursor,file.length);assert.equal(pcm.length,196608);
  const recovered=Buffer.alloc(160);
  for(let bit=0;bit<1280;bit++){
    let votes=0;
    for(let copy=0;copy<3;copy++)votes+=pcm[(copy*1280+bit)*4]&1;
    recovered[bit>>3]|=Number(votes>=2)<<(7-bit%8);
  }
  assert.equal(recovered.readUInt32LE(156),crc32(recovered.subarray(0,156)));
  const header=Buffer.concat([Buffer.from('TRNCSC04'),Buffer.from([4,0,1,0]),word(s.depth),
    ...[s.asset,s.definition,s.head,sha256(env)].map(raw),word(48000),word(49152),word(0)]);
  const desc=Buffer.concat([header,word(crc32(header))]);
  const lookup=k=>table[k%4096], active=Math.min(s.depth,12);
  const focus=birth[2148]; assert.ok(focus<100);
  assert.deepEqual(recovered,desc);
  const channels=[];
  birth.subarray(2048,2148).forEach((level,c)=>{
    if(level===255)return;
    assert.ok(level<=30);
    channels.push([level,1025+c*8,1024+Math.floor(4096*(131*c%360)/360)]);
  });
  for(let j=0;j<4096;j++){
    const i=j%512;
    let numerator=100*lookup(j*1825+Math.floor(focus*4096/100));
    for(const [v,h,p] of channels)numerator+=v*lookup(j*h+p);
    const mix=Math.trunc(numerator/25000);
    let l=birth.readInt16LE(4*i)+active*Math.trunc(492*lookup(i*40)/32767)+mix;
    const r=birth.readInt16LE(4*i+2)+active*Math.trunc(492*lookup(i*56+1024)/32767)-mix;
    if(j<3840)l=(l&~1)|(desc[Math.floor(j/8)%160]>>(7-j%8)&1);
    assert.equal(pcm.readInt16LE(j*4),l);assert.equal(pcm.readInt16LE(j*4+2),r);
  }
  for(let b=1;b<12;b++)assert.ok(pcm.subarray(16384*b,16384*(b+1)).equals(pcm.subarray(0,16384)));
  return sha256(file);
}
