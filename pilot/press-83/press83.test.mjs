import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {append, verify, learn, sha} from './memory.mjs'
import {plan} from './plan.mjs'
import {compare} from './sameness.mjs'
import {imageBrief} from './imagebrief.mjs'
import {draft, approve, release} from './outbox.mjs'
const f = JSON.parse(readFileSync(new URL('./fixtures/stories.json', import.meta.url)))
const c = structuredClone, opt = {kinds: ['synthetic'], exploreEvery: 1000}
const log = f.votes.reduce(append, [])
const ids = p => p.assignments?.map(a => a.id).join() ?? p.reason

test('acceptance: two earlier stories change an unseen third, deleting them changes it back, and the past is credited', () => {
  const before = plan(f.brief, f.candidates, 'pt', [], opt), after = plan(f.brief, f.candidates, 'pt', log, opt)
  assert.notEqual(ids(before), ids(after))
  assert.equal(ids(plan(f.brief, f.candidates, 'pt', [], opt)), ids(before))
  assert.deepEqual(after.assignments.find(a => a.artist === 'Fryer').buildsOn.map(b => b.story), ['past-one', 'past-two'])
  assert.deepEqual(after.learnedFrom, {votes: 2, stories: 2})
})
test('a win carries to a new target and survives a new stage', () => {
  const k = learn(log, opt), e = (s, t, l = 'pt') => k.estimate('Fryer', l, s, 'mock-crowd', t).mean
  assert(e('unknown', 'industry') > 1 / 3); assert(e('saturated', 'us') > 1 / 3)
  assert.equal(e('unknown', 'us', 'en'), 1 / 3) // languages stay separate
})
test('losing lowers an angle and "none of these" lowers all three', () => {
  const none = append([], {...c(f.votes[0]), pick: null, why: 'pass'}), k = learn(none, opt)
  for (const w of f.votes[0].shown) assert(k.estimate(w.artist, 'pt', 'unknown', w.stance, w.target).mean < 1 / 3)
})
test('only human votes teach by default', () => {
  assert.equal(learn(log).votes, 0)
  assert.equal(ids(plan(f.brief, f.candidates, 'pt', log, {exploreEvery: 1000})), ids(plan(f.brief, f.candidates, 'pt', [], opt)))
})
test('memory refuses edits, drops, reorders, double votes and private vocabulary', () => {
  const head = verify(log), edited = c(log); edited[0].vote.pick = 'Trickster'
  assert.throws(() => verify(edited), /altered/); assert.throws(() => verify(log.slice(1)), /altered/)
  assert.throws(() => verify([...log].reverse()), /altered/); assert.throws(() => verify(log.slice(0, 1), head), /head/)
  assert.throws(() => append(log, f.votes[0]), /already voted/)
  const odd = c(f.votes[0]); odd.judge = 'test-2'; odd.shown[0].stance = 'invoice-the-reply'
  assert.throws(() => append(log, odd), /vocabulary/)
})
test('planner holds bad briefs, headline-only rounds, judged stories and repeated jokes', () => {
  const go = (b, k = f.candidates, l = log) => plan(b, k, 'pt', l, opt)
  assert.match(go({...f.brief, quote: 'I can hold this one'}).reason, /quote/)
  assert.match(go({...f.brief, sources: [f.brief.sources[0], f.brief.sources[0]]}).reason, /independent/)
  assert.match(go(f.brief, f.candidates.map(x => ({...x, reads: 'claim'}))).reason, /reaction/)
  assert.match(go({...f.brief, id: 'past-one'}).reason, /already judged/)
  const old = f.candidates.map(x => x.artist === 'Fryer' ? {...x, family: 'joke-b'} : x)
  assert.match(go(f.brief, old).reason, /repeated/)
  assert.equal(go(f.brief, old.map(x => ({...x, callback: true}))).decision, 'draw')
})
test('one take in five explores, on schedule', () => {
  let l = [], turns = []
  for (let s = 0; s < 5; s++) {
    const p = plan({...f.brief, id: 'story-' + s}, f.candidates, 'pt', l, {kinds: ['synthetic']})
    turns.push(p.assignments.map(a => a.exploring))
    l = append(l, {...c(f.votes[0]), story: 'story-' + s, shown: f.votes[0].shown.map(w => ({...w, family: `${w.family}-${s}`}))})
  }
  assert.deepEqual(turns.flat().map((x, i) => x ? i + 1 : 0).filter(Boolean), [5, 10, 15])
})
test('blind read catches the repeated joke that relabelling hid', () => {
  const works = ['a', 'b', 'c'].map((x, i) => ({sha256: sha(x), artist: ['Trickster', 'Fryer', 'Archivist'][i], maker: 'studio'}))
  const row = (i, who, does, to) => ({sha256: works[i].sha256, who, does, to, plain: [who, does, to].join(' ')})
  const read = {reader: 'agy', planner: 'desk', sawLabels: false, rows: [row(0, 'machine', 'removes', 'trader'), row(1, 'machine', 'removes', 'trader'), row(2, 'machine', 'sells', 'trader')]}
  assert.equal(compare(works, read).decision, 'redraw')
  read.rows[1] = row(1, 'speaker', 'contradicts', 'speaker'); assert.equal(compare(works, read).decision, 'look-again')
  read.differs = [{pair: [works[0].sha256, works[2].sha256], why: 'One throws him out, the other puts a price on him.'}]; assert.equal(compare(works, read).decision, 'pass')
  assert.equal(compare(works, {...read, alike: [works[0].sha256, works[2].sha256]}).decision, 'redraw')
  assert.throws(() => compare(works, {...read, reader: 'Fryer'}), /cannot be/); assert.throws(() => compare(works, {...read, sawLabels: true}), /blind/)
})
test('image briefs need money approved, avoid people, logos, lettering and artists, and never ship raw', () => {
  const a = {id: 'x'}, look = {scene: 'an empty street crossing at dusk', palette: ['teal', 'orange']}, pay = {capCents: 100, spentCents: 60, maxPerCallCents: 20, approvedBy: 'mr-g'}
  assert.equal(imageBrief(a, look, pay).use, 'reference-only')
  assert.throws(() => imageBrief(a, look, null), /off/); assert.throws(() => imageBrief(a, look, {...pay, spentCents: 90}), /cap/)
  for (const scene of ['a street in the style of someone', 'a wall with a logo', 'a portrait of a founder', 'a sign saying “hi”']) assert.throws(() => imageBrief(a, {...look, scene}, pay), /Prompt/)
  assert.throws(() => imageBrief(a, {...look, scene: 'Jane Roe at a crossing', people: ['Jane Roe']}, pay), /real person/)
})
const post = (over = {}) => draft({channel: 'instagram', account: 'demo', locale: 'pt', artist: 'Fryer', caption: 'Teste', alt: 'Um semáforo verde', media: {type: 'image/jpeg', sha256: sha('m')}, source: 'https://news.example.org/a', satire: true, aiMade: true, ...over})
test('nothing leaves without a person, and any edit voids approval', () => {
  const now = 1000, go = {now, paused: false, sentToday: 0}
  assert.throws(() => release(post(), go), /Not approved/); assert.throws(() => approve(post(), {by: 'Fryer', now}), /person/); assert.throws(() => approve(post(), {by: 'agent-7', now}), /person/)
  const ok = approve(post(), {by: 'mr-g', now})
  assert.equal(release(ok, go).sent, false)
  assert.throws(() => release({...ok, caption: 'Outra'}, go), /Changed/); assert.throws(() => release(ok, {...go, paused: true}), /paused/)
  assert.throws(() => release(ok, {...go, now: now + 86_400_000}), /expired/); assert.throws(() => release(ok, {...go, sentToday: 2}), /limit/)
})
test('channel rules: X label and no trends, TikTok by hand, no tagging, labels required', () => {
  const x = {channel: 'x', trending: false, media: {type: 'image/png', sha256: sha('m')}}
  assert.throws(() => approve(post(x), {by: 'mr-g', now: 1}), /label/); assert.throws(() => post({...x, trending: true}), /trending/)
  assert.throws(() => post({...x, trending: undefined}), /Say whether/)
  assert.throws(() => post({caption: 'oi @alguem'}), /tagging/); assert.throws(() => post({caption: 'oi ＠alguem'}), /tagging/); assert.throws(() => post({aiMade: false}), /AI-made/)
  const t = approve(post({channel: 'tiktok', media: {type: 'video/mp4', sha256: sha('v')}}), {by: 'mr-g', now: 1})
  assert.equal(release(t, {now: 2, paused: false, sentToday: 0}).route, 'manual')
})
test('no module can reach the network or read a key', () => {
  for (const n of readdirSync(new URL('.', import.meta.url)).filter(n => n.endsWith('.mjs') && !n.includes('.test.')))
    assert.doesNotMatch(readFileSync(new URL(n, import.meta.url), 'utf8'), /fetch\(|node:(https?|net|tls|dgram|child_process)|process\.env|WebSocket/, n)
})
test('one story can be judged once per language, and its own translation is not a repeat', () => {
  const p = plan(f.brief, f.candidates, 'en', [], opt)
  const vote = {...c(f.votes[0]), story: f.brief.id, locale: 'en', shown: p.assignments.map(a => ({artist: a.artist, stance: a.stance, target: a.target, family: a.family, work: a.id}))}
  const l = append([], vote)
  assert.equal(ids(plan(f.brief, f.candidates, 'pt', l, opt)), ids(plan(f.brief, f.candidates, 'pt', [], opt)))
  assert.match(plan(f.brief, f.candidates, 'en', l, opt).reason, /already judged/)
  const later = plan({...f.brief, id: 'later-story'}, f.candidates, 'pt', l, opt) // a new story cannot reuse those jokes in any language
  assert(!later.assignments?.some(a => vote.shown.some(w => w.family === a.family)))
})
test('a brand name is not a color', () => {
  const pay = {capCents: 100, spentCents: 0, maxPerCallCents: 20, approvedBy: 'mr-g'}
  assert.throws(() => imageBrief({id: 'x'}, {scene: 'a beach', palette: ['disney']}, pay), /Palette/)
  assert(imageBrief({id: 'x'}, {scene: 'a beach', palette: ['#003bd4', 'cream']}, pay).prompt)
})
