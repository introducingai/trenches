// Agy's T-031 break attempts, 23 December 2026, kept as tests.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {append, sha, STANCES, TARGETS} from './memory.mjs'
import {plan} from './plan.mjs'
import {compare} from './sameness.mjs'
import {imageBrief} from './imagebrief.mjs'
import {draft, approve, release} from './outbox.mjs'
const f = JSON.parse(readFileSync(new URL('./fixtures/stories.json', import.meta.url)))
const Z = '\u200b', DAY = 86_400_000
const post = (o = {}) => draft({channel: 'instagram', account: 'demo', locale: 'pt', artist: 'Fryer', caption: 'Teste', alt: 'Relógio', media: {type: 'image/jpeg', sha256: sha('m')}, source: 'https://news.example.org/a', satire: true, aiMade: true, ...o})
const go = {now: 2000, paused: false, sentToday: 0}

test('an approval cannot be stretched or signed over to a Resident', () => {
  const ok = approve(post(), {by: 'mr-g', now: 1000}), alter = (a, g = go) => () => release({...ok, approval: {...ok.approval, ...a}}, g)
  assert.equal(release(ok, go).sent, false)
  assert.throws(alter({expires: 1000 + 9 * DAY}, {...go, now: 1000 + DAY}), /altered/)
  assert.throws(alter({at: 5000, expires: 5000 + DAY}, {...go, now: 6000}), /altered/)
  assert.throws(alter({by: 'Fryer'}), /person/); assert.throws(alter({by: 'someone-else'}), /altered/)
})
test('hidden characters and suffixes do not make a Resident a person', () => {
  for (const by of ['Fryer' + Z, 'F' + Z + 'ryer', 'fryer-bot', 'the resident', 'ＦＲＹＥＲ', ' agent 7 ', Z]) assert.throws(() => approve(post(), {by, now: 1}), /person/, by)
  assert.equal(approve(post(), {by: 'mr-g' + Z, now: 1}).approval.by, 'mr-g')
})
test('a source link carries no password', () => assert.throws(() => post({source: 'https://user:pass@example.org/p'}), /source/i))
test('test and AI rows never block a human round, and test jokes are not used up', () => {
  const shown = f.candidates.filter((_, i) => i % 2 === 0).map(a => ({artist: a.artist, stance: a.stance, target: a.target, family: a.family, work: a.id}))
  const human = l => plan(f.brief, f.candidates, 'pt', l)
  for (const kind of ['synthetic', 'ai']) assert.deepEqual(human(append([], {...f.votes[0], story: f.brief.id, kind, shown})), human([]))
  assert.deepEqual(human(append([], {...f.votes[0], story: 'other', kind: 'synthetic', shown})), human([]))
  assert.notDeepEqual(human(append([], {...f.votes[0], story: 'other', kind: 'ai', shown})), human([])) // drawn and shown, so used
})
test('"none of these" has no winning reason, but a pick may skip its reason', () => {
  assert.throws(() => append([], {...f.votes[0], pick: null, why: 'art'}), /none/i)
  assert.equal(append([], {...f.votes[0], why: 'pass'}).length, 1) // the Press 84 player saves this
})
const works = ['Trickster', 'Fryer', 'Archivist'].map(artist => ({artist, maker: 'studio', sha256: sha(artist)}))
const read = (rows, more = {}) => compare(works, {reader: 'agy', planner: 'desk', sawLabels: false, rows: rows.map(([who, does, to, plain], i) => ({sha256: works[i].sha256, who, does, to, plain})), ...more})
test('the Press 80 joke in three honest verbs needs a second look', () => {
  const rows = [['machine', 'removes', 'trader', 'The AI lifts him off the button.'], ['machine', 'traps', 'trader', 'The AI gags him.'], ['machine', 'sells', 'trader', 'The AI auctions him.']]
  const r = read(rows); assert.equal(r.decision, 'look-again'); assert.equal(r.unclear.length, 3)
  const differs = r.unclear.map(u => ({pair: u.pair, why: 'Different ending.'}))
  assert.equal(read(rows, {differs}).decision, 'pass'); assert.equal(read(rows, {differs: differs.map(d => ({...d, why: ' '}))}).decision, 'look-again')
})
test('punctuation, spacing and "other" do not hide a repeat', () => {
  const third = ['crowd', 'mourns', 'object', 'A funeral.']
  assert.equal(read([['machine', 'removes', 'trader', 'AI gets rid of the trader.'], ['speaker', 'sells', 'crowd', 'AI  gets rid of the trader'], third]).decision, 'redraw')
  assert.equal(read([['machine', 'other', 'trader', 'AI mutes trader'], ['machine', 'other', 'trader', 'AI silences trader'], third]).decision, 'look-again')
})
test('image prompts catch the reported dodges', () => {
  const pay = {capCents: 100, spentCents: 0, maxPerCallCents: 20, approvedBy: 'mr-g'}, go = (scene, people = [], b = pay, palette = ['blue']) => () => imageBrief({id: 'x'}, {scene, palette, people}, b)
  for (const s of ['wall with a Coinbase emblem', 'shoe with a swoosh', "a neon sign saying 'BUY NOW'", 'an alley drawn like Moebius', 'caricature of a founder']) assert.throws(go(s), /Prompt/, s)
  for (const s of ['Musk beside a rocket', `E${Z}lon Musk beside a rocket`, 'ELON at a desk']) assert.throws(go(s, ['Elon Musk']), /real person/, s)
  assert.throws(go('joao na praia', ['João Silva']), /real person/)
  for (const by of ['Fryer', 'studio-bot', '']) assert.throws(go('a beach', [], {...pay, approvedBy: by}), /person|budget/)
  assert.match(go("the trader's empty desk, muskrats outside", ['Elon Musk'], pay, ['bone', 'terracotta'])().prompt, /#F3E7D2, #BE4E29/)
  assert.match(go('a beach')().next, /person reads/)
})
test('the shared list has room for puns and for the thing in the picture', () => { assert(STANCES.includes('wordplay')); assert(TARGETS.includes('object')) })
