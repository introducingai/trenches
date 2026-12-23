// Chooses three different angles BEFORE anyone draws, using what earlier rounds taught.
import {ARTISTS, STANCES, TARGETS, STAGES, learn, must} from './memory.mjs'

const hold = reason => ({decision: 'hold', reason})
const norm = s => s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, ' ')

function checkBrief(b) {
  if (!b?.id || !b.quote?.trim()) return 'Brief needs an id and an exact quote'
  if (!STAGES.includes(b.stage?.en) || !STAGES.includes(b.stage?.pt)) return 'Brief needs a stage per language, or unknown'
  const src = b.sources ?? []
  if (new Set(src.map(s => new URL(s.url).hostname)).size < 2) return 'Two independent sources are required'
  if (!src.every(s => norm(s.excerpt).includes(norm(b.quote)))) return 'The quote does not match every source excerpt'
  return null
}

export function plan(brief, candidates, locale, log, {kinds = ['human'], exploreEvery = 5} = {}) {
  must(['en', 'pt'].includes(locale), 'Locale is en or pt')
  const problem = checkBrief(brief)
  if (problem) return hold(problem)
  const known = learn(log, {kinds}), stage = brief.stage[locale]
  if (log.some(r => r.vote.story === brief.id)) return hold('This story was already judged. Bring a new one')

  const pool = {}
  for (const artist of ARTISTS) {
    pool[artist] = candidates.filter(c => c.artist === artist).map(c => {
      must(STANCES.includes(c.stance) && TARGETS.includes(c.target), `${c.id}: use a shared stance and target; put the new name in twist`)
      must(['claim', 'reaction', 'subtext'].includes(c.reads) && c.family && c.turn && c[locale], `${c.id}: incomplete proposal`)
      return {...c, ...known.estimate(artist, locale, stage, c.stance, c.target)}
    }).filter(c => !known.families.has(c.family) || c.callback)
    if (!pool[artist].length) return hold(`${artist} has only repeated jokes. Ask for a new one`)
  }

  // One take in five goes to the least tried angle. Counted across rounds, so it is predictable and auditable.
  const first = known.stories * ARTISTS.length
  const explorer = ARTISTS.find((_, i) => (first + i + 1) % exploreEvery === 0) ?? null

  let best = null
  for (const a of pool.Trickster) for (const b of pool.Fryer) for (const c of pool.Archivist) {
    const set = [a, b, c]
    if (['stance', 'target', 'family'].some(k => new Set(set.map(x => x[k])).size < 3)) continue
    if (!set.some(x => x.reads !== 'claim')) continue
    const score = set.reduce((n, x) => n + (x.artist === explorer ? 1 / (1 + x.shown) : x.mean), 0)
    if (!best || score > best.score + 1e-12) best = {score, set}
  }
  if (!best) return hold('No three proposals differ in stance, target and joke while one answers the reaction')

  return {
    decision: 'draw', story: brief.id, locale, stage, learnedFrom: {votes: known.votes, stories: known.stories},
    assignments: best.set.map(x => ({
      artist: x.artist, id: x.id, stance: x.stance, target: x.target, twist: x.twist ?? null, family: x.family,
      turn: x.turn, line: x[locale], estimate: Number(x.mean.toFixed(3)), exploring: x.artist === explorer,
      buildsOn: known.wins.filter(w => w.artist === x.artist && w.locale === locale && w.stance === x.stance)
        .map(w => ({story: w.story, work: w.work, why: w.why}))
    }))
  }
}
