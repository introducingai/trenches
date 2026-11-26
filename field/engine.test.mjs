import test from 'node:test';
import assert from 'node:assert/strict';
import { fresh, advance, submit, toggle, project, RESIDENTS } from './engine.mjs';

const START = 1700000000000;
const END = START + 60000;
const guestChair = { round: 1, role: 'cook', motif: 'chair', move: 'place' };

test('four residents share one round and reveal the roster’s mutation at halfway', () => {
  const s = fresh(START);
  const view = project(s, START);
  assert.equal(view.round, 1);
  assert.equal(view.duration, 60);
  assert.equal(view.roster.filter(r => r.active).length, 4);
  assert.equal(view.inherited.originRound, 0);
  assert.equal(view.inherited.motif, 'bowl');
  assert.equal(view.mutation, null);
  assert.equal(project(s, START + 29999).mutationRevealed, false);
  assert.match(project(s, START + 30000).mutation, /seam/i);
  assert.deepEqual(advance(s, END - 1), []);
  assert.equal(advance(s, END).length, 1);
  assert.equal(project(s).round, 2);
});

test('a new roster latches exactly once at the round boundary and changes the beat and mutation', () => {
  const s = fresh(START);
  for (const id of ['graft', 'avo', 'console']) toggle(s, id, false, START + 10);
  assert.equal(project(s).roster.filter(r => r.active).length, 4);
  assert.equal(project(s).roster.filter(r => r.nextActive).length, 1);
  assert.equal(project(s).duration, 60);
  const [record] = advance(s, END);
  assert.equal(record.finalists.length, 4);
  assert.deepEqual(s.currentIds, ['lobo']);
  assert.equal(project(s).duration, 105);
  assert.equal(project(s).mutationHost, 'Lobo');
  assert.match(project(s, END + 52500).mutation, /relay/i);
  assert.equal(advance(s, END + 105000)[0].author, 'Lobo');
});

test('a sleeping field records no extra rounds; waking it starts a full new turn', () => {
  const s = fresh(START);
  for (const r of RESIDENTS) toggle(s, r.id, false, START + 10);
  assert.equal(advance(s, END).length, 1);
  assert.equal(project(s).paused, true);
  const wake = END + 86400000;
  assert.deepEqual(advance(s, wake), []);
  assert.throws(() => submit(s, { ...guestChair, round: 2 }, wake), /activate/i);
  toggle(s, 'avo', true, wake);
  const view = project(s);
  assert.equal(view.round, 2);
  assert.equal(view.startedAt, wake);
  assert.equal(view.closesAt, wake + 105000);
  assert.equal(view.mutationHost, 'Avózinha');
  assert.equal(view.paused, false);
});

test('closed and stale input cannot rewrite a past or future round', () => {
  const s = fresh(START);
  assert.throws(() => toggle(s, 'graft', false, END), /closed/);
  assert.throws(() => submit(s, guestChair, END), /closed/);
  assert.throws(() => submit(s, { ...guestChair, round: 2 }, START), /another round/);
  advance(s, END + 180000, 1);
  assert.throws(() => submit(s, { ...guestChair, round: 2 }, END + 1), /behind/);
  assert.throws(() => toggle(s, 'avo', false, END + 180000), /closed/);
  assert.deepEqual(advance(s, END), []);
  assert.equal(advance(s, END + 180000, 20).length, 3);
});

test('a guest can win under the shared rubric, carrying a persistent prop into the next turn', () => {
  const s = fresh(START);
  submit(s, guestChair, START + 1500);
  assert.deepEqual(project(s).human.motif, 'chair');
  assert.throws(() => submit(s, guestChair, START + 2000), /already in/);
  const [record] = advance(s, END);
  assert.equal(record.finalists.length, 5);
  assert.equal(record.authorId, 'guest');
  assert.equal(record.patch.before, null);
  assert.equal(record.patch.after.slotId, 'avo');
  assert.equal(project(s).human, null);
  assert.equal(project(s).inherited.author, 'Guest player');
  assert.equal(project(s).scene.length, 2);
  submit(s, { ...guestChair, round: 2 }, END + 1);
  assert.equal(project(s).human.round, 2);
});

test('entries from either side score identically for identical material and move', () => {
  const base = fresh(START);
  const [control] = advance(base, END);
  const mirror = control.finalists[0];
  const s = fresh(START);
  submit(s, { ...mirror, round: 1 }, START);
  const [record] = advance(s, END);
  const guest = record.finalists.find(person => person.authorId === 'guest');
  assert.deepEqual(guest.breakdown, mirror.breakdown);
  assert.equal(guest.score, mirror.score);
});

