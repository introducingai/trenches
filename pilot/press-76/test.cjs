'use strict'
const test = require('node:test')
const assert = require('node:assert/strict')
require('../press-74/press73/scene.js')
require('../press-74/press73/desk.js')
const stickers = require('../press-75/assets.json')
const {events, works, roles} = require('./pack.cjs')
const assets = new Set(stickers)
const languages = ['en', 'pt']
const copy = value => JSON.parse(JSON.stringify(value))

// Load the same serialized artwork as the browser, in a fresh tab for each test.
function tab() {
  globalThis.WireEvents76 = copy(events)
  globalThis.Studies76 = copy(works)
  globalThis.Stickers76 = stickers
  delete require.cache[require.resolve('./rounds.js')]
  require('./rounds.js')
  return globalThis.Arena76
}
function random(seed) {
  return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
}
const sourceID = c => c.url.split('/').at(-1)
const epoch = 1288834974657
const timestamp = id => Number(BigInt(id) >> 22n) + epoch

test('eight different dated briefs and 48 editable, localized pairs', () => {
  const arena = tab(), drawings = new Set()
  assert.deepEqual(roles, ['Trickster', 'Archivist', 'Fryer'])
  assert.deepEqual(arena.roles, roles)
  assert.equal(events.length, 8)
  assert.equal(new Set(events.map(sourceID)).size, 8)
  assert.equal(new Set(events.map(c => c.id)).size, 8)
  for (const c of arena.events) {
    assert.equal(Wire73.source(c.url), c.url)
    assert.equal(new Date(timestamp(sourceID(c))).toISOString().slice(0, 10), c.date)
    assert.match(c.ref, /^https:\/\//)
    assert.notEqual(c.en, c.pt)
    const original = arena.pitch(c), baseline = arena.pitch(c, 'quick')
    assert.deepEqual(arena.info(original), {method:'resident', c})
    assert.deepEqual(arena.info(baseline), {method:'quick', c})
    for (const lang of languages) {
      const reference = Wire73.quick(c.url, c[lang])
      for (const [i, role] of roles.entries()) {
        const art = works[c.id][i][lang]
        const quick = reference.takes.find(t => t.role === role)
        assert.ok(art.detail.trim() && c[lang].includes(art.detail))
        assert.ok(art.note.trim() && art.angle.trim() && art.card.trim())
        assert.deepEqual(original.takes[i][lang], [art.detail, art.angle])
        assert.deepEqual(baseline.takes[i][lang], quick[lang])
        assert.ok(art.scene.layers.length >= 2 && art.scene.layers.length <= 55)
        drawings.add(JSON.stringify(art.scene))
        for (const [take, expected] of [[original.takes[i], art.scene],
                                        [baseline.takes[i], Wire73.compiled(quick, lang)]]) {
          assert.equal(take.role, role)
          assert.ok(arena.owns(take))
          assert.equal(arena.owns(copy(take)), false)
          const scene = arena.scene(take, lang)
          assert.deepEqual(scene, copy(expected))
          assert.equal(scene.ratio, 'square')
          Scene70.check(scene, assets)
          scene.layers[0].x += 100
          assert.deepEqual(arena.scene(take, lang), copy(expected), 'editing must not change a ballot')
        }
      }
    }
  }
  assert.equal(drawings.size, 48)
})

for (const lang of languages) test(lang + ' pairs every post with each role once in three balanced casts', () => {
  const arena = tab(), orders = new Set(), positions = new Set(), casts = new Set()
  for (const seed of [1, 23, 104, 785]) {
    const round = arena.session(lang, 'field', random(seed))
    const pairs = new Set()
    for (let pass = 0; pass < 3; pass++) {
      const ids = [], sides = [], jobs = new Map()
      for (let i = 0; i < 8; i++) {
        const {c, slot, left, sides: pair, index, block, previewed} = round.trial()
        assert.equal(index, i)
        assert.equal(block, pass)
        assert.equal(previewed, seed !== 1 || pass > 0)
        assert.deepEqual(pair.map(t => t.role), [roles[slot], roles[slot]])
        const q = Wire73.quick(c.url, c[lang]).takes.find(t => t.role === roles[slot])
        assert.deepEqual(arena.scene(pair[left ? 1 : 0], lang), Wire73.compiled(q, lang))
        assert.deepEqual(arena.scene(pair[left ? 0 : 1], lang), copy(works[c.id][slot][lang].scene))
        ids.push(c.id)
        sides.push(left)
        jobs.set(c.id, slot)
        pairs.add(c.id + '/' + slot)
        round.vote(c.id, pass, 'A', 'picture')
      }
      assert.equal(round.trial(), null)
      assert.equal(new Set(ids).size, 8)
      assert.equal(sides.filter(Boolean).length, 4)
      const counts = roles.map((_, i) => [...jobs.values()].filter(j => j === i).length)
      assert.deepEqual(counts.sort(), [2, 3, 3])
      if (!pass) {
        orders.add(ids.join())
        positions.add(sides.join())
        casts.add(events.map(c => jobs.get(c.id)).join())
      }
      if (pass < 2) round.next()
    }
    assert.equal(pairs.size, 24)
    assert.equal(round.report().rows.length, 24)
    assert.throws(() => round.next())
    round.reset()
  }
  for (const variants of [orders, positions, casts]) assert.ok(variants.size > 1)
})

test('A and B score by position, ties, neither and skips remain separate, invalid votes do not count', () => {
  const arena = tab(), round = arena.session('en', 'field', random(42))
  const first = round.trial()
  assert.throws(() => round.next())
  for (const args of [['missing', 0, 'B'], [first.c.id, 1, 'A'], [first.c.id, 0, 'C'],
                      [first.c.id, 0, 'tie', 'bad'], [first.c.id, 0, 'skip', 'line']]) {
    assert.throws(() => round.vote(...args))
  }
  assert.equal(round.report().rows.length, 0)
  const outcomes = ['resident', 'quick', 'tie', 'neither', 'skip', 'quick', 'resident', 'quick']
  const reasons = ['line', 'picture', 'read', 'seen', 'none', 'detail', 'none', 'line']
  for (const [i, winner] of outcomes.entries()) {
    const {c, left, slot} = round.trial()
    const a = left ? 'resident' : 'quick'
    const pick = winner === a ? 'A' : ['resident','quick'].includes(winner) ? 'B' : winner
    round.vote(c.id, 0, pick, reasons[i])
    assert.deepEqual(round.report().rows[i], {id:c.id, url:c.url, pass:0, role:roles[slot],
      a, pick, reason:reasons[i], winner, previewed:false})
    assert.throws(() => round.vote(c.id, 0, pick, reasons[i]))
  }
  const report = round.report()
  assert.equal(report.lang, 'en')
  assert.equal(report.source, 'field')
  assert.equal(report.base, 'Wire73.quick')
  report.rows[0].winner = 'tampered'
  assert.equal(round.report().rows[0].winner, 'resident')
})

test('first exposure survives redraws, language switches, credited previews and resetting a ballot', () => {
  const arena = tab(), en = arena.session('en', 'field', random(9))
  const pt = arena.session('pt', 'field', random(9))
  assert.notEqual(en, pt)
  assert.equal(arena.seen.size, 0)
  const first = en.trial()
  assert.equal(first.previewed, false)
  assert.equal(arena.seen.size, 1)
  assert.equal(pt.trial().c.id, first.c.id)
  assert.equal(pt.trial().previewed, true)
  assert.equal(arena.session('en'), en)
  assert.equal(en.trial().previewed, false)
  en.vote(first.c.id, 0, 'skip')
  assert.equal(en.report().rows[0].previewed, false)
  assert.equal(pt.report().rows.length, 0)
  pt.vote(first.c.id, 0, 'tie')
  const next = en.trial()
  assert.equal(next.previewed, false)
  arena.reveal(next.c.id)
  assert.equal(en.trial().previewed, true)
  en.vote(next.c.id, 0, 'A')
  assert.deepEqual(en.report().rows.map(r => r.previewed), [false, true])
  assert.equal(en.trial().previewed, false)
  en.reset()
  const fresh = arena.session('en', 'field', random(9))
  assert.notEqual(fresh, en)
  assert.equal(fresh.report().rows.length, 0)
  assert.equal(fresh.trial().previewed, true)
  assert.equal(arena.session('pt').report().rows.length, 1)
  assert.throws(() => arena.session('fr'))
  assert.throws(() => arena.session('en', 'other'))
})

// Synthetic identifiers and timestamps only. No source or reference is fetched.
const now = Date.parse('2026-12-22T12:00:00Z')
const snowflake = ms => String(BigInt(ms - epoch) << 22n)
function dispatch(id = snowflake(now - 60000)) {
  return {url:'https://x.com/DeskSample/status/' + id, ref:'https://newsroom.org',
    en:'Three bots missed the bus.', pt:'Três robôs perderam o ônibus.',
    takes:[
      {role:'Fryer', layout:'strip', place:'hell', face:'wojak', en:['red','line'], pt:['linha','vermelha']},
      {role:'Trickster', layout:'poster', place:'casino', face:'blonde-elf', en:['no','change'], pt:['sem','troco']},
      {role:'Archivist', layout:'split', place:'beach', face:'glasses-wojak', en:['last','stop'], pt:['ponto','final']}
    ]}
}

test('inbox rejects prior desk sources, frozen stories, examples, stale dates and invalid scenes', t => {
  t.mock.method(Date, 'now', () => now)
  const arena = tab(), good = dispatch()
  const bad = [null, {}, ...events.map(c => dispatch(sourceID(c))),
    ...['2134395345727828329', '1829623778726592804', '2046976718616023279', '901',
        '0'+sourceID(good), snowflake(Date.parse('2026-12-18T23:59:59Z')), snowflake(now + 300001)].map(dispatch),
    {...good, url:good.url.replace('DeskSample', 'FictionalDesk')},
    {...good, url:good.url + '?s=1'}, {...good, stats:{origin:'demo'}},
    ...['http://newsroom.org/', 'https://example.org/report', 'https://x.com/post',
        'https://site.invalid/', 'https://localhost/'].map(ref => ({...good, ref})),
    {...good, pt:' '}, {...good, takes:good.takes.slice(1)}]
  for (const patch of [{role:'Trickster'}, {layout:'unknown'}, {face:'missing'},
                       {pt:['one']}, {en:['', 'two']}, {en:['x'.repeat(111), 'two']}]) {
    const item = dispatch()
    Object.assign(item.takes[0], patch)
    bad.push(item)
  }
  arena.accept(null)
  for (const item of bad) {
    arena.accept([item])
    assert.equal(arena.live.length, 0, 'unexpected dispatch ' + JSON.stringify(item))
  }
  assert.throws(() => arena.session('en', 'inbox'))
  arena.accept([null, good])
  assert.equal(arena.live.length, 1)
})

test('inbox deduplicates by post ID, preserves submitted art by role and keeps ballots separate', t => {
  t.mock.method(Date, 'now', () => now)
  const arena = tab(), good = dispatch(), original = copy(good)
  const field = arena.session('en', 'field', random(7))
  arena.accept([good, good])
  good.takes[0].en[0] = 'edited'
  good.en = 'changed'
  arena.accept([{...good, url:good.url.replace('DeskSample', 'NewHandle')}])
  assert.equal(arena.live.length, 1)
  const c = arena.live[0]
  assert.equal(c.date, '2026-12-22')
  assert.equal(c.en, original.en)
  assert.equal(c.url, original.url)
  for (const lang of languages) {
    const round = arena.session(lang, 'inbox', random(11))
    const jobs = new Set()
    assert.equal(round.total, 1)
    assert.equal(round.report().source, 'inbox')
    for (let pass = 0; pass < 3; pass++) {
      const {slot, sides, left, previewed} = round.trial()
      const role = roles[slot]
      jobs.add(role)
      assert.equal(previewed, lang !== 'en' || pass > 0)
      const incoming = original.takes.find(t => t.role === role)
      const quick = Wire73.quick(c.url, c[lang]).takes.find(t => t.role === role)
      assert.deepEqual(arena.scene(sides[left ? 0 : 1], lang), Wire73.compiled(incoming, lang))
      assert.deepEqual(arena.scene(sides[left ? 1 : 0], lang), Wire73.compiled(quick, lang))
      round.vote(c.id, pass, 'B')
      if (pass < 2) round.next()
    }
    assert.equal(jobs.size, 3)
    assert.equal(round.report().rows.length, 3)
  }
  assert.equal(field.report().rows.length, 0)
  assert.equal(field.total, 8)
  assert.equal(field.trial().previewed, false)
})

test('AI vs AI uses a fixed single draw, with a general model and isolated ballots', () => {
  const draw=globalThis.Draw76=require('./draw.json')
  const general=globalThis.General76=require('./open.cjs')
  const arena=tab()
  assert.equal(draw.length,8)
  for(const l of languages){
    const session=arena.session(l,'open')
    assert.throws(()=>session.next())
    assert.throws(()=>session.vote('tap',0,'A'))
    if(l==='en')assert.equal(arena.seen.size,0)
    let n=0
    for(let i=0;i<8;i++){
      const {c,sides,slot,left}=session.trial()
      if(left)n++
      assert.equal(roles[slot], draw.find(x=>x.id===c.id).role)
      assert.equal(sides[+left].role,'General')
      const art=general[c.id][l]
      assert.ok(c[l].includes(art.detail))
      assert.equal(art.card,'original')
      assert.deepEqual(arena.scene(sides[+left],l),copy(art.scene))
      Scene70.check(art.scene,assets)
      assert.deepEqual(arena.scene(sides[+!left],l),copy(works[c.id][slot][l].scene))
      session.vote(c.id,0,left?'B':'A')
    }
    assert.equal(n,4)
    assert.equal(session.trial(),null)
    assert.equal(session.report().base,'General')
    assert.ok(session.report().rows.every(r=>r.winner==='general'))
    assert.equal(arena.session(l,'field').report().rows.length,0)
    assert.throws(()=>session.next())
  }
})


test('AI score, fixed field, generated works and original draw reproduce',()=>{
  const {grades}=require('./review.cjs'),crypto=require('node:crypto')
  const checksum=bytes=>crypto.createHash('sha256').update(bytes).digest('hex')
  assert.equal(checksum(require('node:fs').readFileSync(__dirname+'/events.json')),'ffd3a80606bbacfbd240192db0b820ecb23664db081429030e3ce4eb0eaec6d8')
  assert.equal(require('./pack.cjs').digest,'b9a68ab3f7fde2a0380991cf23a8817753d746d02bccf730e22bd7d003b6b052')
  assert.equal(checksum(JSON.stringify(require('./open.cjs'))+'\n'),'8c3339e4d756488164794b402d926db6ff1785629fbc1650cf422fb03178c33d')
  const rows=require('./ai.json'),chal=require('./challenge.json')
  const first=rows.filter(r=>r.lang==='en'&&r.n<=8)
  for(const row of require('./draw.json'))assert.equal(first.find(r=>r.id===row.id).role,row.role)
  assert.deepEqual(grades(rows,'quick').at(-1),{lang:'all',events:8,resident:39,quick:0,tie:0,neither:9,skip:0,eventMarginPP:81.25})
  assert.deepEqual(grades(chal,'general').at(-1),{lang:'all',events:8,resident:6,general:9,tie:0,neither:1,skip:0,eventMarginPP:-18.75})
})
test('export parser checks attribution, balance and completeness without mixing lanes',()=>{
  const arena=tab(),{ballot}=require('./review.cjs')
  globalThis.Draw76=require('./draw.json')
  globalThis.General76=require('./open.cjs')
  for(const lane of ['field','open']){
    const s=arena.session('pt',lane)
    assert.throws(()=>ballot(s.report()))
    for(let pass=0;pass<(lane==='field'?3:1);pass++){
      if(pass)s.next()
      for(let i=0;i<8;i++){
        const t=s.trial()
        s.vote(t.c.id,pass,i===0?'skip':i===1?'tie':i===2?'neither':t.left?'A':'B')
      }
      const stats=ballot(s.report())
      assert.equal(stats.all.resident,5*(pass+1))
      assert.equal(stats.all.events,new Set(s.report().rows.filter(r=>r.pick!=='skip').map(r=>r.id)).size)
      assert.equal(stats.firstViews.resident,lane==='field'?5:0)
      const bad=s.report();bad.rows[0].winner='resident'
      assert.throws(()=>ballot(bad))
    }
  }
})

