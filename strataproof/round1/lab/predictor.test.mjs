import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {decodeArchive} from './predictor-reader.mjs';
import {createPredictorContest,encodePredictorArchive,predictorSchema} from './predictor-engine.mjs';
import {heldOutClip} from './holdout.mjs';

const readerSource=await readFile(new URL('./predictor-reader.mjs',import.meta.url),'utf8');
const fixture=heldOutClip();
const judge=createPredictorContest({readerSource,training:[fixture],holdout:[fixture],decodeArchive});
test('all data-only opcodes preserve the fixture through the independent stack reader',async()=>{
  const terms=['zero','firstFrame','left','up','frame','corner','frameLeft','frameUp','frameCorner'];
  const binary=['min','max','xor','add','sub','avg'];
  const samples=[...terms.map(t=>[t]),...binary.map(o=>['frame','up',o]),['frame','left','up','median'],
    ['firstFrame','zero','frame','left','ifEq'],['frame','left','up','median','frameLeft','sub','corner','add']];
  for(const program of samples){
    const encoded=encodePredictorArchive({program},[fixture],readerSource);
    const [out]=decodeArchive(encoded);
    assert.deepEqual(out,fixture);
  }
  assert.deepEqual(Object.keys(predictorSchema.tokens).sort(),[...terms,...binary,'median','ifEq'].sort());
});
test('reject invalid bytecode, malformed packets, overflow, and unexpected public entry shape',async()=>{
  for(const candidate of [{program:['fetch']},{program:['frame'],source:'eval'},{program:[]},{program:['left','up']},
    {program:['zero','ifEq']},{program:Array(16).fill('zero')},{program:Array(9).fill('frame')}]) {
    await assert.rejects(judge(candidate));
  }
  const e=encodePredictorArchive({program:['frame']},[fixture],readerSource);
  assert.throws(()=>decodeArchive(e.slice(0,-1)));
  assert.throws(()=>decodeArchive(Uint8Array.from([...e,0])));
  const invalid=e.slice();invalid[8+new TextEncoder().encode(readerSource).length+1]=255;
  assert.throws(()=>decodeArchive(invalid));
});
test('baseline equality, archived candidate digest and counted reader bytes are reproducible',async()=>{
  const baseline=await judge({program:['frame']});
  assert.equal(baseline.training.savedBytes,0);
  assert.equal(baseline.beatsBaselineOnBoth,false);
  const sample=await judge({program:['firstFrame','zero','frame','left','ifEq']});
  assert.equal(sample.readerBytes,new TextEncoder().encode(readerSource).byteLength);
  assert.equal(sample.programSha256,'0bf5e52dae416b2b19287b7397072dd7aa089a2fd6439ca766bfccd3b2ba155d');
  assert.equal(sample.holdout.savedBytes,2);
  assert.equal(sample.holdout.bundleSha256,'bb9410eccdcaf3a66baa6fc244cd1c030c7d378f5a40f1b9e73665b93a436b1e');
  assert.deepEqual(sample,await judge(sample.candidate));
});
