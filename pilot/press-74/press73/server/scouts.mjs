#!/usr/bin/env node
// The Trenches • read-only, operator-triggered X desk. No access from the site.
import { readFileSync, statSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { pathToFileURL } from 'node:url'

const schema = 'trenches/scouts/1'
const hour = 3_600_000
const numeric = s => typeof s === 'string' && /^[1-9]\d{0,18}$/.test(s)
const count = x => Number.isSafeInteger(x) && x >= 0 ? x : null
const iso = ms => new Date(ms).toISOString()
export const lanes = {
  ct: '(from:WatcherGuru OR from:CoinDesk OR from:WuBlockchain OR from:DecryptMedia)',
  tech: '(from:OpenAI OR from:AnthropicAI OR from:GoogleDeepMind OR from:TechCrunch) (agents OR AI OR robot OR model)',
  markets: '(from:business OR from:Reuters OR from:KobeissiLetter OR from:BancoCentralBR) (bitcoin OR crypto OR rates OR juros OR ETFs OR dólar OR mercado)'
}

function load(path) {
  const s = statSync(path)
  if (!s.isFile() || s.size > 4_194_304) throw Error('Expected a JSON file up to 4 MiB.')
  try { return JSON.parse(readFileSync(path, 'utf8')) }
  catch { throw Error('Invalid JSON file.') }
}
function editorial(t) {
  const flags = ['review-source']
  if (/(?:^|[^\p{L}])(parody|paródia|parodia|satire|satirical|sátira|joke|meme|ficção|fiction|allegedly|rumou?r|supostamente)(?!\p{L})/iu.test(t))
    flags.push('possible-satire-or-rumour')
  let angle = 'Show the first person who has to explain this at home.'
  if (/wedding|marri|casamento|divórcio|divorce/iu.test(t)) angle = 'Who got the prenup? Draw the one clause nobody read.'
  else if (/\b(agents?|bots?|robot|robô|modelo|models?|IA|AI)\b/iu.test(t)) angle = 'Write the HR complaint from the machine.'
  else if (/\b(outage|down|halt|falha|offline|pane)\b/iu.test(t)) angle = 'Print a parking ticket for the funds still stuck inside.'
  else if (/\b(interest|rates?|taxas?|juros|fees?)\b/iu.test(t)) angle = 'Put the announcement on a receipt for a cup of coffee.'
  else if (/\d/.test(t)) angle = 'Make the number painfully small. Show the same move in a $50 wallet.'
  const concrete = /\d|wedding|casamento|robot|robô|outage|falha|divorce|auction|leilão|ban\b/iu.test(t)
  return { angle, flags, concrete }
}
const promo = /(?:#ad\b|\b(?:airdrop|presale|sponsored|giveaway|patrocinad[oa]|sorteio|pre.sale|buy now|claim now|whitelist|link in bio|compre agora|send (?:btc|eth)|\d{2,}x)\b|\b0x[a-f0-9]{40}\b)/iu
function normalize(row, page, asOf, previous, quote) {
  const user = page.includes?.users?.find(u => u?.id === row?.author_id)
  const time = Date.parse(row?.created_at)
  const age = (Date.parse(asOf) - time)/hour
  const text = row?.note_tweet?.text ?? row?.note_post?.text ?? row?.text
  const refs = row?.referenced_tweets ?? row?.referenced_posts ?? []
  if (!numeric(row?.id) || !numeric(row.author_id) || !user || typeof user.username !== 'string' ||
      !/^[A-Za-z0-9_]{1,15}$/.test(user.username) || user.protected || user.withheld ||
      row.withheld || row.possibly_sensitive || row.paid_partnership ||
      !Number.isFinite(age) || age < 0 || !Array.isArray(refs) ||
      typeof text !== 'string' || text.length > 50000 || /[\p{Bidi_Control}\0]/u.test(text)) return null
  const body = text.replace(/https?:\/\/\S+/gu,'').trim()
  if (!quote && (age > 48 || body.length < 12 || refs.length || row.in_reply_to_user_id || promo.test(body))) return null
  const m = row.public_metrics ?? {}
  const post = {
    id: row.id, url:'https://x.com/'+user.username+'/status/'+row.id, handle:user.username,
    text, createdAt:iso(time), views:count(m.impression_count), likes:count(m.like_count) ?? 0,
    reposts:count(m.retweet_count ?? m.repost_count) ?? 0, replies:count(m.reply_count) ?? 0,
    quotes:count(m.quote_count) ?? 0, followers:count(user.public_metrics?.followers_count)
  }
  const {angle,flags,concrete} = editorial(body)
  if (user.parody === true || user.parody === 'parody') flags.push('parody-account')
  if (post.views == null) flags.push('views-unknown')
  if (post.followers == null) flags.push('audience-unknown')
  if (count(m.like_count) == null || count(m.retweet_count ?? m.repost_count) == null ||
      count(m.reply_count) == null || count(m.quote_count) == null) flags.push('incomplete-metrics')
  const activity = p => p.likes + 2*p.replies + 3*p.reposts + 4*p.quotes
  const old = previous?.posts.find(p => p?.id === post.id && p.handle === post.handle && p.createdAt === post.createdAt)
  const gap = previous && (Date.parse(asOf)-Date.parse(previous.asOf))/hour
  const delta = old && gap >= 1/12 && gap <= age && !flags.includes('incomplete-metrics') &&
    !old.flags?.includes?.('incomplete-metrics') && ['likes','replies','reposts','quotes'].every(k=>count(old[k])!=null)
  const velocity = delta ? Math.max(0,activity(post)-activity(old))/gap : activity(post)/Math.max(.5,age)
  if (delta && activity(old)>activity(post)) flags.push('counter-decrease')
  const audience = (post.followers ?? 100000) / 100000
  const pace = Math.min(60, 15*Math.log10(1 + velocity/Math.sqrt(.25+audience)))
  const score = Math.round(pace + 25*Math.pow(.5,age/12) + (concrete ? 15 : 0))
  return {...post,score,angle,flags,lanes:[],activityPerHour:Math.round(velocity),basis:delta?'interval':'since-publication'}
}

export function rank(pages, {origin,asOf,previous}) {
  if (previous && (previous.schema !== schema || previous.origin !== origin ||
      !Array.isArray(previous.posts) || !(Date.parse(previous.asOf)<Date.parse(asOf))))
    throw Error('Expected an earlier scout pack with the same origin.')
  const pool = new Map()
  let skipped = 0
  for (const [lane,page] of pages) {
    if (!Array.isArray(page?.data) && page?.meta?.result_count !== 0) throw Error('Expected a recent-search response.')
    for (const row of page.data ?? []) {
      const p = normalize(row,page,asOf,previous,false)
      if (!p) { skipped++; continue }
      const saved = pool.get(p.id) ?? p
      if (!saved.lanes.includes(lane)) saved.lanes.push(lane)
      pool.set(p.id,saved)
    }
  }
  const seen = new Set()
  const posts = [...pool.values()].sort((a,b)=>b.score-a.score || b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id))
    .filter(p=>{
      const key = p.text.normalize('NFKC').toLowerCase().replace(/https?:\/\/\S+/gu,'').replace(/[^\p{L}\p{N}]/gu,'')
      if (!key || seen.has(key)) {skipped++;return false}
      seen.add(key);return true
    })
  return {schema,origin,asOf,posts,skipped}
}

export function quotation(page,{origin,asOf,source,quote}) {
  const row = page?.data
  if (!numeric(source) || !numeric(quote) || quote === source || row?.id !== quote)
    throw Error('Expected the requested quote ID and a different source ID.')
  const post = normalize(row,page,asOf,null,true)
  if (!post) throw Error('Quote is unavailable, restricted or incomplete.')
  const refs = row.referenced_tweets ?? row.referenced_posts
  const quoteOnly = !row.in_reply_to_user_id && Array.isArray(refs) && refs.length===1 &&
    refs[0]?.type === 'quoted' && refs[0].id === source
  const keys = row.attachments?.media_keys
  const hasMedia = Array.isArray(keys) && keys.some(k => typeof k === 'string' && k.length>0 &&
    page.includes?.media?.some(m=>m?.media_key===k && ['photo','video','animated_gif'].includes(m.type)))
  return {schema:'trenches/quotation/1',origin,asOf,sourceId:source,post,quoteOnly,hasMedia}
}

async function get(path,query,env,request) {
  if (!env.X_BEARER_TOKEN?.trim() || env.X_SCOUT_PAID !== 'yes') throw Error('Live reads need X_SCOUT_PAID=yes and X_BEARER_TOKEN.')
  const url = new URL('https://api.x.com/2/tweets/'+path)
  url.search = new URLSearchParams({
    'tweet.fields':'author_id,created_at,public_metrics,possibly_sensitive,paid_partnership,withheld,referenced_tweets,note_tweet,in_reply_to_user_id,attachments',
    'user.fields':'username,public_metrics,protected,withheld', expansions:'author_id', ...query
  })
  let response
  try {
    response = await request(url,{method:'GET',headers:{Authorization:'Bearer '+env.X_BEARER_TOKEN.trim()},redirect:'error',signal:AbortSignal.timeout(15000)})
  } catch { throw Error('X connection failed. No retry.') }
  if (!response.ok) throw Error('X HTTP '+response.status+'. No retry. Check access, fields, limits and credits.')
  let page
  try { page = await response.json() } catch { throw Error('Invalid X response.') }
  if (page?.errors?.length) throw Error('X returned incomplete results. No retry.')
  return page
}

function demo(asOf) {
  const users = [], data = []
  for (const [i,[username,text,h,followers,likes]] of [
    ['DemoDesk','A trading bot asked for custody of the hardware wallet in the divorce.',1,9200,380],
    ['DemoWire','The market opened for 9 seconds, then took a mental health day.',2,42000,490],
    ['DemoLab','Satire: AI agents hired a human to click “I am not a robot”.',3,52000,190],
    ['DemoAd','Claim now for a 100x giveaway.',1,930,720]
  ].entries()) {
    users.push({id:String(i+1),username,public_metrics:{followers_count:followers}})
    data.push({id:String(901+i),author_id:String(i+1),created_at:iso(Date.parse(asOf)-hour*h),text,
      public_metrics:{like_count:likes,quote_count:5+i,retweet_count:20,reply_count:18,impression_count:likes*25}})
  }
  return [['ct',[0,3]],['markets',[0,1]],['tech',[2]]].map(([lane,ix])=>[lane,{data:ix.map(i=>data[i]),includes:{users}}])
}

export async function main(args, env=process.env, request=fetch, now=Date.now()) {
  const flag={type:'boolean'}, string={type:'string'}
  const {values:o}=parseArgs({args,options:{demo:flag,live:flag,file:string,at:string,previous:string,source:string,quote:string,lane:string}})
  if ([o.demo,o.live,!!o.file].filter(Boolean).length!==1 || Object.values(o).includes('') ||
     (o.live && o.at) || (o.lane && (!o.live || !Object.hasOwn(lanes,o.lane))) ||
     ((o.source!==undefined || o.quote!==undefined) && (o.demo || !numeric(o.source) || !numeric(o.quote) || o.quote===o.source || o.previous || o.lane)))
    throw Error('Select --demo | --file PATH | --live. See Scouts.md for options.')
  const asOf = iso(o.at ? Date.parse(o.at) : o.demo ? Date.parse('2026-12-21T15:00:00Z') : now)
  const origin = o.demo?'demo':o.file?'file':'x'
  if (o.quote) {
    const page = o.file ? load(o.file) : await get(o.quote,{expansions:'author_id,attachments.media_keys','media.fields':'media_key,type'},env,request)
    return quotation(page,{origin,asOf,source:o.source,quote:o.quote})
  }
  const previous = o.previous ? load(o.previous) : null
  if (previous) rank([],{origin,asOf,previous}) // fail before paid reads
  const pages = []
  if (o.demo) pages.push(...demo(asOf))
  else if (o.file) pages.push(['file',load(o.file)])
  else for (const [lane,q] of Object.entries(lanes)) {
    if (o.lane && o.lane !== lane) continue
    const query = q+' -is:reply -is:retweet'
    const page = await get('search/recent',{query,max_results:'10',sort_order:'relevancy',
      start_time:iso(now-48*hour).slice(0,19)+'Z',end_time:iso(now-30000).slice(0,19)+'Z'},env,request)
    pages.push([lane,page])
  }
  return rank(pages,{origin,asOf,previous})
}
if (process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  try { console.log(JSON.stringify(await main(process.argv.slice(2)),null,2)) }
  catch (err) { console.error(err.message); process.exitCode=1 }
}
