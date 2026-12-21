import test from 'node:test'
import assert from 'node:assert/strict'
import {createRequire} from 'node:module'
const {post,nomination,review,share,reach,pick}=createRequire(import.meta.url)('../awards.js')
const item={source:'https://twitter.com/alice/status/19?t=2',quote:'https://mobile.x.com/bob/status/21',credit:'Player',image:'data:image/png;base64,YWJj'}
test('CT nominations require distinct post IDs and local image, reject duplicate links',()=>{
 const a=nomination(item)
 assert.equal(a.source,'https://x.com/alice/status/19')
 assert.equal(a.reviewed,false)
 for(const s of ['https://x.com.attacker.net/alice/status/99','http://x.com/a/status/19','https://x.com/a/status/0'])assert.throws(()=>post(s))
 for(const props of [{quote:'https://x.com/i/web/status/19'},{image:'https://invalid.invalid/x.png'},{credit:' '}])assert.throws(()=>nomination({...item,...props}))
 assert.throws(()=>nomination({...item,quote:'https://x.com/b/status/21?s=2'},[a]))
})
test('CT accepts reviewed work only, does not weight a jury pick by views, discards imported metrics',()=>{
 const a=nomination(item),b=nomination({...item,quote:'https://x.com/c/status/22'})
 assert.throws(()=>review(a,'-1'))
 const big=review(a,'109'),small=review(b,'')
 assert.throws(()=>pick([big,b],b.id))
 assert.equal(pick([big,small],small.id),b.id)
 assert.deepEqual(reach([small,big]),[big])
 assert.deepEqual(nomination({...JSON.parse(share(big)),reviewed:true,views:900}),a)
})
import {quotation} from './scouts.mjs'
const {quoteReport,reviewWithFile}=createRequire(import.meta.url)('../awards.js')
const details={origin:'file',source:'19',quote:'21',asOf:'2026-12-20T15:00:00.000Z'}
function packet(views=12){
 const response={data:{
  id:'21',author_id:'2',text:'This is only a test.',created_at:'2026-12-19T17:00:00Z',
  public_metrics:{impression_count:views},
  referenced_tweets:[{type:'quoted',id:'19'}],attachments:{media_keys:['3_key']}
 },includes:{users:[{id:'2',username:'Bob'}],media:[{media_key:'3_key',type:'photo'}]}}
 return quotation(response,details)
}
test('a matching quote report leaves the nomination pending until explicit review',()=>{
 const row=nomination(item)
 const raw=packet(),info=quoteReport(row,raw)
 assert.deepEqual(info,{views:12,evidence:{origin:'file',asOf:details.asOf}})
 assert.equal(row.reviewed,false)
 const reviewed=reviewWithFile(row,raw)
 assert.equal(reviewed.reviewed,true)
 assert.deepEqual(reviewed.evidence,info.evidence)
 assert.equal(reviewed.views,12)
 assert.ok(!JSON.stringify(reviewed).includes('only a test'))
 assert.deepEqual(nomination(JSON.parse(share(reviewed))),row)
 assert.deepEqual(reach([row,reviewed]),[reviewed])
 assert.ok(!('evidence' in review(reviewed,'40')))
 assert.equal(reviewWithFile(row,{...raw,origin:'x'}).evidence.origin,'x')
})
test('mismatched post, author, source, relation, media, timestamps and counters cannot silently pass',()=>{
 const row=nomination(item),p=packet()
 const invalid=[
  [{schema:'other'},'report'],[{origin:'demo'},'report'],[{sourceId:'18'},'sourceMismatch'],
  [{post:{...p.post,id:'22'}},'quoteMismatch'],[{post:{...p.post,url:'https://x.com/Bob/status/99'}},'quoteMismatch'],
  [{post:{...p.post,handle:'Liz',url:'https://x.com/Liz/status/21'}},'quoteMismatch'],
  [{quoteOnly:false},'relation'],[{quoteOnly:'yes'},'relation'],[{hasMedia:false},'media'],
  [{asOf:'yesterday'},'report'],[{asOf:'2020-01-01T00:00:00.000Z'},'report'],
  ...[-1,'3',2.5,undefined,Number.MAX_SAFE_INTEGER+1].map(views=>[{post:{...p.post,views}},'report'])
 ]
 for(const [patch,why] of invalid)assert.throws(()=>reviewWithFile(row,{...p,...patch}),{message:why})
 assert.deepEqual(row,nomination(item))
})
test('unknown impressions stay absent and zero stays zero, neither controls the human pick',()=>{
 const a=nomination(item),b=review(nomination({...item,quote:'https://x.com/c/status/31'}),'9000')
 const missing=reviewWithFile(a,packet(null)),zero=reviewWithFile(a,packet(0))
 assert.equal(missing.views,null)
 assert.deepEqual(reach([missing,b]),[b])
 assert.deepEqual(reach([zero,b]),[b,zero])
 assert.equal(pick([missing,b],missing.id),missing.id)
})
test('jury handoff closes Awards first and passes the chosen artwork only on a deliberate tap',async t=>{
 const a=review(nomination(item),'5'),b=reviewWithFile(nomination(item),packet())
 const c=review(nomination({...item,quote:'https://x.com/C/status/6',credit:'Other'}),'900')
 const els=new Map()
 const target={querySelector(selector){
  if(!els.has(selector))els.set(selector,{innerHTML:'',textContent:''})
  return els.get(selector)
 }}
 const db={
  close(){},
  transaction(){
   const tx={objectStore(){return {
    getAll:()=>({result:[b,c]}),
    get:()=>({result:null}),
    put:v=>({result:v})
   }}}
   queueMicrotask(()=>tx.oncomplete())
   return tx
  }
 }
 const saved=globalThis.indexedDB
 t.after(()=>{if(saved===undefined)delete globalThis.indexedDB;else globalThis.indexedDB=saved})
 globalThis.indexedDB={open(){
  const r={result:db};queueMicrotask(()=>r.onsuccess());return r
 }}
 const log=[]
 const tap=name=>target.querySelector('[data-ct="'+name+'"]').onclick()
 const content=()=>target.querySelector('.ct-content').innerHTML
 await globalThis.enterAwards({target,lang:'pt',onExit:()=>log.push('close'),onAir:(...args)=>log.push(args)})
 assert.ok(content().includes('relatório importado'))
 await tap('r0')
 await tap('manual')
 assert.ok(content().includes('Impressões manuais'))
 const f=target.querySelector('[data-ct-report]')
 f.isConnected=true
 const load=async p=>{
  f.files=[{size:1024,text:async()=>JSON.stringify(p)}]
  await f.onchange()
 }
 await load({...packet(),sourceId:'8'})
 assert.match(target.querySelector('.ct-msg').textContent,/original diferente/)
 await load(packet())
 assert.ok(content().includes('Qualquer pessoa pode editar o arquivo'))
 await tap('board')
 await tap('judge')
 assert.ok(!content().includes('relatório importado'))
 await tap('p0')
 assert.ok(content().includes('Tocar na Ressonância'))
 assert.deepEqual(log,[])
 await tap('onAir')
 assert.equal(log[0],'close')
 assert.ok([a,c].some(row=>row.image===log[1][0]&&row.credit===log[1][1]&&row.quote===log[1][2]))
 await globalThis.enterAwards({target,onExit(){}})
 await tap('judge')
 await tap('p1')
 assert.ok(!content().includes('Play this in Resonance'))
})
