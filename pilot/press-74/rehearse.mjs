// Four invented stories. No external media or feed requests.
import {readFileSync as raw,writeFileSync as save,mkdirSync} from 'node:fs'
import {strict as assert} from 'node:assert'
import {createHash} from 'node:crypto'
import {badge} from './badge.mjs'
import {projects} from './projects.mjs'
import {read} from './culture/brief.mjs'

const seed=read(new URL('culture/example.json', import.meta.url))
const samples=[
 ['boss-swap',seed.story.en,seed.story.pt,'14 captchas','14 captchas'],
 ['receipt','A coffee costs $2. The fee to pay for it is $23.','O café custa R$ 2. A taxa para pagar é R$ 23.','$23','R$ 23'],
 ['queue','A transfer has been pending at 99% since the last World Cup.','Uma transferência está pendente em 99% desde a última Copa.','99%','99%'],
 ['weather-desk','A prediction market for rain is waiting for a photo from your mother’s window.','O mercado de previsão de chuva aguarda uma foto da janela da sua mãe.','mother’s window','janela da sua mãe']
]
const index=[],media=[]
const out=process.argv[2]
if(!out)throw Error('Supply a new output folder and, optionally, the exact Press 73 studio HTML')
mkdirSync(out)
for(const [i,[mech,en,pt,de,dp]] of samples.entries()) {
 const packet={...seed,story:{...seed.story,url:'https://desk.example.org/stories/'+(11+i),ref:'https://wire.example.net/archive/'+(11+i),en,pt,detail:{en:de,pt:dp}}}
 const {brief,drafts}=projects(packet)
 assert.equal(brief.match.mechanic,mech)
 const entry={url:'',ref:'',local:true,en:'[Fiction] '+en,pt:'[Ficção] '+pt,takes:[]}
 const dir=out+'/'+mech
 mkdirSync(dir,{recursive:true})
 const dump=(n,d)=>save(dir+'/'+n,JSON.stringify(d,null,2)+'\n')
 dump('input.json',packet);dump('directions.json',brief)
 for(const d of drafts)dump(d.name,d.project)
 for(const d of brief.directions){
  const take={role:d.role,layout:d.layout,en:d.en.example,pt:d.pt.example}
  const variants={}
  for (const lang of ['en','pt']) variants[lang]=drafts.find(a=>a.name===d.role+'-'+lang+'.json').project.scene
  media.push(variants)
  entry.takes.push(take)
 }
 index.push(entry)
}
const badges=Object.fromEntries(['en','pt'].map(lang=>[lang,badge(lang).scene]))
mkdirSync(out+'/badge')
for(const lang of ['en','pt'])save(out+'/badge/'+lang+'.json',JSON.stringify(badge(lang),null,2))
const proof={url:'',ref:'',local:true,en:'[Studio reply] The visitor badge · 41 editable layers',pt:'[Resposta do estúdio] O crachá · 41 camadas editáveis',
 takes:[{role:'Trickster',en:['Proof of life','My visitor badge'],pt:['Prova de vida','Meu crachá']}]}

console.log('Created 24 project drafts and the bilingual studio response.')
if(process.argv[3]){
const base=raw(process.argv[3],'utf8')
assert.equal(createHash('sha256').update(base).digest('hex'),read(new URL('origin.json',import.meta.url))['Meme-Surgery-73.html'])
const encoded=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const addon='const desks74='+encoded(index)+',boards74='+encoded(media)+';const examples74=new Map(desks74.flatMap(x=>x.takes).map((t,k)=>[t,boards74[k]]));const reply74='+encoded(proof)+',badges74='+encoded(badges)+';examples74.set(reply74.takes[0],badges74);A.pitches.unshift(...desks74);A.pitches.splice(1,0,reply74);'
const tag='function compiled(take,lang=\'en\'){'
const splice=base.indexOf('</script>',base.indexOf('<script>const A='))
let next=base.slice(0,splice)+addon+base.slice(splice)
assert.equal(next.split(tag).length,2)
next=next.replace(tag,tag+'\n if(examples74.has(take))return JSON.parse(JSON.stringify(examples74.get(take)[lang]))')
 .replace('<title>Meme Surgery · The Trenches','<title>Press 74 · Private rehearsal · Meme Surgery')
 .replace('if(loaded||location.protocol===\'file:\')return','if(desks74.length||loaded||location.protocol===\'file:\')return')
 .replaceAll('ms70-recent','ms74-recent').replaceAll('ms-private-0852-v1','ms74-private-0852-v1')
 .replaceAll('ms73-','ms74-').replaceAll('meme-surgery-studio70','meme-surgery-studio74').replaceAll('ms70-bank','ms74-bank')
next=next.replace("t('Try 3 cuts','Ver 3 versões')","(c===reply74?t('Edit badge','Editar crachá'):t('Try 3 cuts','Ver 3 versões'))")
 .replace("if(!template)return compiled(take,L)","if(take===reply74.takes[0]||!template)return compiled(take,L)")
assert.ok(next.includes("t('Edit badge','Editar crachá')"))
save(out+'/Meme-Surgery-74.html',next,{flag:'wx'})
console.log('Created the private rehearsal from the verified studio HTML.')
}
