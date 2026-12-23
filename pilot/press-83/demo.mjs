import {readFileSync} from 'node:fs'
import {append, verify} from './memory.mjs'
import {plan} from './plan.mjs'
const f = JSON.parse(readFileSync(new URL('./fixtures/stories.json', import.meta.url)))
const log = f.votes.reduce(append, []), opt = {kinds: ['synthetic'], exploreEvery: 1000}
const show = (title, p) => { console.log('\n' + title); for (const a of p.assignments) console.log(`  ${a.artist.padEnd(10)} ${a.estimate.toFixed(2)}  ${a.stance} > ${a.target}\n             “${a.line}”${a.buildsOn.length ? '\n             builds on ' + a.buildsOn.map(b => b.work).join(', ') : ''}`) }
console.log('Invented votes, to show the machinery. Not evidence of taste.')
show('NEW STORY, NO MEMORY', plan(f.brief, f.candidates, 'pt', [], opt))
show('SAME STORY, AFTER TWO EARLIER ROUNDS', plan(f.brief, f.candidates, 'pt', log, opt))
console.log('\nmemory head', verify(log).slice(0, 16))
