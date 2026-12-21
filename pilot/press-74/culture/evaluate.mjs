// Synthetic editorial policy probes. Expected actions were written by the same studio.
import { pathToFileURL } from 'node:url'
import { direct, read } from './brief.mjs'

const cases = [
  // Name, English, Portuguese, recently used mechanics, editor's preferred action.
  ['bot','Bot hired a human.', 'Robô contratou uma pessoa.', [], 'boss-swap'],
  ['cost','The fee exceeds the price.', 'A taxa supera o preço.', [], 'receipt'],
  ['delay','Withdrawals are offline.', 'Saques em espera.', [], 'queue'],
  ['storm','A rain forecast moved prices.', 'A previsão de chuva mexeu nos preços.', [], 'weather-desk'],
  ['unrelated','The museum closes at six.', 'O museu fecha às seis.', [], 'pass'],
  ['change angle','Bot paid a fee.', 'Robô pagou uma taxa.', ['boss-swap'], 'receipt'],
  ['retire bit','The queue grew.', 'A fila cresceu.', ['queue','queue'], 'pass'],
  ['recurring story','The bot hired another bot.', 'O robô contratou outro robô.', ['boss-swap','boss-swap'], 'boss-swap']
]

export function evaluate(){
  const seed = read(new URL('example.json',import.meta.url))
  const rows = cases.map(([name,en,pt,recent,want])=>{
    const history = recent.map((mechanic,i)=>({
      url:'https://desk.example.org/prev/'+i,at:'2026-12-20T01:00:00Z',mechanic
    }))
    const story = {...seed.story,en,pt,detail:{en:en.split(' ').at(-1),pt:pt.split(' ').at(-1)}}
    const run = baseline => {
      const r = direct({...seed,history,story},undefined,{baseline})
      if (r.status==='pass' && r.reason!=='no-fresh-match') throw Error('Invalid fixture '+name)
      return r.match?.mechanic ?? 'pass'
    }
    return {name,want,nearest:run(true),rotation:run(false)}
  })
  return {rows,nearestMatches:rows.filter(r=>r.nearest===r.want).length,
    rotationMatches:rows.filter(r=>r.rotation===r.want).length}
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url){
  const r=evaluate()
  console.table(r.rows)
  console.log('Matches to eight synthetic policy decisions. Nearest',r.nearestMatches,'With rotation',r.rotationMatches)
}
