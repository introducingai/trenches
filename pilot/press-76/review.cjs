'use strict'
// Verify the saved blind judgments or inspect ONE locally exported ballot.
// Aggregate by story, excluding skips and retaining ties and neither.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const events=require('./events.json')
const draw=require('./draw.json')
const roles=['Trickster','Archivist','Fryer']
const reasons=['picture','line','read','detail','seen','none']
const resolve=(a,other,pick)=>{
  assert(['resident',other].includes(a))
  assert(['A','B','tie','neither','skip'].includes(pick))
  return pick==='A'?a:pick==='B'?(a==='resident'?other:'resident'):pick
}
function summary(rows,other){
  const count=k=>rows.filter(r=>r.outcome===k).length
  const scores=new Map()
  for(const {id,outcome} of rows){
    if(outcome==='skip')continue
    if(!scores.has(id))scores.set(id,[])
    scores.get(id).push(outcome==='resident'?1:outcome===other?-1:0)
  }
  const mean=a=>a.reduce((s,x)=>s+x,0)/a.length
  return {events:scores.size,resident:count('resident'),[other]:count(other),tie:count('tie'),
    neither:count('neither'),skip:count('skip'),
    eventMarginPP:scores.size?+((100*mean([...scores.values()].map(mean))).toFixed(2)):null}
}
function grades(rows,other){
  const size=other==='quick'?24:8
  assert.equal(rows.length,2*size)
  for(const lang of ['en','pt']){
    const batch=rows.filter(r=>r.lang===lang)
    assert.equal(batch.length,size)
    assert.equal(batch.filter(x=>x.which==='A').length,size/2)
    const used=new Set()
    for(const [i,r] of batch.entries()){
      assert(r.n===i+1&&events.some(c=>c.id===r.id)&&roles.includes(r.role))
      if(other==='general')assert.equal(r.role,draw.find(t=>t.id===r.id).role)
      assert(['A','B'].includes(r.which)&&r.reason.trim()&&r.pick!=='skip')
      assert.equal(r.outcome,resolve(r.which==='A'?'resident':other,other,r.pick))
      used.add(r.id+'/'+r.role)
    }
    assert.equal(used.size,size)
  }
  return ['en','pt','all'].map(lang=>({lang,...summary(rows.filter(r=>lang==='all'||r.lang===lang),other)}))
}
function ballot(b){
  assert.equal(b.schema,'trenches/duel/76.1')
  assert(['en','pt'].includes(b.lang)&&['field','inbox','open'].includes(b.source))
  const open=b.source==='open',other=open?'general':'quick'
  assert.equal(b.base,open?'General':'Wire73.quick')
  assert(Number.isInteger(b.block)&&b.block>=0&&b.block<=(open?0:2))
  assert(Number.isInteger(b.size)&&b.size>=1&&b.size<=20)
  if(b.source!=='inbox')assert.equal(b.size,8)
  assert.equal(b.rows.length,b.size*(b.block+1))
  const unique=new Set(),posts=new Map()
  for(const [i,r] of b.rows.entries()){
    assert(roles.includes(r.role)&&reasons.includes(r.reason)&&typeof r.previewed==='boolean')
    assert.equal(r.pass,Math.floor(i/b.size))
    if(b.source==='inbox'){
      assert(/^[1-9]\d{17,18}$/.test(r.id)&&/^https:\/\/x\.com\/[A-Za-z0-9_]{1,15}\/status\/\d+$/.test(r.url)&&r.url.endsWith('/'+r.id))
    }else assert.equal(r.url,events.find(c=>c.id===r.id).url)
    if(open)assert.equal(r.role,draw.find(t=>t.id===r.id).role)
    if(posts.has(r.id))assert.equal(posts.get(r.id),r.url)
    posts.set(r.id,r.url)
    assert(r.pick!=='skip'||r.reason==='none')
    assert.equal(r.winner,resolve(r.a,other,r.pick))
    unique.add(r.id+'/'+r.role)
  }
  assert.equal(posts.size,b.size)
  assert.equal(unique.size,b.rows.length)
  for(let pass=0;pass<=b.block;pass++){
    const rows=b.rows.filter(r=>r.pass===pass)
    assert.equal(new Set(rows.map(r=>r.id)).size,b.size)
    assert(Math.abs(rows.filter(r=>r.a==='resident').length*2-b.size)<=1)
  }
  const rows=b.rows.map(r=>({...r,outcome:r.winner}))
  return {source:b.source,lang:b.lang,all:summary(rows,other),firstViews:summary(rows.filter(r=>!r.previewed),other)}
}
if(require.main===module){
  if(process.argv[2])console.log(ballot(JSON.parse(fs.readFileSync(process.argv[2],'utf8'))))
  else for(const [file,other] of [['ai','quick'],['challenge','general']]){
    console.log('AI judgments vs',other)
    console.table(grades(require('./'+file+'.json'),other))
  }
}
module.exports={grades,ballot}

