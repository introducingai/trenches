import assert from 'node:assert/strict';
import test from 'node:test';
import {summarizeKyunStatus} from './kyun-status.mjs';

test('Kyun status counts signed machine records and labels each remaining job',async()=>{
  const buildJob=(problem,n)=>({problem,receiptSha256:n.repeat(64),operation:'check'});
  const pq=buildJob('PQ-01','1'),archive=buildJob('ARCHIVE-01','2');
  const url='/api/proof/pq01/kyun/ml-dsa-65/receipts/PQ-01/'+pq.receiptSha256+'.json';
  const status=Response.json({schema:'strata.kyun.status/2',state:'enrolled',jobs:[{...pq,attestationUrl:url},archive]},
    {headers:{'Cache-Control':'no-store','etag':'old','content-length':'5'}});
  const res=await summarizeKyunStatus(status),data=await res.json();
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  assert.equal(res.headers.get('etag'),null);
  assert.equal(res.headers.get('content-length'),null);
  assert.deepEqual(data.summary,{total:2,signed:1,pending:1});
  assert.equal(data.jobs[0].attestationState,'signed');
  assert.equal(data.jobs[0].attestationUrl,url);
  assert.equal(data.jobs[1].attestationState,'awaiting-machine-attestation');
  assert.equal(data.jobs[1].attestationUrl,undefined);
  assert.match(data.jobs[1].description,/file bytes/);
  assert.equal(data.state,'enrolled');
});

test('Kyun errors and non-status responses keep their original body and headers',async()=>{
  for(const res of [new Response('Unavailable',{status:503}),Response.json({schema:'strata.kyun.attestation/2'})]) {
    assert.equal(await summarizeKyunStatus(res),res);
    assert.equal(res.bodyUsed,false);
  }
});
