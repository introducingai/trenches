// Use the original studio's layer vocabulary. No external image or scraped post is embedded.
import {direct, read} from './culture/brief.mjs'
import './press73/desk.js'
import './press73/scene.js'
import './press73/voices.js'
import {mkdirSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

const cast = {
  Trickster: ['blonde-elf','dry'], Archivist:['penguin-blue-cap','retro'], Fryer:['devil-girl','feral']
}
const worlds = {'boss-swap':'x-feed', receipt:'casino', queue:'hell', 'weather-desk':'beach'}
const assets = new Set(MemeVoice.cutouts)

export function projects(input) {
  const brief = direct(input)
  if (brief.status !== 'review') return {brief, drafts:[]}
  const drafts=[]
  for(const d of brief.directions) for(const lang of ['en','pt']) {
    const [face,tone] = cast[d.role]
    const place=worlds[d.mechanic]
    if (!place) throw Error('Card needs an art direction')
    const scene=Wire73.compiled({place,face,layout:d.layout,[lang]:d[lang].example},lang)
    if(d.layout==='strip') scene.layers[1].value='ct:smug-orb'
    const anchor=d[lang].anchor
    // A human-edited detail is the only story fragment printed onto the canvas.
    // Leave the source credit and the drawing direction outside the pixels.
    const [x,y,angle]=({poster:[520,765,-6],split:[777,839,7],strip:[540,269,-4]})[d.layout]
    scene.layers.push({kind:'text',font:'Mono',color:'#101412',box:'#a8ffd7',angle,
      value:anchor,x,y,size:Math.min(58,Math.floor(950/[...anchor].length))})
    if(d.role==='Fryer') scene.fry=1
    Scene70.check(scene,assets)
    const project={version:'meme-surgery/70',scene,files:{},role:d.role,tone,
      topic:input.story[lang],source:Wire73.source(brief.source.url)}
    drafts.push({name:d.role+'-'+lang+'.json',project})
  }
  return {brief,drafts}
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const [, , folder, path] = process.argv
  if (!folder) throw Error('Supply a new output directory and optionally a review packet')
  const {brief,drafts}=projects(read(path ?? new URL('culture/example.json',import.meta.url)))
  mkdirSync(folder)
  const save=(name,value)=>writeFileSync(join(folder,name),JSON.stringify(value,null,2)+'\n',{flag:'wx'})
  save('editor-notes.json',brief)
  for(const d of drafts) save(d.name,d.project)
  console.log({status:brief.status,drafts:drafts.length})
}
