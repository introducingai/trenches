import test from 'node:test';
import assert from 'node:assert/strict';
import {receiptPolicy} from '../pq01/receipts/policy.mjs';

test('PQ-03 seals require the exact evidence domain, fixed source and matching digest',()=>{
  const digest='a'.repeat(64), issuer='b'.repeat(64), corpus='/proof/pq-03/corpus.json';
  const result='/api/proof/pq03/receipts/'+digest+'.json';
  const policy=receiptPolicy([{path:corpus,sha256:digest}]);
  for(const path of [corpus,result]) {
    assert.equal(policy.message('PQ-03',path,digest,issuer),
      'STRATA/PQ-03/HOSTED-EVIDENCE/1\nissuer-sha256='+issuer+'\nsource='+path+'\nsha256='+digest+'\n');
    assert.throws(()=>policy.message('PQ-01',path,digest,issuer));
    assert.throws(()=>policy.message('PQ-03',path,issuer,issuer));
  }
  for(const path of ['/api/proof/pq03','/api/proof/pq03/held-out.json','/proof/pq-03/arbitrary.json',result+'?x=1']) {
    assert.equal(policy.family(path),null);
  }
});
