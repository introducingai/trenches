'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {createHash}=require('node:crypto');
const {execFileSync}=require('node:child_process');
const here=__dirname;
const read=name=>fs.readFileSync(path.resolve(here,name));
const doc=name=>JSON.parse(read(name));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const benchmark=doc('fused-evidence.json');
const primary=doc('../evidence.json');
test('same fixture and same packets across separate decoder-bytecode formats',()=>{
 assert.equal(benchmark.baseEvidenceSHA256,digest(read('../evidence.json')));
 assert.equal(benchmark.sourceSHA256,digest(read('FusedMotion.sol')));
 const first=doc('../challenger-deployments.json');
 const second=doc('fused-deployments.json');
 assert.deepEqual(first.deployments.map(x=>x.clip),second.deployments.map(x=>x.clip));
 for(const [i,source] of first.deployments.entries()){
  const fused=second.deployments[i];
  const bytes=record=>Buffer.from(record.initcode.slice(2),'hex').subarray(15);
  const extract=code=>code.subarray(code.length-2-code.readUInt16BE(code.length-2),code.length-2);
  const basePacket=extract(bytes(source)), newPacket=extract(bytes(fused));
  assert.deepEqual(newPacket,basePacket);
  assert.equal(fused.expectedRGBA256,source.expectedRGBA256);
  const row=primary.rows.find(x=>x.clip===source.clip&&x.strategy==='challenger');
  assert.equal(digest(newPacket),row.packetSHA256);
  assert.equal(source.expectedRGBA256,row.rgbaSHA256);
 }
});
test('local gas and size summaries match every recorded deployment',()=>{
 assert.equal(benchmark.rows.length,12);
 assert.equal(benchmark.checks.rejectedMalformed,7);
 const sums={};
 for(const r of benchmark.rows) {
  const id=r.encoder+'/'+r.decoder;
  const group=sums[id]||(sums[id]={runtimeBytes:0,deployGas:0,readGas:0,packetBytes:0});
  for(const k of Object.keys(group)) group[k]+=r[k];
  assert.equal(r.runtimeBytes,r.decoderBytes+r.packetBytes+2);
 }
 assert.deepEqual(benchmark.totals,sums);
 assert(benchmark.totals['byte-minimum/FusedMotion'].readGas<benchmark.totals['byte-minimum/S1Reader'].readGas);
 assert(benchmark.totals['token-tradeoff/FusedMotion'].readGas<benchmark.totals['byte-minimum/FusedMotion'].readGas);
});
test('fused archive replays all pixel hashes from a second clean EVM',()=>{
 const stdout=execFileSync(process.execPath,[path.join(here,'../replay.cjs'),path.join(here,'fused-deployments.json')],{encoding:'utf-8'});
 for(const clip of doc('fused-deployments.json').deployments) assert(stdout.includes(clip.expectedRGBA256));
});
