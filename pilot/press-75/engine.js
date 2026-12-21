// Press 75. Cards are authored instructions + compositions. No model calls.
globalThis.Culture75 = (() => {
  'use strict'
  const cards = globalThis.Cards75
  const artists = [CutsA75, CutsB75, CutsC75]
  const byID = new Map(cards.map((card,i)=>[card.id,artists[Math.floor(i/4)]]))
  const takes = new WeakMap()
  const normalize = s => ' '+s.toLowerCase().normalize('NFD').replace(/\p{M}/gu,'')
    .replace(/[^\p{Letter}\p{Number}]+/gu,' ').trim()+' '
  function matches(text) {
    const story = normalize(text)
    return cards.map(card=>{
      const keys=new Set(card.cue.map(normalize))
      const hits = [...keys].filter(key=>story.includes(key)).map(key=>{
        const choices=card.cue.filter(c=>normalize(c)===key)
        return choices.find(c=>text.toLowerCase().includes(c))||choices[0]
      })
      return {card,hits}
    }).filter(r=>r.hits.length).sort((a,b)=>b.hits.length-a.hits.length)
  }
  function pitch(card,source=null,fragment='',foil='') {
    if(foil&&(card.id!=='gas-headliner'||!source||foil.length>12||!foil.trim()||(!source.en.includes(foil)&&!source.pt.includes(foil))))throw Error('Invalid opening act')
    if(!cards.includes(card)) throw Error('Unknown card')
    if(source && (typeof source.en!=='string'||typeof source.pt!=='string'||
       !fragment.trim() || fragment.length>24 || /[\u0000-\u001F]/.test(fragment) ||
       !(source.en.includes(fragment)||source.pt.includes(fragment)))) throw Error('Use an exact fragment')
    const p={url:source?.url||'',local:true,cardId:card.id,fragment:source?fragment:'',
      en:source?.en||card.en.story,pt:source?.pt||card.pt.story,
      takes:card.roles.map((role,i)=>({role,en:[fragment||card.en.anchor,card.en.angles[i]],pt:[fragment||card.pt.anchor,card.pt.angles[i]]}))}
    p.takes.forEach((t,i)=>takes.set(t,{card,i,source,fragment:p.fragment,foil}))
    return p
  }
  function scene(take,lang){
    const {card,i,source,fragment,foil}=takes.get(take)
    const detail=fragment||card[lang].anchor
    const result=byID.get(card.id)(card.id,i,lang,detail)
    return source?Remix75.adapt(result,card.id,i,lang,detail,foil):result
  }
  const lookup = id=>cards.find(c=>c.id===id)
  const reasons=['drawing','line','timing','local','miss','pass']
  const sessions=new Map()
  const seen=new Set()
  function session(lang,mode,rng=Math.random){
    if(!['pt','en'].includes(lang)||!['cuts','quick'].includes(mode))throw Error('Unknown test')
    const key=lang+'/'+mode
    if(sessions.has(key))return sessions.get(key)
    const shuffle=a=>{
      const out=a.slice()
      for(let i=a.length-1;i>0;i--){
        const j=Math.floor(rng()*(i+1))
        ;[out[i],out[j]]=[out[j],out[i]]
      }
      return out
    }
    const queue=shuffle(cards).sort((a,b)=>Number(seen.has(a.id))-Number(seen.has(b.id)))
    const trials=queue.map(card=>{
      const order=shuffle([0,1,2])
      const pair=mode==='cuts'?[['card',order[0]],['card',order[1]]]:shuffle([['card',order[0]],['quick',Math.floor(rng()*3)]])
      return {id:card.id,pair}
    })
    const rows=[]
    let cursor=0
    function trial(){
      const next=trials[cursor]
      if(!next)return null
      const card=lookup(next.id)
      next.previewed=seen.has(next.id)
      const p=pitch(card),q=Wire73.quick('',card[lang].story)
      return {card,index:cursor,previewed:next.previewed,
        sides:next.pair.map(([kind,i])=>({kind,i,p:kind==='card'?p:q,take:(kind==='card'?p:q).takes[i]}))}
    }
    function vote(id,pick,reason,retain){
      const n=trial()
      if(!n || n.card.id!==id || !['A','B','neither','tie','skip'].includes(pick))throw Error('Stale or invalid choice')
      if(pick!=='skip'&&!reasons.includes(reason))throw Error('Reason required')
      const row={card:id,index:n.index,previewed:n.previewed,lang,mode,
        pair:n.sides.map(x=>({kind:x.kind,take:x.i,role:x.take.role})),pick,reason}
      if(retain===true&&pick!=='skip')rows.push(row)
      seen.add(id)
      cursor++
      return row
    }
    const api={trial,vote,get count(){return rows.length},get progress(){return cursor},
      report:()=>({schema:'trenches/preferences/75.1',lang,mode,rounds:JSON.parse(JSON.stringify(rows))}),
      reset(){cursor=0;rows.length=0;sessions.delete(key)}}
    sessions.set(key,api)
    return api
  }
  return {cards,pitch,lookup,scene,owns:t=>takes.has(t),matches,session,seen,reasons}
})()

