import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createRequire} from 'node:module'
import '../room.js'
import './resonator.js'

const read=file=>readFileSync(new URL(file,import.meta.url))
const {verify,empty,append,headOf,accepts,opening,score}=globalThis.Resonator73
const digest=b=>'0x'+createHash('sha256').update(b).digest('hex')
const choices=[[9,20814],[43,9709],[852,18823],[6,20326]]
const example=JSON.parse(read('First-duet.json'))
const first=headOf(example)

test('the first duet can be rebuilt from 503 bytes of score and the local renderer',async()=>{
  const {tape,wav}=await verify(example)
  const original=read('First-duet.wav')
  assert.deepEqual(tape,example)
  assert.equal(digest(wav),first.wavSha256)
  assert.deepEqual(original,Buffer.from(wav))
  assert.equal(original.length,1382444)
  assert.equal(original.readUInt16LE(22),2)
  assert.equal(original.readUInt32LE(24),48000)
  assert.equal(original.readUInt16LE(34),24)
  const gap=(first.hz-first.input)/100
  assert.equal(gap,4.88)
  // Project onto the incoming and outgoing pitches.
  // Compare head, overlap and exit. Only the overlap should contain both notes.
  function amplitude(start,duration,f){
    let re=0,im=0
    for(let i=0;i<duration;i++){
      const at=44+6*(i+start)
      const sample=(original.readIntLE(at,3)+original.readIntLE(at+3,3))/2/8388608
      re+=sample*Math.cos(2*Math.PI*f*i/48000);im+=sample*Math.sin(2*Math.PI*f*i/48000)
    }
    return Math.hypot(re,im)*2/duration
  }
  const a=first.input/100,b=first.hz/100
  assert.ok(amplitude(0,48000,a)>5*amplitude(0,48000,b))
  assert.ok(amplitude(72000,84000,a)>.13 && amplitude(72000,84000,b)>.13)
  assert.ok(amplitude(180000,48000,b)>5*amplitude(180000,48000,a))
})
test('every source recipe matches the room and every carried note affects the duet',async()=>{
  for(const room of Room73.rooms){
    assert.equal(digest(read(room.id==='0852'?'../../assets/852.bin':'../'+Number(room.id)+'.bin')),'0x'+room.recipe)
  }
  const next=await append(example,43,9709)
  const alternate=await append(empty(),9,33953)
  const answer=await append(alternate.tape,43,9709)
  assert.equal(headOf(next.tape).input,first.hz)
  assert.notEqual(headOf(next.tape).head,headOf(answer.tape).head)
  assert.notEqual(digest(next.wav),digest(answer.wav))
})
test('reject invented modes, room repeats, stale parents, altered WAV, and invalid imports',async()=>{
  await assert.rejects(append(empty(),9,20815))
  await assert.rejects(append(empty(),6,20326))
  await assert.rejects(append(empty(),1234,20326))
  for(const k of Object.keys(first)){
    const x=structuredClone(example)
    x.turns[0][k]=typeof first[k]==='string'?'0x'+'22'.repeat(32):first[k]+1
    await assert.rejects(verify(x))
  }
  for(const data of [{...example,turns:Array(33).fill(first)},null,{...example,score:opening},{...example,schema:'other'}])await assert.rejects(verify(data))
})
const req=createRequire(new URL('../../relay/package.json',import.meta.url))
let missing=false
for(const dep of ['solc','ganache','ethers'])try{req.resolve(dep)}catch{missing=true}
test('Counterpoint Solidity matches four handoffs, all sixteen notes and refuses invalid calls in a disposable EVM',
  {skip:missing&&!process.env.REQUIRE_EVM?'Install the relay devDependencies to run local EVM checks':false},async()=>{
    const solc=req('solc'),ganache=req('ganache'),{Interface,toBeHex}=req('ethers')
    const src='Counterpoint.sol'
    const config={language:'Solidity',sources:{[src]:{content:read(src).toString()}},settings:{
      optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
      outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object']}}
    }}
    const built=JSON.parse(solc.compile(JSON.stringify(config)))
    assert.deepEqual((built.errors||[]).filter(m=>m.severity==='error'),[])
    const c=built.contracts[src].Counterpoint,abi=new Interface(c.abi)
    const provider=ganache.provider({logging:{quiet:true},wallet:{totalAccounts:0},chain:{hardfork:'shanghai'}})
    const to='0x'+'77'.repeat(20), word=b=>toBeHex(b,32)
    async function call(cue,method,...args){
      const stateDiff={
        [word(0)]:cue.turn?cue.head:word(0),
        [word(1)]:cue.turn?word((BigInt(cue.hz)<<48n)|(BigInt(cue.room)<<32n)|BigInt(cue.turn)):word(0)
      }
      const data=abi.encodeFunctionData(method,args)
      const result=await provider.request({method:'eth_call',params:[{to,data},'latest',{[to]:{code:'0x'+c.evm.deployedBytecode.object,stateDiff}}]})
      return abi.decodeFunctionResult(method,result)
    }
    try{
      let tape=empty()
      assert.equal((await call(headOf(tape),'SCORE'))[0],score)
      assert.equal((await call(headOf(tape),'OPENING'))[0],opening)
      for(const r of Room73.rooms){
        for(const x of [...r.signature,r.fieldHz]){
          const room=Number(r.id),hz=Math.round(x*100)
          for(const f of [hz,hz+1])assert.equal((await call(headOf(tape),'accepts',room,f))[0],accepts(room,f))
        }
      }
      for(const [room,hz] of choices){
        const cue=headOf(tape)
        const [parent,depth,from,input]=await call(cue,'read')
        assert.deepEqual([parent,Number(depth),Number(from),Number(input)],[cue.head,cue.turn,cue.room,cue.hz])
        tape=(await append(tape,room,hz)).tape
        const take=headOf(tape)
        const send=(...args)=>call(cue,'answer',...args)
        const [head,turn]=await send(parent,input,room,hz,take.wavSha256)
        assert.equal(head,take.head);assert.equal(Number(turn),take.turn)
        for(const invalid of [
          [word(0),input,room,hz,take.wavSha256],[parent,input+1n,room,hz,take.wavSha256],
          [parent,input,from,input,take.wavSha256],[parent,input,room,hz+1,take.wavSha256],
          [parent,input,room,hz,word(0)],[parent,input,4,hz,take.wavSha256]
        ])await assert.rejects(send(...invalid),/revert/i)
      }
      assert.equal(await provider.request({method:'eth_getCode',params:[to,'latest']}),'0x')
      assert.equal(await provider.request({method:'eth_blockNumber',params:[]}),'0x0')
    }finally{await provider.disconnect()}
})