test('batch catch-up, visiting every round and restoring from JSON produce the same field and full archive', () => {
  const onTime = fresh(START);
  const chunked = fresh(START);
  const expected = [];
  for (let n = 1; n <= 37; n++) expected.push(...advance(onTime, START + n * 60000));
  const requested = START + 37 * 60000;
  let restored = JSON.parse(JSON.stringify(chunked));
  const actual = [];
  while (restored.closesAt <= requested) {
    actual.push(...advance(restored, requested, 3));
    restored = JSON.parse(JSON.stringify(restored));
  }
  assert.deepEqual(actual, expected);
  assert.deepEqual(restored, onTime);
  assert.deepEqual(advance(restored, requested), []);
  assert.deepEqual(restored.recent.map(r => r.round), [37, 36, 35, 34, 33]);
});

test('archive patches reconstruct and reverse the complete scene including origin and placement', () => {
  const s = fresh(START);
  const opening = structuredClone(s.scene);
  const replay = new Map(opening.map(prop => [prop.id, prop]));
  const records = advance(s, START + 100 * 60000);
  for (const { patch, inheritedId } of records) {
    assert.ok(replay.has(inheritedId));
    assert.deepEqual(replay.get(patch.after.id) ?? null, patch.before);
    replay.set(patch.after.id, patch.after);
  }
  assert.deepEqual([...replay.values()], s.scene);
  assert.equal(s.scene.length, 4);
  const bowl = s.scene.find(prop => prop.motif === 'bowl');
  assert.equal(bowl.originRound, 0);
  assert.ok(bowl.edits > 0);
  for (const { patch } of records.reverse()) {
    if (patch.before) replay.set(patch.after.id, patch.before);
    else replay.delete(patch.after.id);
  }
  assert.deepEqual([...replay.values()], opening);
});

test('invalid inputs and out-of-order timestamps leave state unchanged', () => {
  const s = fresh(START);
  const before = structuredClone(s);
  assert.throws(() => toggle(s, 'ghost', true, START));
  assert.throws(() => toggle(s, 'avo', 'false', START));
  assert.throws(() => submit(s, { ...guestChair, role: 'bogus' }, START));
  assert.throws(() => submit(s, { ...guestChair, motif: '__proto__' }, START));
  assert.throws(() => advance(s, Number.NaN));
  assert.throws(() => advance(s, END, -1));
  assert.deepEqual(s, before);
  advance(s, START + 11);
  assert.throws(() => toggle(s, 'avo', false, START + 10), /behind/);
});

test('the workbench gradually reveals frozen entries, then the archive records those exact submissions', () => {
  const s = fresh(START);
  const counts = [[0,0],[5999,0],[6000,1],[16199,1],[16200,2],[32399,2],[32400,3],[43199,3],[43200,4]];
  let previous = [];
  for (const [offset, n] of counts) {
    const shown = project(s, START + offset).workbench;
    assert.equal(shown.length, n);
    assert.deepEqual(shown.slice(0, previous.length), previous);
    previous = shown;
  }
  toggle(s, 'lobo', false, START + 43201);
  assert.deepEqual(project(s).workbench, previous);
  submit(s, guestChair, START + 44000);
  const revealed = project(s).workbench;
  assert.equal(revealed.at(-1).authorId, 'guest');
  const [result] = advance(s, END);
  for (const work of revealed) {
    const finalist = result.finalists.find(entry => entry.authorId === work.authorId);
    assert.deepEqual(Object.keys(work).sort(), ['author', 'authorId', 'inscription', 'motif', 'move', 'role']);
    for (const key of Object.keys(work)) assert.equal(finalist[key], work[key]);
  }
  assert.deepEqual(project(s).workbench, []);
});

test('a single active resident begins performing in the first tenth of the next round', () => {
  const s = fresh(START);
  for (const r of RESIDENTS.filter(r => r.id !== 'avo')) toggle(s, r.id, false, START);
  advance(s, END);
  assert.deepEqual(project(s, END + 10499).workbench, []);
  const [performer] = project(s, END + 10500).workbench;
  assert.equal(performer.authorId, 'avo');
  toggle(s, 'avo', false, END + 10500);
  advance(s, END + 105000);
  assert.deepEqual(project(s).workbench, []);
});
