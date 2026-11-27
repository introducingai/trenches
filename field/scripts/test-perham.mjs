import assert from 'node:assert/strict';
import test from 'node:test';
import {aidPost,cutaway,impression,proof} from '../web/perham-study.mjs';

test('the study starts with published proportions and transfers its second line only on contact',()=>{
  assert.deepEqual(aidPost,{width:4,length:3.5,depth:1.5,southBench:.8});
  const bench=proof('bench'),aisle=proof('aisle');
  assert.equal(bench.headline,aisle.headline);
  assert.match(bench.reply,/BRING THE ROOM/);
  assert.equal(aisle.reply,'');
  assert.match(impression('bench'),/BRING THE ROOM/);
  assert.doesNotMatch(impression('aisle'),/BRING THE ROOM/);
  assert.notEqual(cutaway('bench'),cutaway('aisle'));
  for(const placement of ['bench','aisle']){
    assert.equal(cutaway(placement),cutaway(placement));
    assert.equal(impression(placement),impression(placement));
  }
  assert.throws(()=>cutaway('north'));
});
