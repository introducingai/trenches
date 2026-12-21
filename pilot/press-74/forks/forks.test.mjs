// SPDX-License-Identifier: MIT
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRequire} from 'node:module'
import {createHash} from 'node:crypto'
import '../press73/resonance/room.js'
import '../press73/resonance/chain/resonator.js'

const read = path => readFileSync(new URL(path, import.meta.url), 'utf8')
const example = JSON.parse(read('../reader/First-duet.json'))
const {append, verify, headOf, perform, accepts, score, opening} = globalThis.Resonator73
const first = headOf(example)
const zero = '0x' + '00'.repeat(32)
const fake = '0x' + '12'.repeat(32)
const sha = bytes => '0x' + createHash('sha256').update(bytes).digest('hex')
const args = t => [t.parent, t.input, t.room, t.hz, t.wavSha256]

test('first answer reproduces the portable score and the complete WAV digest', async () => {
  const {tape, wav} = await verify(example)
  assert.deepEqual(tape, example)
  assert.equal(wav.byteLength, 1382444)
  assert.equal(sha(wav), first.wavSha256)
})

// The test harness batches internal calls inside ONE eth_call to observe actual
// storage writes without a transaction. This helper is absent from ScoreForks.sol.
const harness = `
contract Probe is ScoreForks {
    struct Step { bytes32 parent; uint32 input; uint16 room; uint32 hz; bytes32 wavSha256; }
    function batch(Step[] calldata steps, bytes32[] calldata queries)
        external returns (bytes32[] memory heads, Cue[] memory records)
    {
        heads = new bytes32[](steps.length);
        records = new Cue[](queries.length);
        for (uint256 i; i < steps.length; ++i) {
            Step calldata t = steps[i];
            (heads[i],) = answer(t.parent, t.input, t.room, t.hz, t.wavSha256);
        }
        for (uint256 i; i < queries.length; ++i) records[i] = read(queries[i]);
    }
}`
const req = createRequire(import.meta.url)
const missing = ['solc','ethers','ganache'].filter(x => {
  try { req.resolve(x); return false } catch { return true }
})
const skip = missing.length && process.env.REQUIRE_EVM !== '1'
  ? 'Missing EVM dependencies: ' + missing.join(', ') : false

test('branch storage in a disposable EVM', {skip}, async t => {
  const solc = req('solc'), ganache = req('ganache')
  const {Interface, solidityPacked} = req('ethers')
  const src = 'ScoreForks.sol'
  const config = {language:'Solidity', sources:{[src]:{content:read(src) + harness}}, settings:{
    optimizer:{enabled:true, runs:200}, evmVersion:'shanghai',
    outputSelection:{'*':{'*':['abi','evm.deployedBytecode.object']}}
  }}
  const built = JSON.parse(solc.compile(JSON.stringify(config)))
  assert.deepEqual((built.errors || []).filter(x => x.severity === 'error'), [])
  const {Probe, ScoreForks} = built.contracts[src]
  const provider = ganache.provider({logging:{quiet:true}, wallet:{totalAccounts:0}, chain:{hardfork:'shanghai'}})
  t.after(() => provider.disconnect())
  const to = '0x' + '77'.repeat(20)
  async function call(method, ...params) {
    const target = method === 'batch' ? Probe : ScoreForks
    const abi = new Interface(target.abi)
    const data = abi.encodeFunctionData(method, params)
    const code = '0x' + target.evm.deployedBytecode.object
    const result = await provider.request({method:'eth_call', params:[{to,data}, 'latest', {[to]:{code}}]})
    return abi.decodeFunctionResult(method, result)
  }
  const record = c => [c.parent, c.wavSha256, Number(c.turn), Number(c.room), Number(c.hz)]
  const packedHead = x => sha(Buffer.from(solidityPacked(
    ['string','bytes32','uint32','uint16','uint32','uint16','uint32','bytes32'],
    ['T73R',x.parent,x.turn,x.from,x.input,x.room,x.hz,x.wavSha256]
  ).slice(2), 'hex'))

  await t.test('opening, exact first commitment, sixteen pitches and near misses', async () => {
    assert.equal((await call('SCORE'))[0], score)
    assert.equal((await call('OPENING'))[0], opening)
    assert.equal((await call('LIMIT'))[0], 32n)
    assert.deepEqual(record((await call('read',opening))[0]), [zero,zero,0,6,20326])
    assert.deepEqual([...(await call('answer',...args(first)))], [first.head,1n])
    for (const r of Room73.rooms) {
      for (const x of [...r.signature,r.fieldHz]) {
        const id = Number(r.id), hz = Math.round(x*100)
        for (const f of [hz,hz+1]) assert.equal((await call('accepts',id,f))[0], accepts(id,f))
      }
    }
  })
  await t.test('a false WAV claim cannot displace either honest sibling', async () => {
    const good = headOf((await append(example,43,9709)).tape)
    const other = headOf((await append(example,852,18823)).tape)
    const bad = {...good, wavSha256:fake}
    bad.head = packedHead(bad)
    await assert.rejects(verify({...example,turns:[first,bad]}), /Invalid score/)
    const sequence = [first,bad,good,other,bad,good]
    const queries = [other,good,bad,first]
    const [heads, records] = await call('batch', sequence.map(args), queries.map(x=>x.head))
    assert.deepEqual([...heads], sequence.map(x=>x.head))
    assert.deepEqual(records.map(record), queries.map(record))
    assert.notEqual(good.head,bad.head)
    await assert.rejects(call('read',first.head), /Unknown cue/)
  })
  await t.test('unknown parents, wrong input, repeated rooms, bad modes and zero digest fail', async () => {
    for (const [change,error] of [
      [{parent:fake}, /Unknown cue/], [{input:1}, /Wrong pitch/],
      [{room:6,hz:20326}, /Room or mode/], [{room:999}, /Room or mode/],
      [{hz:20815}, /Room or mode/], [{wavSha256:zero}, /Missing file digest/]
    ]) await assert.rejects(call('answer',...args({...first,...change})),error)
  })
  await t.test('32 verified replies fit, turn 33 fails and the root still accepts another reply', async () => {
    const turns = [first]
    while (turns.length < 32) {
      const p = turns.at(-1)
      const [room,hz] = p.room === 9 ? [43,9709] : [9,20814]
      const x = {parent:p.head, turn:p.turn+1, from:p.room, input:p.hz, room, hz,
        wavSha256:sha(perform(p.room,p.hz,room,hz))}
      turns.push({...x,head:packedHead(x)})
    }
    await verify({...example,turns})
    const side = headOf((await append({...example,turns:[]},852,18823)).tape)
    const [heads, records] = await call('batch', [...turns,side].map(args), [turns.at(-1).head,side.head])
    assert.deepEqual([...heads], [...turns,side].map(x=>x.head))
    assert.deepEqual(records.map(record), [record(turns.at(-1)),record(side)])
    const next = {...turns[2],parent:turns.at(-1).head}
    await assert.rejects(call('batch',[...turns,next].map(args),[]), /32 turns/)
  })
  assert.equal(await provider.request({method:'eth_getCode',params:[to,'latest']}),'0x')
  assert.equal(await provider.request({method:'eth_blockNumber',params:[]}),'0x0')
})
