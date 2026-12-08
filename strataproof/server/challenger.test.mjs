import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {commissionFor, proposeBatch, verifyBatch} from '../engine/batch-contest.mjs';
import {handleChallenge} from './challenger.mjs';

const context = {round:4,seed:createHash('sha256').update('strataproof public checker conformance').digest('hex')};
const candidate = proposeBatch(context);
const problem = commissionFor(context);
const reviewed = verifyBatch(context,candidate);
assert(reviewed?.ok);
const commission = {problem,commissionHash:candidate.commissionHash,optimum:reviewed.evidence.optimum};
const address = 'https://research.example';
const post = (body,headers = {'Content-Type':'application/json'}) =>
  handleChallenge(new Request(address + '/api/check', {method:'POST',body,headers}), commission);
const send = obj => post(JSON.stringify(obj));

test('public work pins the complete problem and standard CLI format',async () => {
  const response = await handleChallenge(new Request(address + '/api/work'),commission);
  assert.equal(response.status,200);
  const work = await response.json();
  assert.deepEqual(work.problem,problem);
  assert.equal(work.commissionHash,candidate.commissionHash);
  assert.equal(work.submit.maxBytes,32768);
  assert.equal((await handleChallenge(new Request(address + '/api/nope'),commission)),null);
});

test('retains independently reviewed optimum and produces a repeatable digest',async () => {
  const response = await send(candidate);
  assert.equal(response.status,200);
  const result = await response.json();
  assert.equal(result.receipt.verdict.qualification,'optimal');
  assert.equal(result.receipt.verdict.minimumCalls,reviewed.evidence.optimum);
  assert.deepEqual(result.receipt.verdict.entries.map(({solver,calls})=>({solver,calls})),reviewed.evidence.entries);
  assert.deepEqual(result.receipt.candidate,candidate);
  assert.equal(result.sha256,createHash('sha256').update(JSON.stringify(result.receipt)).digest('hex'));
  const reordered = Object.fromEntries(Object.entries(candidate).reverse());
  assert.equal((await (await send(reordered)).json()).sha256,result.sha256);
});

test('reports feasible schedules above the minimum without claiming optimality',async () => {
  const schedule=candidate.entries.at(-1).schedule.flatMap(group => group.map(id => [id]));
  assert(schedule.length>commission.optimum);
  const entry={...candidate,entries:[{solver:'single-issue',schedule}]};
  const response=await send(entry);
  assert.equal(response.status,200);
  const {receipt}=await response.json();
  assert.equal(receipt.verdict.qualification,'feasible');
  assert.equal(receipt.verdict.entries[0].optimal,false);
  assert.equal(verifyBatch(context,entry).ok,false);
});

test('rejects a mixed branch, repeated work, a missing action and an out-of-order fork',async () => {
  const original=candidate.entries.at(-1).schedule;
  const cases=[
    [['to-studio','to-guest'],...original],
    [original[0],original[0],...original.slice(1)],
    original.slice(0,-1),
    [['to-guest'],...original.filter(batch=>!batch.includes('to-guest'))]
  ];
  for(const schedule of cases){
    const response=await send({...candidate,entries:[{solver:'outside-agent',schedule}]});
    assert.equal(response.status,422);
    assert.equal(typeof (await response.json()).error,'string');
  }
});

test('rejects a different round, unknown fields and duplicate solver names',async () => {
  for(const input of [{...candidate,round:context.round+1},{...candidate,script:'unused'},
    {...candidate,entries:[candidate.entries[0],candidate.entries[0]]}]){
    assert.equal((await send(input)).status,422);
  }
});

test('caps the actual stream, rejects malformed data and unsupported methods',async () => {
  assert.equal((await post('{')).status,400);
  assert.equal((await post(new Uint8Array([255]))).status,400);
  assert.equal((await post('x',{'Content-Type':'text/plain'})).status,415);
  assert.equal((await post('x'.repeat(32769))).status,413);
  assert.equal((await post('{}',{'Content-Type':'application/json','Content-Length':'999999'})).status,413);
  assert.equal((await handleChallenge(new Request(address + '/api/check'),commission)).status,405);
  assert.equal((await handleChallenge(new Request(address + '/api/work'),null)).status,503);
});
