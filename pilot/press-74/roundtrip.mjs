import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import './press73/resonance/room.js'
import './press73/resonance/chain/resonator.js'
import './press73/desk.js'
import './press73/sleeve.js'
const folder=process.argv[2]
const score=JSON.parse(readFileSync(join(folder,'score.json')))
const {tape,wav}=await Resonator73.verify(score)
assert.deepEqual(tape,score)
assert.deepEqual(Buffer.from(wav),readFileSync(join(folder,'take-02.wav')))
const again=await Resonator73.append({schema:score.schema,score:score.score,turns:score.turns.slice(0,1)},43,9709)
assert.deepEqual(again.tape,tape)
const page=await Sleeve73.press('data:image/jpeg;base64,/9j/2Q==','local check','',score,'pt')
assert.ok(page.includes(Buffer.from(wav).toString('base64')))
console.log('Python → JavaScript → HTML',tape.turns[1].head)
