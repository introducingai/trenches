// Read the original studio interpreter from the Press 74 pilot.
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import path from 'node:path'
import {createRequire} from 'node:module'
const dir=path.dirname(fileURLToPath(import.meta.url))
const base=process.env.STUDIO75 || path.resolve(dir,'../press-74/press73')
const require=createRequire(import.meta.url)
for(const lib of ['scene','desk','voices'])require(path.resolve(base,lib+'.js'))
const groups=['rio','floor','clones']
globalThis.Cards75=groups.flatMap(g=>require('./'+g+'.json'))
for(const g of [...groups,'remix','engine'])require('./'+g+'.js')
const C=globalThis.Culture75
const names=new Set(require('./assets.json'))
export {C}
export function project(id,lang,take){
  const card=C.lookup(id)
  if(!card||!['en','pt'].includes(lang)||![0,1,2].includes(take))throw Error('Unknown project')
  const t=C.pitch(card).takes[take], scene=Scene70.check(C.scene(t,lang),names)
  return {version:'meme-surgery/70',scene,files:{},topic:card[lang].story,source:'',role:t.role,tone:'dry',
    exercise:{version:'75.1',id,lang,take,anchor:card[lang].anchor}}
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [action,...args]=process.argv.slice(2)
  if(action==='match'&&args.length){
    console.log(JSON.stringify(C.matches(args.join(' ')).map(({card,hits})=>({id:card.id,hits,en:card.en.rule,pt:card.pt.rule})),null,2))
  }else if(action==='export'&&args.length===1){
    const out=args[0]
    fs.mkdirSync(out)
    for(const card of C.cards)for(const lang of ['en','pt'])for(let i=0;i<3;i++)
      fs.writeFileSync(path.join(out,card.id+'-'+lang+'-'+i+'.json'),JSON.stringify(project(card.id,lang,i))+'\n',{flag:'wx'})
  }else throw Error('Use match <text> or export <new-directory>')
}
