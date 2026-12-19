// Independent CS04 portfolio reader. Node.js 18+, no external packages.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const read = name => readFileSync(new URL(name, import.meta.url));
const sha = b => createHash('sha256').update(b).digest('hex');
const word = i => {const b=Buffer.alloc(4);b.writeUInt32LE(i);return b};
function crc32(bytes) {
  let state=0xffffffff;
  for(const byte of bytes) {
    state ^= byte;
    for(let i=0;i<8;i++) state=(state>>>1)^((state&1)?0xedb88320:0);
  }
  return (state^0xffffffff)>>>0;
}

export function checkCS04(wav, image, trace, manifest) {
const {kind} = manifest;
const expected = {
    trench:[3132,744,'49ca694b9965857639236278bc3c0794b80ba3a3'],
    resident:[744,3132,'c5b604e5f43888f2ad4c4da0f2a20ac2006d77aa']
}[kind];
assert.ok(expected);
assert.equal(manifest.designId, expected[0]); assert.equal(manifest.pairedDesignId, expected[1]);
assert.equal(manifest.collection.toLowerCase(),'0x'+expected[2]); assert.equal(manifest.chainId,46630);
assert.equal(manifest.tokenId, '1'); assert.equal(manifest.carrierDepth, 0);
assert.equal(manifest.profile,'strata/0x-carrier/cs04'); assert.equal(manifest.binding, 'historical-testnet');
const definition=read('./definition.json'), rules=read('./rules.txt'), profile=JSON.parse(definition);
const chamber=JSON.parse(read('./'+kind+'-archive.json'));
const proofBytes=read('../evidence/pair-1.json'), proof=JSON.parse(proofBytes);
assert.equal(sha(proofBytes),'6dfd170a04ed30157e44d16dab9ce51713e14da3bf103951e657b21d98ad614b');
assert.equal(manifest.pairProofSha256,sha(proofBytes));
assert.equal(manifest.referenceBlock,proof.block);
assert.equal(manifest.referenceBlockHash,proof.blockHash);
assert.equal(manifest.mintTransaction,proof.transactions.find(t=>t.id==='mint'&&t.outcome==='confirmed').hash);
const record=proof.records.find(x=>x.kind===kind);
assert.equal(manifest.designId,record.design);assert.equal(manifest.collection,proof[kind]);
assert.equal(manifest.sourceMetadataSha256,record.metadataHash.slice(2));
assert.equal(manifest.sourceMetadataSha256,chamber.sourceMetadataSha256);
assert.equal(manifest.sourceSvgSha256,chamber.sourceSvgSha256);
assert.equal(manifest.sourceWavSha256,chamber.sourceWavSha256);
assert.equal(sha(definition),'e86b43603308114f7a83d4aa7f6a5bfb8371ea176ce11fb7f2e6383a2fd6282d');
assert.equal(profile.rulesSha256,sha(rules)); assert.equal(manifest.rulesSha256,sha(rules));
assert.equal(manifest.definitionSha256,sha(definition));
assert.equal(manifest.encoderSha256,sha(read('./encode.py')));
const as256 = val => BigInt('0x'+val.toString('hex'));
function verify(wav,image) {
  assert.equal(wav.toString('ascii',0,4),'RIFF');
  assert.equal(wav.toString('ascii',8,12),'WAVE');
  assert.equal(wav.readUInt32LE(4)+8,wav.length);
  let offset=12;
  function chunk(tag){
    assert.equal(wav.toString('ascii',offset,offset+4),tag);
    const length=wav.readUInt32LE(offset+4);
    const value=wav.subarray(offset+8,offset+8+length);
    assert.equal(value.length,length);
    offset+=8+length;
    if(length%2) assert.equal(wav[offset++],0);
    return value;
  }
  assert.equal(chunk('fmt ').toString('hex'),'0100020080bb000000ee020004001000');
  const env=chunk('cs04'), pcm=chunk('data');
  assert.equal(offset,wav.length);
  assert.equal(env.length,2369); assert.equal(pcm.length,49152*4);
  assert.equal(env.toString('ascii',0,4),'CS04');
  assert.equal(as256(env.subarray(4,36)),46630n);
  assert.equal(env.subarray(36,56).toString('hex'),expected[2]);
  assert.equal(as256(env.subarray(56,88)),1n); assert.equal(env.readUInt32LE(88),0);
  const art=env.subarray(92,124), head=env.subarray(124,156), birth=env.subarray(220);
  assert.equal(art.toString('hex'),sha(image)); assert.deepEqual(head,Buffer.alloc(32));
  assert.equal(env.subarray(156,188).toString('hex'),sha(birth)); assert.equal(manifest.birthSha256,sha(birth));
  assert.equal(env.subarray(188,220).toString('hex'),sha(definition));
  assert.deepEqual(birth.subarray(0,2048),trace);
  assert.deepEqual([...birth.subarray(2048,-1)],chamber.columns);assert.equal(birth.at(-1),chamber.focus);
  const header=Buffer.concat([Buffer.from('TRNCSC04'),Buffer.from([4,0,1,0]),word(0),art,env.subarray(188,220),head,
    Buffer.from(sha(env),'hex'),word(48000),word(49152),word(0)]);
  const descriptor=Buffer.concat([header,word(crc32(header))]);
  const recovered=Buffer.alloc(160);
  for(let bit=0;bit<1280;bit++){
    const votes=[0,1,2].map(n=>pcm[4*(n*1280+bit)]&1).reduce((a,b)=>a+b,0);
    recovered[bit>>3]|=Number(votes>=2)<<(7-bit%8);
  }
  assert.deepEqual(descriptor,recovered);
  const sine=n=>profile.sineQ15[n%4096];
  const bands=chamber.columns.flatMap((level,index)=>level===255?[]:[[level,index]]);
  let peak=0,peakDelta=0;
  for(let j=0;j<4096;j++){
    const i=j%512;
    let sum=100*sine(1825*j+Math.floor(4096*chamber.focus/100));
    for(const [level,c] of bands)sum+=level*sine((1025+8*c)*j+1024+Math.floor(4096*(131*c%360)/360));
    const mix=Math.trunc(sum/25000);
    let l=trace.readInt16LE(4*i)+mix;
    const r=trace.readInt16LE(4*i+2)-mix;
    if(j<3840)l=(l&~1)|(descriptor[(j>>3)%160]>>(7-j%8)&1);
    assert.equal(pcm.readInt16LE(j*4),l);assert.equal(pcm.readInt16LE(j*4+2),r);
    peakDelta=Math.max(peakDelta,Math.abs(l-trace.readInt16LE(4*i)),Math.abs(r-trace.readInt16LE(4*i+2)));
    peak=Math.max(peak,Math.abs(l),Math.abs(r));
  }
  for(let k=1;k<12;k++)assert.deepEqual(pcm.subarray(k*16384,(k+1)*16384),pcm.subarray(0,16384));
  return {frames:49152,peak,peakDeltaPCM:peakDelta};
}
return verify(wav,image);
}
