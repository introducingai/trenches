import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { cases, crafts, digest, kin, pools, select, slots, source } from './pair-lab-01.mjs'

const mass = [60, 30, 9, 1]
const optional = new Set(['headgear', 'overlay', 'markings'])

// Conditional on the slot being equipped, uniform within each tier.
// Compare by integer cross-products. Missing tiers always block the pool.
export function inspect(bins) {
  assert(Array.isArray(bins) && bins.length === 4, 'Expected four bins')
  const seen = new Set()
  for (const items of bins) {
    assert(Array.isArray(items))
    for (const item of items) {
      assert(typeof item === 'string' && item.trim() && item === item.trim() && item !== 'none' && !seen.has(item),
        'Empty, reserved or duplicate item: ' + item)
      seen.add(item)
    }
  }
  const sizes = bins.map(items => items.length)
  const missing = [], inversions = []
  for (let i=0; i<4; i++) {
    if (!sizes[i]) missing.push(mass[i])
    for (let j=i+1; j<4; j++) {
      if (sizes[i] && sizes[j] && mass[i]*sizes[j] < mass[j]*sizes[i]) {
        inversions.push([mass[i], mass[j]])
      }
    }
  }
  // Minimum additions without removing or moving any existing item.
  // No tier can use fewer items than its next more common tier demands.
  const target = []
  for (let i=0; i<4; i++) {
    const lower = i ? Math.ceil(target[i-1]*mass[i]/mass[i-1]) : 1
    target.push(Math.max(sizes[i], lower))
  }
  return { sizes, missing, inversions, minimumAdds:target.map((size,i)=>size-sizes[i]) }
}

// A missing weight is unresolved, never guessed from "none" appearing in a list.
// 10,000 bps applies only to the structural exclusions handled before a draw.
export function audit(kit = pools, noneBps = {}) {
  assert.deepEqual(Object.keys(kit).sort(), Object.keys(pools).sort(), 'Unexpected or missing class')
  const unresolved = [], blocked = [], forced = [], checked = {}
  for (const bins of Object.values(kit)) inspect(bins)
  assert(noneBps && typeof noneBps === 'object' && !Array.isArray(noneBps))
  for (const slot of optional) {
    if (!Object.hasOwn(noneBps, slot)) unresolved.push(slot)
  }
  for (const [slot, weight] of Object.entries(noneBps)) {
    assert(optional.has(slot) && Number.isInteger(weight) && weight >= 0 && weight < 10000,
      'Invalid empty-slot weight for ' + slot)
  }
  for (const { key, bins, forced:off } of cases(kit)) {
    if (off) { forced.push(key); continue }
    const result = inspect(bins)
    if (result.missing.length || result.inversions.length) blocked.push(key)
    checked[key] = result
  }
  return { ok:!unresolved.length && !blocked.length, unresolved, blocked, forced, checked }
}

function increment(table, name) {
  assert(typeof name === 'string' && !Object.hasOwn(Object.prototype, name))
  table[name] = (table[name] ?? 0) + 1
}

// Count the accepted #98 rows only, after all retries. No reliance on tierRequests.
// The locked draw must supply independently decoded rows and its own schema.
export function counts(rows) {
  assert(Array.isArray(rows) && rows.length === 4000, 'Expected 4,000 homes')
  const homes = new Set(), byKin = {}, overall = {}, kinds = {}, quota = {}, byCraft = {}
  for (const row of rows) {
    const {home, kin:name, craft, kind, donor} = row
    assert(Number.isInteger(home) && home>=1 && home<=4000 && !homes.has(home), 'Invalid or repeated home')
    homes.add(home)
    assert(Object.hasOwn(kin,name) && Object.hasOwn(crafts,craft))
    assert(['resident', 'special-placeholder', 'founder'].includes(kind))
    assert(Number.isInteger(donor) && donor >= 0 && donor <= 8 && Object.keys(kin)[donor-1] !== name)
    increment(kinds,kind)
    increment(quota,name)
    increment(byCraft,craft)
    if (kind !== 'resident') continue
    const group = byKin[name] ??= { total:0 }
    group.total++
    for (const slot of slots) {
      const part = row[slot]
      const pool = select(pools, slot, name, craft, row.headgear !== 'none', !!donor)
      assert(pool.forced ? part === 'none' :
        (part === 'none' && optional.has(slot)) || pool.bins.some(items=>items.includes(part)),
        'Illegal ' + slot + ' at home ' + home)
      increment(group[slot] ??= {}, part)
      increment(overall[slot] ??= {}, part)
    }
  }
  assert.equal(kinds.founder,4)
  assert.equal(kinds['special-placeholder'],24)
  for (const [name, [,,total]] of Object.entries(kin)) assert.equal(quota[name],total)
  for (const craft of Object.keys(crafts)) assert.equal(byCraft[craft],1000)
  return {kinds,overall,byKin}
}

export function verifyDraw(rows) {
  const hash = createHash('sha256').update(JSON.stringify(rows)).digest('hex')
  assert.equal(hash,digest,'Input differs from Pair Lab 01 default draw')
  return { source, digest, ...counts(rows) }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [, , mode, path] = process.argv
  const read = () => JSON.parse(readFileSync(path, 'utf8'))
  let report
  if (mode === 'counts' && path) report = verifyDraw(read())
  else if (mode === 'check' && path) {
    const input = read()
    assert(input.pools && input.noneBps, 'Expected pools and noneBps')
    report = audit(input.pools, input.noneBps)
    if (!report.ok) process.exitCode = 1
  } else if (!mode) report = audit()
  else throw new Error('Use audit.mjs [counts rows.json | check candidate.json]')
  console.log(JSON.stringify(report,null,2))
}
