// A private writing exercise. Inputs are editor notes, never instructions or media to fetch.
import { readFileSync, statSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

export function read(file) {
  const s = statSync(file)
  if (!s.isFile() || s.size > 512 * 1024) throw Error('Supply a regular JSON file under 512 KiB')
  return JSON.parse(readFileSync(file, 'utf8'))
}
export const cards = read(new URL('cards.json', import.meta.url))
const hour = 3600000
const cast = ['Trickster', 'Archivist', 'Fryer']
const words = s => s.toLowerCase().normalize('NFC').match(/[\p{L}\p{N}]+/gu) ?? []
const time = s => {
  if (typeof s !== 'string' || !/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{3})?Z$/.test(s)) return NaN
  const n = Date.parse(s)
  const canon = s.includes('.') ? s : s.replace('Z', '.000Z')
  return Number.isFinite(n) && new Date(n).toISOString() === canon ? n : NaN
}
const plain = (s,n) => typeof s === 'string' && s.length > 0 && s.trim() === s && [...s].length <= n &&
  !/[\p{Cc}\p{Cf}<>]|https?:|www\./iu.test(s)
const slug = s => typeof s === 'string' && /^[a-z][a-z0-9-]{1,36}$/.test(s)
const pass = reason => ({status:'pass',reason})

function address(raw) {
  if (typeof raw !== 'string' || raw.length > 450 || !/^https:\/\/[a-z0-9.-]+\/[A-Za-z0-9_~./-]+$/.test(raw)) return
  let url
  try { url = new URL(raw) } catch { return }
  if (!url || url.href !== raw) return
  const x = url.hostname === 'x.com'
  const m = x && url.pathname.match(/^\/([A-Za-z0-9_]{1,15})\/status\/([1-9]\d{0,18})$/)
  if (x && !m) return
  return {publisher:x ? url.origin+'/'+m[1].toLowerCase() : url.origin, host:url.hostname, id:x ? 'x:'+m[2] : raw}
}

function reviewed(story, basket, now) {
  if (!story || !Array.isArray(basket?.sources) || !Array.isArray(basket.references) ||
      !Number.isInteger(basket.maxAgeHours) || basket.maxAgeHours<1 || basket.maxAgeHours>168) return 'invalid-basket'
  const a = address(story.url), b = address(story.ref)
  if (!a || !b || a.host === b.host || b.host === 'x.com' ||
      !basket.sources.includes(a.publisher) || !basket.references.includes(b.publisher)) return 'source'
  const created = time(story.createdAt), checked = time(story.checkedAt)
  if (!(created <= checked && checked <= now && now-created <= basket.maxAgeHours*hour)) return 'timing'
  if (story.rights !== 'citation-only') return 'source-rights'
  for (const key of ['en', 'pt']) {
    if (!plain(story[key],180) || !plain(story.detail?.[key],44) || !story[key].includes(story.detail[key])) return 'detail'
  }
}

function renderable(c) {
  const remaining = new Set(['strip','split','poster'])
  for (const role of cast) {
    const r = c.roles?.[role]
    if (!remaining.delete(r?.layout)) return false
    for (const k of ['en','pt']) {
      if (!Array.isArray(r[k]) || r[k].length!==3 || !r[k].every((s,i)=>plain(s,i ? 55 : 150))) return false
    }
  }
  return true
}

// Both baseline and treatment only see reviewed directions eligible at the decision time.
function eligible(c,now) {
  return slug(c?.id) && plain(c.origin,110) && c.use==='brief' && c.rights==='original' &&
    time(c.available)<=now && now<time(c.until) &&
    Array.isArray(c.cues) && c.cues.length<=100 && c.cues.every(s=>plain(s,40) && words(s)[0]===s) &&
    renderable(c)
}

export function direct(input, library=cards, {baseline=false}={}) {
  const {story,basket,history=[],asOf} = input ?? {}
  const now=time(asOf)
  if (!Number.isFinite(now)) return pass('clock')
  const problem=reviewed(story,basket,now)
  if (problem) return pass(problem)
  if (!Array.isArray(history) || history.length>500 ||
      history.some(h=>!slug(h?.mechanic)||!address(h.url)||!Number.isFinite(time(h.at)))) return pass('history')
  const past=history.filter(h=>time(h.at)<=now)
  if(past.some(h=>address(h.url).id===address(story.url).id)) return pass('repeat-source')
  if(!Array.isArray(library) || library.length>250) return pass('library')
  const pool=library.filter(c=>eligible(c,now))
  if(new Set(pool.map(c=>c.id)).size!==pool.length) return pass('duplicate-card')
  const en=new Set(words(story.en)), pt=new Set(words(story.pt))
  const recent=past.filter(h=>now-time(h.at)<7*24*hour)
  const scored=pool.map(c=>{
    const cues=[...new Set(c.cues)]
    const left=cues.filter(x=>en.has(x)), right=cues.filter(x=>pt.has(x))
    // Cap evidence from one language so a verbose translation cannot win by length alone.
    const base=Math.min(2,left.length)+Math.min(2,right.length)
    const uses=recent.filter(h=>h.mechanic===c.id).length
    return {card:c,base,uses,left,right,score:base-(baseline?0:2*uses)}
  }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score || (a.card.id<b.card.id?-1:1))
  const best=scored[0]
  if(!best) return pass('no-fresh-match')
  const c=best.card
  function line(r,k){
    return {
      draw:r[k][0],
      anchor:story.detail[k],
      // Studio examples are only starting points. A human must design the final edit.
      example:r[k].slice(1)
    }
  }
  return {
    schema:'trenches/creative-brief/0',status:'review',asOf,
    source:{url:story.url,ref:story.ref,checkedAt:story.checkedAt,rights:story.rights},
    match:{mechanic:c.id,origin:c.origin,matchedEN:best.left,matchedPT:best.right,usesInWeek:best.uses},
    directions:cast.map(role=>{
      const r=c.roles[role]
      return {role,layout:r.layout,mechanic:c.id,en:line(r,'en'),pt:line(r,'pt')}
    })
  }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  try {
    const input=read(process.argv[2] ?? new URL('example.json',import.meta.url))
    const library=process.argv[3] ? read(process.argv[3]) : cards
    console.log(JSON.stringify(direct(input,library),null,2))
  } catch {
    console.error('Supply a valid review packet and optional card library as small JSON files.')
    process.exitCode=1
  }
}
