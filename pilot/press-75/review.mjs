// Inspect one local opt-in export. Never interpret files as identities.
import {C} from './portable.mjs'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
export function review(packet){
 const {schema,lang,mode,rounds}=packet
 const check=x=>{if(!x)throw Error('Invalid vote file')}
 check(schema==='trenches/preferences/75.1'&&['en','pt'].includes(lang)&&['quick','cuts'].includes(mode))
 check(Array.isArray(rounds)&&rounds.length<=12)
 const ids=new Set(),result={lang,mode,saved:0,previewed:0,tie:0,neither:0,exposures:{},wins:{},reasons:{}}
 const increment=(obj,k)=>obj[k]=(obj[k]||0)+1
 let last=-1
 for(const r of rounds){
   const c=C.lookup(r.card)
   check(c&&!ids.has(c.id)&&r.lang===lang&&r.mode===mode&&Number.isInteger(r.index)&&r.index>last&&r.index<12)
   check(typeof r.previewed==='boolean'&&C.reasons.includes(r.reason)&&['A','B','tie','neither'].includes(r.pick))
   check(Array.isArray(r.pair)&&r.pair.length===2)
   const expected=mode==='cuts'?'card,card':'card,quick'
   check(r.pair.map(p=>p.kind).sort().join()===expected)
   if(mode==='cuts')check(r.pair[0].take!==r.pair[1].take)
   const labels=r.pair.map(p=>{
     check([0,1,2].includes(p.take))
     const role=p.kind==='card'?c.roles[p.take]:Wire73.quick('',c[lang].story).takes[p.take].role
     check(p.role===role)
     return mode==='cuts'?role:p.kind
   })
   ids.add(c.id);last=r.index;result.saved++;result.previewed+=Number(r.previewed)
   for(const label of labels)increment(result.exposures,label)
   if(r.pick==='tie'||r.pick==='neither')result[r.pick]++
   else increment(result.wins,labels[r.pick==='A'?0:1])
   increment(result.reasons,r.reason)
 }
 return result
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const f=process.argv[2]
  if(!f||fs.statSync(f).size>32000)throw Error('Use one Press 75 vote file')
  console.log(JSON.stringify(review(JSON.parse(fs.readFileSync(f,'utf8'))),null,2))
}
