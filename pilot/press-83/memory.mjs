// What a Resident has learned, kept across editions. Offline. Append-only, hash-chained.
import {createHash} from 'node:crypto'

// Shared words, so a win on one story can inform another. Coined names go in `twist`.
export const STANCES = ['exaggerate', 'literal', 'turn-back', 'self-own', 'mock-crowd', 'wrong-scale', 'absurd', 'wordplay']
export const TARGETS = ['speaker', 'platform', 'crowd', 'promise', 'us', 'machine', 'industry', 'object']
export const ARTISTS = ['Trickster', 'Fryer', 'Archivist']
export const STAGES = ['fresh', 'rising', 'saturated', 'ironic', 'dead', 'revival', 'unknown']
export const REASONS = ['art', 'line', 'idea', 'timing', 'pass']
const KINDS = ['human', 'ai', 'synthetic']
const GENESIS = '0'.repeat(64)
const slug = v => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,60}$/.test(v)

export function must(ok, message) { if (!ok) throw new Error(message) }
// Full-width letters become plain, invisible characters go. Used wherever a name or prompt is checked.
export const clean = s => typeof s === 'string' ? s.normalize('NFKC').replace(/\p{Cf}/gu, '').trim().replace(/\s+/g, ' ') : ''
// Returns the cleaned name, or null for a Resident or a bot. It reads the name only; it cannot tell who typed it.
export function person(name) {
  const by = clean(name), blocked = [...ARTISTS.map(a => a.toLowerCase()), 'agent', 'bot', 'resident']
  return by && !by.toLowerCase().split(/[^\p{L}]+/u).some(w => blocked.includes(w)) ? by : null
}
export const canonical = v => Array.isArray(v) ? `[${v.map(canonical).join(',')}]`
  : v && typeof v === 'object' ? `{${Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canonical(v[k])).join(',')}}`
  : JSON.stringify(v)
export const sha = v => createHash('sha256').update(typeof v === 'string' || Buffer.isBuffer(v) ? v : canonical(v)).digest('hex')

function checkVote(v) {
  must(slug(v.story) && slug(v.judge), 'Vote needs a story and a judge pseudonym')
  must(['en', 'pt'].includes(v.locale), 'Vote locale is en or pt')
  must(STAGES.includes(v.stage) && KINDS.includes(v.kind) && REASONS.includes(v.why), 'Unknown stage, kind or reason')
  must(Array.isArray(v.shown) && v.shown.length >= 2, 'A vote needs at least two works on show')
  must(new Set(v.shown.map(w => w.artist)).size === v.shown.length, 'One work per artist')
  for (const w of v.shown) {
    must(ARTISTS.includes(w.artist) && STANCES.includes(w.stance) && TARGETS.includes(w.target), 'Work is outside the shared vocabulary')
    must(slug(w.family) && slug(w.work), 'Work needs a joke family and an id')
  }
  must(v.pick === null || v.shown.some(w => w.artist === v.pick), 'Pick was not on show')
  must(v.pick !== null || v.why === 'pass', '"None of these" cannot have a winning reason')
}

const FIELDS = ['story', 'locale', 'stage', 'kind', 'judge', 'shown', 'pick', 'why']
// Returns a new log. One judge votes once per story and language.
export function append(log, vote) {
  verify(log)
  const v = Object.fromEntries(FIELDS.map(k => [k, structuredClone(vote[k])]))
  checkVote(v)
  must(!log.some(r => r.vote.judge === v.judge && r.vote.story === v.story && r.vote.locale === v.locale), 'This judge already voted on this story in this language')
  const prev = log.at(-1)?.hash ?? GENESIS
  return [...log, {prev, vote: v, hash: sha({prev, vote: v})}]
}

// Detects an edited, dropped or reordered row. It cannot prove who voted, and a full rewrite needs an outside copy of the head to catch.
export function verify(log, head = null) {
  must(Array.isArray(log), 'Log is not a list')
  let prev = GENESIS
  const seen = new Set()
  for (const r of log) {
    checkVote(r.vote)
    must(r.prev === prev && r.hash === sha({prev, vote: r.vote}), 'Memory was altered')
    const k = [r.vote.judge, r.vote.story, r.vote.locale].join('/')
    must(!seen.has(k), 'Duplicate vote'); seen.add(k)
    prev = r.hash
  }
  must(head === null || head === prev, 'Memory does not match the recorded head')
  return prev
}

// Broad to narrow. New cells borrow from the same artist and stance; languages never borrow from each other.
const levels = (artist, locale, stage, stance, target) => [
  [artist, locale, stance],
  [artist, locale, stance, target],
  ...(stage === 'unknown' ? [] : [[artist, locale, stance, target, stage]])
].map(x => x.join('/'))

const CHANCE = 1 / 3, PULL = 2
export function learn(log, {kinds = ['human']} = {}) {
  verify(log)
  const rows = log.map(r => r.vote).filter(v => kinds.includes(v.kind))
  const count = new Map(), families = new Map(), wins = []
  for (const {vote} of log) if (kinds.includes(vote.kind) || vote.kind === 'ai') for (const w of vote.shown) families.set(w.family, (families.get(w.family) ?? new Set()).add(vote.story)) // drawn and shown is used, even if an AI judged it; test rows are not
  for (const v of rows) for (const w of v.shown) {
    // "None of these" still counts as three works that did not land.
    for (const k of levels(w.artist, v.locale, v.stage, w.stance, w.target)) {
      const c = count.get(k) ?? {shown: 0, won: 0}
      c.shown++; if (v.pick === w.artist) c.won++
      count.set(k, c)
    }
    if (v.pick === w.artist) wins.push({...w, story: v.story, locale: v.locale, why: v.why})
  }
  return {
    votes: rows.length, stories: new Set(rows.map(v => v.story)).size, families, wins,
    estimate(artist, locale, stage, stance, target) {
      let mean = CHANCE, shown = 0
      for (const k of levels(artist, locale, stage, stance, target)) {
        const c = count.get(k)
        if (c) { mean = (c.won + PULL * mean) / (c.shown + PULL); shown = c.shown } else shown = 0
      }
      return {mean, shown}
    }
  }
}
