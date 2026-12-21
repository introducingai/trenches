import { main, rank, quotation, lanes } from './scouts.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const cfg={origin:'file',asOf:'2026-12-21T15:00:00.000Z'}
const auth={X_BEARER_TOKEN:'fake-local-credential',X_SCOUT_PAID:'yes'}
const seed={
  id:'2000000000000000001', text:'AI agents held a wedding.', author_id:'53',
  created_at:'2026-12-21T13:00:00Z',
  public_metrics:{reply_count:4,quote_count:3,like_count:16,retweet_count:2}
}
const page=(rows=[seed],followers_count=200)=>({data:rows,includes:{users:[{id:'53',username:'DemoLab',public_metrics:{followers_count}}]}})
const run=(p,params={})=>rank([['ct',p]],{...cfg,...params}).posts
const source='2000000000000000002'
const quote=seed.id
const photo=()=>({...page(),data:{...seed,referenced_tweets:[{type:'quoted',id:source}],attachments:{media_keys:['3_key']}},
  includes:{...page().includes,media:[{media_key:'3_key',type:'photo'}]}})
const inspect=p=>quotation(p,{...cfg,source,quote})

test('offline rehearsal stays reproducible and synthetic, even with credentials',async()=>{
  const pack=await main(['--demo'],auth,()=>assert.fail('Unexpected request'))
  assert.deepEqual(pack,JSON.parse(readFileSync(new URL('../Examples/Scouts-demo.json',import.meta.url))))
  assert.equal(pack.origin,'demo')
  assert.equal(pack.posts.length,3)
  assert.deepEqual(pack.posts[0].lanes,['ct','markets'])
  assert.ok(pack.posts[2].flags.includes('possible-satire-or-rumour'))
})
test('eligibility, deduplication and long posts',()=>{
  const variants=[{paid_partnership:true},{withheld:{}},{possibly_sensitive:true},{text:'GIVEAWAY watch now'},
    {created_at:'2026-12-21T17:00:00Z'},{created_at:'2026-12-19T12:00:00Z'},{id:12345},
    {text:'\u202euntrusted content'},{referenced_tweets:[{type:'quoted',id:source}]},{in_reply_to_user_id:'4'}]
  for(const patch of variants) assert.equal(run(page([{...seed,...patch}])).length,0)
  const long='real contents '.repeat(250)
  const p=run(page([seed,{...seed,id:'3',text:seed.text.toUpperCase()+' https://t.co/fake'},
    {...seed,id:'5',note_tweet:{text:long}}]))
  assert.equal(p.length,2)
  assert.ok(p.some(row=>row.text===long))
  assert.deepEqual(run({meta:{result_count:0}}),[])
  assert.deepEqual(run({data:[seed]}),[])
})
test('unknown views stay unknown; audience damping, public metrics aliases',()=>{
  const [low]=run(page())
  const [high]=run(page([seed],8_000_000))
  assert.ok(low.score>high.score)
  assert.equal(low.views,null)
  assert.equal(low.activityPerHour,21)
  assert.equal(low.basis,'since-publication')
  assert.equal(low.id,seed.id)
  assert.equal(run(page([{...seed,public_metrics:{repost_count:2,impression_count:0}}]))[0].reposts,2)
})
test('previous observations use actual change and reject invalid windows',()=>{
  const previous=rank([['ct',page()]],cfg)
  const results=run(page([{...seed,public_metrics:{...seed.public_metrics,like_count:25}}]),{previous,asOf:'2026-12-21T15:30:00Z'})
  assert.equal(results[0].activityPerHour,18)
  assert.equal(results[0].basis,'interval')
  assert.throws(()=>run(page(),{previous}),/earlier/)
})
test('exact direct quote and media are distinct checks',()=>{
  assert.equal(inspect(photo()).quoteOnly,true)
  assert.equal(inspect(photo()).hasMedia,true)
  for (const refs of [
    [{type:'quoted',id:'555'}],[{type:'retweeted',id:source}],[{type:'replied_to',id:source}],
    [{type:'quoted',id:source},{type:'replied_to',id:'3'}],[]]){
    const p=photo();p.data.referenced_tweets=refs
    assert.equal(inspect(p).quoteOnly,false)
  }
  const p=photo()
  p.includes.media[0].media_key='other'
  assert.equal(inspect(p).hasMedia,false)
  p.data.id='4'
  assert.throws(()=>inspect(p),/requested/)
})
test('live mode is gated and invalid arguments never trigger a request',async()=>{
  let n=0
  for(const a of [[],['--live'],['--live','--demo'],['--live','--source','45'],['--live','--lane','constructor'],
      ['--live','--quote','20','--source','20'],['--live','--quote','//elsewhere','--source','1']]){
    await assert.rejects(main(a,{X_BEARER_TOKEN:'x'},()=>n++))
  }
  await assert.rejects(main(['--live'],{X_SCOUT_PAID:'yes'},()=>n++))
  assert.equal(n,0)
})
test('fixed HTTPS read endpoints, small pages, unique scopes and local aggregation',async()=>{
  const calls=[]
  const pack=await main(['--live'],auth,async(url,init)=>{
    calls.push(url.searchParams.get('query'))
    assert.equal(url.origin,'https://api.x.com')
    assert.equal(url.pathname,'/2/tweets/search/recent')
    assert.equal(url.searchParams.get('max_results'),'10')
    assert.match(url.searchParams.get('tweet.fields'),/referenced_tweets/)
    assert.equal(init.method,'GET')
    assert.equal(init.redirect,'error')
    return {ok:true,json:async()=>page()}
  },Date.parse(cfg.asOf))
  assert.equal(new Set(calls).size,Object.keys(lanes).length)
  assert.equal(pack.posts.length,1)
  assert.equal(pack.posts[0].lanes.length,3)
  assert.ok(!JSON.stringify(pack).includes(auth.X_BEARER_TOKEN))
})
test('single quote lookup, never follows links in user text',async()=>{
  let n=0
  const r=await main(['--live','--source',source,'--quote',quote],auth,async url=>{
    n++
    assert.equal(url.pathname,'/2/tweets/'+quote)
    assert.match(url.searchParams.get('expansions'),/attachments.media_keys/)
    return {ok:true,json:async()=>photo()}
  },Date.parse(cfg.asOf))
  assert.equal(n,1)
  assert.ok(r.quoteOnly&&r.hasMedia)
  assert.equal(r.sourceId,source)
})
test('stop at first error without retrying or including credentials',async()=>{
  let n=0
  await assert.rejects(main(['--live'],auth,async()=>{n++;return {ok:false,status:429}}),/HTTP 429/)
  assert.equal(n,1)
  await assert.rejects(main(['--live'],auth,async()=>{throw Error(auth.X_BEARER_TOKEN)}),/^Error: X connection failed\./)
  await assert.rejects(main(['--live'],auth,async()=>({ok:true,json:async()=>({errors:[{}]})})),/incomplete/)
})
test('one-lane request is honored, even when several collector definitions exist',async()=>{
  let calls=0
  const pack=await main(['--live','--lane','tech'],auth,async url=>{
    calls++
    assert.match(url.searchParams.get('query'),/from:TechCrunch/)
    return {ok:true,json:async()=>page()}
  },Date.parse(cfg.asOf))
  assert.equal(calls,1)
  assert.deepEqual(pack.posts[0].lanes,['tech'])
  await assert.rejects(main(['--live','--lane',''],auth,async()=>{calls++}))
  assert.equal(calls,1)
})
test('alternative X spellings and explicit satire flags remain visible',()=>{
  const p=photo()
  p.data.referenced_posts=p.data.referenced_tweets
  delete p.data.referenced_tweets
  p.data.note_post={text:'Paródia de um pagamento eletrônico.'}
  p.includes.users[0].parody=true
  const q=inspect(p)
  assert.equal(q.quoteOnly,true)
  assert.ok(q.post.flags.includes('possible-satire-or-rumour'))
  assert.ok(q.post.flags.includes('parody-account'))
})
