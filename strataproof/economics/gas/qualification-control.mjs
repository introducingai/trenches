import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createMeter } from '../../pq03/benchmark/meter.mjs'
import { readOnlyRPC, checkAnchor, checkRuntime } from '../../pq03/benchmark/rpc.mjs'

const read = (path) => readFile(new URL('../../pq03/' + path, import.meta.url))
const saved = JSON.parse(await read('prior-benchmark/robinhood-comparison.json'))
const corpus = await read('corpus/vectors.json')
assert.equal(createHash('sha256').update(corpus).digest('hex'), saved.corpusSha256)
assert.equal(
  createHash('sha256')
    .update(await read('benchmark/meter.mjs'))
    .digest('hex'),
  saved.meterSourceSha256,
)
const cases = JSON.parse(corpus).cases
assert.equal(cases.length, 21)
assert.equal(cases.filter((v) => v.source === 'captionist').length, 6)
const url = process.env.RH_TESTNET_RPC || 'https://rpc.testnet.chain.robinhood.com'
const direct = readOnlyRPC(url)
async function rpc(method, params) {
  for (let i = 0; ; i++) {
    try {
      return await direct(method, params)
    } catch (error) {
      if (i === 3) throw error
      await new Promise((r) => setTimeout(r, 2500 * (i + 1)))
    }
  }
}

const target = process.argv[2] || 'latest'
assert(target === 'latest' || /^0x[0-9a-f]+$/.test(target), 'Use latest or a hexadecimal block height')
const b = await rpc('eth_getBlockByNumber', [target, false])
const anchor = { blockTag: b.number, blockHash: b.hash }
await checkAnchor(rpc, anchor)
await Promise.all(
  saved.dependencies.map((d) => checkRuntime(rpc, d.address, d.runtimeSha256, anchor.blockTag)),
)
const adapter = saved.entries.find((e) => e.keyMode === 'prepared').address.toLowerCase()
// The adapter is already in use. Each simulation starts from its own copy of the
// same canonical state with the adapter's key mapping cleared. All five runtimes
// and all account nonces are the real deployed values. This is a new control.
const meter = createMeter({
  blockTag: anchor.blockTag,
  rpc: (method, params) => {
    assert.equal(method, 'eth_simulateV1')
    assert.equal(params[1], anchor.blockTag)
    params[0].blockStateCalls[0].stateOverrides[adapter] = { state: {} }
    return rpc(method, params)
  },
})

const entries = []
for (const entry of saved.entries) {
  const rows = []
  for (const test of cases.filter((v) => v.source === 'captionist')) {
    await new Promise((r) => setTimeout(r, 1000))
    const v = await meter.measureCase({ address: entry.address, keyMode: entry.keyMode, case: test })
    assert.equal(v.valid, test.expected, 'Unexpected verdict ' + test.id + ' ' + entry.id)
    rows.push({
      id: test.id,
      expected: test.expected,
      valid: v.valid,
      keySha256: v.keySha256,
      verificationGas: v.verificationGas,
      setupGas: v.setupGas,
    })
  }
  const six = rows.filter((row) => row.id.startsWith('captionist-'))
  const mean = (field) => six.reduce((sum, r) => sum + r[field], 0) / six.length
  const historical = new Map(entry.rows.map((row) => [row.id, row]))
  const different = rows
    .filter(
      (row) =>
        row.verificationGas !== historical.get(row.id).verificationGas ||
        row.setupGas !== historical.get(row.id).setupGas,
    )
    .map((r) => r.id)
  entries.push({
    id: entry.id,
    matchedPublicScoredSignatures: rows.length,
    publicSignatureV: mean('verificationGas'),
    publicSignatureS: mean('setupGas'),
    rowsDifferingFromOriginalGas: different,
    rows,
  })
}
await checkAnchor(rpc, anchor)
console.log(
  JSON.stringify(
    {
      schema: 'strata.pq03.fresh-control-crosscheck/1',
      chainId: 46630,
      ...anchor,
      corpusSha256: saved.corpusSha256,
      meterSourceSha256: saved.meterSourceSha256,
      method:
        'Separate eth_simulateV1 testcase sequences, real deployed runtimes, fixed common block, adapter key mapping cleared by state override for cold setup. No persisted writes. Supplemental public control, not the original parent state or held-out scoring.',
      entries,
    },
    null,
    2,
  ),
)
