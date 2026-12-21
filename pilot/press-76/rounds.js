// Press 76 • Paired test. Lock source, language and job before laying out A and B.
// No fetches, persistent data, wallet calls or learning in the voting engine.
globalThis.Arena76=(()=>{
  'use strict'
  const roles=['Trickster','Archivist','Fryer']
  const events=globalThis.WireEvents76
  const methods=new WeakMap()
  const illustrated=new WeakMap()
  const experiments=new Map()
  const known=new Set(events.map(s=>s.url.split('/').at(-1)))
  const old=new Set(['2134395345727828329','1829623778726592804','2046976718616023279'])
  const seen=new Set()
  const live=[]
  const opened=new Set()
  function reveal(id){seen.add(id);opened.add(id)}
  const copy=x=>JSON.parse(JSON.stringify(x))
  const ensure=x=>{if(!x)throw Error('Invalid Press 76 input')}
  const stem=x=>x.url.split('/').at(-1)
  const reasonKeys=['picture','line','read','detail','seen','none']
  const choices=['A','B','neither','tie','skip']
  const incoming=new Map()
  const keys=new Set(['poster','strip','split'])
  function accept(list){
    if(!Array.isArray(list))return
    for(const item of list.slice(0,20))try{
      if(!item.url||item.url!==Wire73.source(item.url)||!/^https:\/\/[a-z0-9.-]+(?:\/[A-Za-z0-9._~/-]*)?$/.test(item.ref))continue
      const id=stem(item)
      const host=new URL(item.ref).hostname
      if(!/^([1-9][0-9]{17,18})$/.test(id)||!host.includes('.')||/(^|\.)(example\.(com|org|net)|example|test|local|invalid|internal|x\.com|twitter\.com|t\.co)$/.test(host))continue
      if(/^https:\/\/x\.com\/FictionalDesk\//i.test(item.url)||item.stats?.origin==='demo')continue
      const millis=Number(BigInt(id)>>22n)+1288834974657
      if(millis<Date.parse('2026-12-19T00:00:00Z')||millis>Date.now()+300000)continue
      if(known.has(id)||old.has(id)||incoming.has(id))continue
      if(!roles.every(r=>item.takes.some(t=>t.role===r))||item.takes.length!==3)continue
      for(const l of ['en','pt']){
        if(typeof item[l]!=='string'||!item[l].trim()||item[l].length>260)throw Error()
        for(const t of item.takes){
          ensure(keys.has(t.layout)&&Array.isArray(t[l])&&t[l].length===2&&t[l].every(v=>typeof v==='string'&&v.trim()&&v.length<=110))
          Scene70.check(Wire73.compiled(t,l),new Set(globalThis.Stickers76))
        }
      }
      const date=new Date(millis).toISOString().slice(0,10)
      const c={id,en:item.en,pt:item.pt,url:item.url,ref:item.ref,date,kind:'inbox'}
      incoming.set(id,copy(item));live.push(c)
    }catch{/* An incomplete private dispatch cannot enter the test. */}
  }
  function pitch(c,method='resident'){
    ensure(['resident','quick','general'].includes(method))
    const p={...c,source76:method,local:true,takes:(method==='general'?['General']:roles).map((role,index)=>{
      const find=x=>x.takes.find(t=>t.role===role)
      const a={role}
      const scenes={}
      for(const l of ['en','pt']){
        if(method==='quick'||c.kind==='inbox'){
          const q=method==='quick'?Wire73.quick(c.url,c[l]):incoming.get(c.id)
          const t=find(q)
          a[l]=[t[l][0],t[l][1]]
          scenes[l]=Wire73.compiled(t,l)
        }else{
          const art=method==='general'?globalThis.General76[c.id][l]:globalThis.Studies76[c.id][index][l]
          a[l]=[art.detail,art.angle]
          scenes[l]=art.scene
        }
      }
      illustrated.set(a,scenes)
      return a
    })}
    methods.set(p,{method,c})
    return p
  }
  function session(lang,source='field',rng=Math.random){
    ensure(['en','pt'].includes(lang)&&['field','inbox','open'].includes(source))
    const key=lang+':'+source
    if(experiments.has(key))return experiments.get(key)
    const pool=source==='inbox'?live:events
    const other=source==='open'?'general':'quick'
    ensure(pool.length>0)
    function shuffle(a){
      const b=a.slice()
      for(let i=a.length-1;i>=1;i--){const j=Math.floor(rng()*(i+1));[b[j],b[i]]=[b[i],b[j]]}
      return b
    }
    const roleOrder=shuffle([0,1,2])
    const base=shuffle(pool).map((c,i)=>({c,start:i%3}))
    const blocks=(source==='open'?[0]:[0,1,2]).map(k=>{
      const sides=shuffle(Array.from({length:base.length},(_,i)=>i%2===0))
      if(base.length%2&&rng()<.5)sides.forEach((x,i)=>{sides[i]=!x})
      return shuffle(base).map(({c,start},i)=>({c,slot:source==='open'?roles.indexOf(globalThis.Draw76.find(row=>row.id===c.id).role):roleOrder[(start+k)%3],left:sides[i]}))
    })
    const rows=[]
    let block=0
    function trial(){
      const item=blocks[block][rows.length-block*base.length]
      if(!item)return null
      const {c,slot,left}=item
      if(!Object.hasOwn(item,'previewed')){
        item.previewed=seen.has(c.id)
        seen.add(c.id)
      }
      const sides=(left?['resident',other]:[other,'resident']).map(method=>pitch(c,method).takes[method==='general'?0:slot])
      return {c,sides,index:rows.length%base.length,block,slot,left,previewed:item.previewed||opened.has(c.id)}
    }
    function vote(id,pass,pick,reason='none'){
      const item=blocks[block][rows.length-block*base.length]
      ensure(item&&Object.hasOwn(item,'previewed')&&experiments.get(key)===api)
      const t=trial()
      ensure(t&&t.c.id===id&&t.block===pass&&choices.includes(pick)&&reasonKeys.includes(reason))
      ensure(pick!=='skip'||reason==='none')
      const winner=pick==='A'||pick==='B'?((pick==='A')===t.left?'resident':other):pick
      rows.push({id,url:t.c.url,pass,role:roles[t.slot],a:t.left?'resident':other,pick,reason,winner,previewed:t.previewed})
      seen.add(id)
    }
    function report(){
      return {schema:'trenches/duel/76.1',lang,source,base:other==='quick'?'Wire73.quick':'General',size:base.length,
        block,rows:copy(rows)}
    }
    const api={trial,vote,report,total:base.length,events:base.map(x=>x.c),
      next(){ensure(rows.length===(block+1)*base.length&&block+1<blocks.length);block++},
      reset(){rows.length=0;experiments.delete(key)}}
    experiments.set(key,api)
    return api
  }
  return {roles,events,accept,live,pitch,info:p=>methods.get(p),
    owns:t=>illustrated.has(t),scene:(t,l)=>copy(illustrated.get(t)[l]),session,reasonKeys,choices,seen,reveal}
})()

