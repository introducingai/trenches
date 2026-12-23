// Catches the same joke told twice. The reader sees three pictures and nothing else: no labels, artists or plan.
import {must, sha} from './memory.mjs'
export const ACTIONS = ['removes', 'sells', 'ignores', 'exposes', 'rewards', 'traps', 'copies', 'mourns', 'overworks', 'contradicts', 'mistakes', 'other']
export const ROLES = ['machine', 'trader', 'speaker', 'platform', 'crowd', 'object', 'us', 'nobody']

export function compare(works, read) {
  must(works.length === 3 && new Set(works.map(w => w.sha256)).size === 3, 'Three different images are required')
  must(read.reader && !works.some(w => [w.artist, w.maker].includes(read.reader)) && read.reader !== read.planner, 'The reader cannot be an artist, a maker or the planner')
  must(read.sawLabels === false, 'A reader who saw labels is not blind')
  must(Array.isArray(read.rows) && read.rows.length === 3 && works.every(w => read.rows.some(r => r.sha256 === w.sha256)), 'Read every picture once')
  for (const r of read.rows) must(ROLES.includes(r.who) && ACTIONS.includes(r.does) && ROLES.includes(r.to) && r.plain?.trim(), 'Say who does what to whom, in plain words')
  const alike = []
  for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) {
    const [a, b] = [read.rows[i], read.rows[j]]
    const sameTurn = a.does !== 'other' && a.does === b.does && a.to === b.to
    const named = (read.alike ?? []).includes(a.sha256) && read.alike.includes(b.sha256)
    if (sameTurn || named) alike.push({pair: [a.sha256, b.sha256], because: sameTurn ? `both: ${a.does} ${a.to}` : 'reader said they feel alike'})
  }
  return {decision: alike.length ? 'redraw' : 'pass', alike, receipt: sha({works: works.map(w => w.sha256), read})}
}
