import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {problem,runProofStage,runRound,verifyProof} from './round-zero.mjs';

const load = async file => readFile(new URL(file,import.meta.url));
const original = JSON.parse(await load('round-zero-run.json'));
const {result} = original;
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('the historical recipe, original artwork and modeled remix match their separate fixtures', async () => {
  assert.equal(sha(Buffer.from(problem.originalRecipeHex,'hex')),problem.originalRecipeSha256);
  assert.equal(sha(await load('captionist-original.svg')),problem.originalSvgSha256);
  assert.equal(sha(await load('captionist-remix.svg')),'1ec090f876d8203f884f4f77b0880a5375c20ddf79d3bc7829986f01a4b49626');
  assert.equal(result.modeledRecipeSha256,'c8a16c77643c9ff5d6a79d654e536f9f9c5794ba63d456e59724f900a534c090');
  assert.deepEqual(JSON.parse(await load('round-zero-problem.json')),problem);
});

test('every stage reproduces the recorded result, minimum and independent census', async () => {
  const events=[];
  const rerun=await runRound({onEvent:event=>events.push(event)});
  assert.deepEqual(rerun.result,result);
  assert.equal(result.bestBytes,64);
  assert.equal(result.baselineBytes,192);
  assert.deepEqual(result.frontier,[2,6]);
  assert.equal(result.masksChecked,255);
  assert.equal(result.feasibleFrontiers,10);
  assert.deepEqual(events.map(e=>e.stage),['archive','baseline','solve','verify','certify']);
  assert.deepEqual(events.map(e=>e.id),[1,2,3,4,5]);
  assert.notEqual(rerun.runId,original.runId);
});

test('a reader verifies both roots from changed records, witness and public root pair alone', async () => {
  assert.equal(await verifyProof(result.proof,{oldRoot:result.oldRoot,newRoot:result.newRoot}),true);
  const source=(await runProofStage('archive')).output;
  const expanded=structuredClone(result.proof);
  expanded.witness=[4,5,6].map(node=>({node,digest:source.oldTree[node]}));
  assert.equal(await verifyProof(expanded,result),true);
});

test('a missing, corrupted, overlapping or repositioned witness fails closed', async () => {
  const cases=[p=>p.witness.pop(),p=>p.witness.push(p.witness[0]),p=>p.witness[0].digest='1'.repeat(64),
    p=>p.witness[0].node=7,p=>p.witness[1].node=3,p=>p.edits.reverse(),p=>p.edits[1].before=p.edits[1].after,
    p=>p.edits[1].after=p.edits[0].after,p=>p.edits[0].index=5,p=>p.witness[0].node=1];
  for (const mutate of cases) {
    const copy=structuredClone(result.proof);
    mutate(copy);
    await assert.rejects(verifyProof(copy,result));
  }
  await assert.rejects(verifyProof(result.proof,{oldRoot:result.newRoot,newRoot:result.oldRoot}));
});

test('receipt digest identifies the experiment and excludes timing and host IDs', () => {
  const {receiptSha256,...core}=result;
  assert.equal(sha(JSON.stringify(core)),receiptSha256);
  assert.equal(receiptSha256,'d678a0d9d432beddcbdae3b12560683ae897cc2f21d5372b6aff389014caa056');
  assert.equal(original.events.at(-1).data.receiptSha256,receiptSha256);
});
