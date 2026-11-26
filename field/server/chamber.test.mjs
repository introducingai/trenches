import { test } from 'node:test';
import assert from 'node:assert/strict';
import { advance, fresh, project, submit, toggle } from '../engine.mjs';
import { chamberRecord } from '../web/chamber.mjs';

test('the seed bowl is attributed even before the archive exists', () => {
  const snapshot = project(fresh(0));
  assert.match(chamberRecord(snapshot, 'avo').material, /Avózinha left the soup bowl here before the first round/);
  assert.match(chamberRecord(snapshot, 'avo').margin, /first round/);
  assert.match(chamberRecord(snapshot, 'graft').material, /empty/);
  assert.equal(chamberRecord(null, null).material, '');
});

test('a settled contribution stays distinct from a resident proposal that only entered the archive', () => {
  const state = fresh(0);
  submit(state, { round: 1, role: 'cook', motif: 'chair', move: 'place' }, 1000);
  toggle(state, 'avo', false, 1001);
  assert.match(chamberRecord(project(state), 'avo').status, /Rests next round/);
  const [record] = advance(state, 60000);
  const snapshot = project(state);
  assert.equal(record.authorId, 'guest');
  const cook = chamberRecord(snapshot, 'avo');
  assert.match(cook.status, /resting/);
  assert.match(cook.material, /Guest player placed the folding chair in round 1/);
  assert.match(cook.material, /soup bowl/);
  const proposal = record.finalists.find(entry => entry.authorId === 'avo');
  assert.ok(cook.margin.includes('round 1, Avózinha proposed to ' + proposal.move));
  assert.match(cook.margin, /Guest player’s edit/);
});

test('the label follows a moved item and keeps its original attribution', () => {
  const state = fresh(0);
  const snapshot = project(state);
  snapshot.scene[0] = {...snapshot.scene[0], author:'Lobo', round:8, slotId:'console', move:'relay'};
  const moved = chamberRecord(snapshot, 'console').material;
  assert.match(moved, /Lobo relayed the soup bowl in round 8/);
  assert.match(moved, /Avózinha before the first round/);
  assert.match(chamberRecord(snapshot, 'avo').material, /empty/);
});

test('slate reads five actual rounds in chronological order, keeping absent rounds empty', async () => {
  const {slateRounds}=await import('../web/slate.mjs');
  const rounds=[
    {round:6, authorId:'avo',finalists:[{authorId:'avo'}]},
    {round:5, authorId:'guest',finalists:[{authorId:'avo'},{authorId:'guest'}]},
    {round:4, authorId:'guest',finalists:[{authorId:'guest'}]}
  ];
  assert.deepEqual(slateRounds(rounds,'avo'),['absent','absent','absent','proposed','selected']);
  assert.equal(rounds[0].round,6);
});
