#!/usr/bin/env node
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'

const commit = '53f9ff491ffcad3def8effc4dca3100073907a92'
const rpcURL = process.env.RH_TESTNET_RPC || 'https://rpc.testnet.chain.robinhood.com'
const source = 'https://raw.githubusercontent.com/introducingai/trenches/' + commit + '/strataproof/'
const files = {
  'original-8': 'pq01/recurring/robinhood-comparison.json',
  'candidate-8': 'pq01/adoption/benchmark/robinhood.json',
  creation: 'pq01/press/robinhood-receipt.json',
  'captionist-5': 'pq01/recurring/baseline/captionist-five.json',
  settlement: 'engine/fixtures/settlement-baseline.json',
  'pq03-pinned': 'pq03/prior-benchmark/original-block.json',
  'pq03-deployed': 'pq03/prior-benchmark/robinhood-comparison.json',
}
async function readSource(id) {
  const path = process.env.STRATA_GAS_INPUT_DIR
  if (path) return JSON.parse(await readFile(path + '/' + id + '.json', 'utf8'))
  return JSON.parse(await readFile(new URL('../../' + files[id], import.meta.url), 'utf8'))
}
const names = Object.keys(files)
const inputs = Object.fromEntries(await Promise.all(names.map(async (id) => [id, await readSource(id)])))
const old = inputs['original-8'],
  candidate = inputs['candidate-8'],
  qualification = inputs['pq03-deployed']
const records = []
function add(group, stage, r, target, creation = false) {
  records.push({
    group,
    stage,
    hash: r.transactionHash || r.tx || r.deploymentTransaction,
    declaredGas: Number(r.gasUsed ?? r.deploymentGas),
    block: r.blockNumber ?? r.block ?? r.deploymentBlock,
    declaredBlockHash: r.blockHash ?? null,
    target: target?.toLowerCase() ?? null,
    creation,
  })
}
add('PQ01-original', 'deploy-press', old.setup, old.contractAddress, true)
add('PQ01-original', 'open', old.open, old.contractAddress)
for (const c of old.claims) add('PQ01-original', 'claim-' + c.id, c, old.contractAddress)
for (const c of candidate.transactions)
  add(
    'PQ01-candidate',
    c.step,
    c,
    c.step === 'keySetup' ? candidate.adapter : candidate.press,
    c.step === 'deployPress',
  )
add(
  'historical-constructor',
  'deploy-open-claim-two',
  inputs.creation,
  inputs.creation.contractAddress,
  true,
)
add('captionist', 'five-atomic', inputs['captionist-5'], inputs['captionist-5'].registry)
for (const r of qualification.dependencies) add('PQ03-infrastructure', r.role, r, r.address, true)
for (const r of inputs.settlement.transactions) {
  if (records.find((x) => x.hash === r.tx)) continue
  const isVerifier = r === inputs.settlement.transactions[0]
  const isRegistry = r === inputs.settlement.transactions[1]
  const factory = isVerifier || isRegistry
  add(
    'captionist-history',
    r.operation,
    r,
    factory ? '0x4e59b44847b379578588920ca78fbf26c0b4956c' : inputs.settlement.registry,
  )
  if (factory)
    records.at(-1).publishedFactoryTarget = isVerifier
      ? inputs.settlement.verifier
      : inputs.settlement.registry
}
const quantities = (s) => Number(BigInt(s))
const lower = (s) => (s ? s.toLowerCase() : s)
const sha = (s) =>
  createHash('sha256')
    .update(Buffer.from(s.slice(2), 'hex'))
    .digest('hex')
// Event signatures from FinitePress.sol, shared by both recurring presses.
const impressionTopic = '0xc20ef5991b929338bfb67df00e22d83da69376715697e4049bff445e99433969'
const openTopic = '0xcff6cae6f6836d160fde1bd042625a29e17bc27a54e4c9661fb097a1b9dce0aa'
const methods = new Set([
  'eth_chainId',
  'eth_getTransactionByHash',
  'eth_getTransactionReceipt',
  'eth_getBlockByNumber',
])
async function batch(calls) {
  assert(calls.every(([method]) => methods.has(method)))
  const messages = calls.map(([method, params], i) => ({ id: i + 1, jsonrpc: '2.0', method, params }))
  for (let attempt = 0; ; attempt++) {
    try {
      const r = await fetch(rpcURL, {
        method: 'POST',
        redirect: 'manual',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(messages),
        signal: AbortSignal.timeout(35000),
      })
      assert.equal(r.status, 200)
      const answers = await r.json()
      assert.equal(answers.length, calls.length)
      const ids = new Map(answers.map((a) => [a.id, a]))
      return messages.map((m) => {
        const a = ids.get(m.id)
        assert.equal(a.jsonrpc, '2.0')
        assert(!a.error, JSON.stringify(a.error))
        assert(a.result != null, m.method)
        return a.result
      })
    } catch (e) {
      if (attempt >= 2) throw e
      await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
    }
  }
}
assert.deepEqual(await batch([['eth_chainId', []]]), ['0xb626'])
const transactions = []
for (let off = 0; off < records.length; off += 4) {
  const rows = records.slice(off, off + 4)
  const [pairs, blocks] = await Promise.all([
    batch(
      rows.flatMap((r) => [
        ['eth_getTransactionByHash', [r.hash]],
        ['eth_getTransactionReceipt', [r.hash]],
      ]),
    ),
    batch(rows.map((r) => ['eth_getBlockByNumber', ['0x' + r.block.toString(16), false]])),
  ])
  rows.forEach((r, i) => {
    const [tx, rc] = pairs.slice(i * 2, i * 2 + 2),
      b = blocks[i]
    assert.equal(quantities(tx.chainId), 46630)
    assert.equal(tx.hash, r.hash)
    assert.equal(rc.transactionHash, r.hash)
    assert.equal(tx.blockHash, rc.blockHash)
    assert.equal(b.hash, rc.blockHash)
    if (r.declaredBlockHash) assert.equal(rc.blockHash, r.declaredBlockHash)
    assert.equal(quantities(rc.blockNumber), r.block)
    assert.equal(tx.blockNumber, rc.blockNumber)
    assert.equal(b.number, rc.blockNumber)
    assert.equal(b.transactions[quantities(rc.transactionIndex)], r.hash)
    assert.equal(tx.transactionIndex, rc.transactionIndex)
    assert.equal(rc.status, '0x1')
    assert.equal(quantities(rc.gasUsed), r.declaredGas)
    assert.equal(tx.to == null, r.creation, r.stage)
    assert.equal(rc.to == null, r.creation)
    assert.equal(rc.contractAddress != null, r.creation)
    assert.equal(lower(rc.contractAddress || rc.to), r.target, r.stage)
    assert.equal(lower(tx.to), lower(rc.to))
    const emitter =
      r.publishedFactoryTarget?.toLowerCase() ||
      (r.group === 'captionist' ? inputs['captionist-5'].registry.toLowerCase() : r.target)
    const logs = rc.logs
      .filter((l) => lower(l.address) === emitter)
      .map((l) => ({ topics: l.topics, data: l.data, logIndex: quantities(l.logIndex) }))
    if (r.stage.startsWith('claim-')) {
      const id = Number(r.stage.slice(6))
      assert.equal(logs.length, 1)
      assert.equal(logs[0].topics[0], impressionTopic)
      assert.equal(quantities(logs[0].topics[3]), id)
      assert.equal(quantities('0x' + logs[0].data.slice(2, 66)), id - 1)
      assert.equal('0x' + logs[0].data.slice(-40), candidate.payer.toLowerCase())
    }
    if (r.stage === 'open') {
      assert.equal(logs.length, 1)
      assert.equal(logs[0].topics[0], openTopic)
      assert.equal(
        logs[0].topics[3],
        (r.group === 'PQ01-original' ? old.batchRoot : candidate.header.root).toLowerCase(),
      )
    }
    if (r.group === 'historical-constructor') {
      assert.deepEqual(
        logs.map((l) => l.topics[0]),
        [openTopic, impressionTopic, impressionTopic],
      )
      assert.deepEqual(
        logs.slice(1).map((l) => quantities(l.topics[3])),
        [1, 2],
      )
    }
    transactions.push({
      group: r.group,
      stage: r.stage,
      transactionHash: r.hash,
      block: r.block,
      blockHash: b.hash,
      status: 1,
      from: lower(tx.from),
      to: lower(tx.to),
      created: lower(rc.contractAddress),
      gasUsed: quantities(rc.gasUsed),
      effectiveGasPriceWei: BigInt(rc.effectiveGasPrice).toString(),
      feeWei: (BigInt(rc.effectiveGasPrice) * BigInt(rc.gasUsed)).toString(),
      calldataBytes: (tx.input.length - 2) / 2,
      calldataSHA256: sha(tx.input),
      selector: tx.to ? tx.input.slice(0, 10) : null,
      publishedFactoryTarget: r.publishedFactoryTarget || undefined,
      receiptLogs: rc.logs.length,
      emitterLogs: logs.length,
      issuedId: r.stage.startsWith('claim-') ? quantities(logs[0].topics[3]) : null,
    })
  })
}
const group = (name) => transactions.filter((x) => x.group === name)
const gas = (group, stage) => group.find((x) => x.stage === stage).gasUsed
const oldTx = group('PQ01-original'),
  newTx = group('PQ01-candidate')
const sum = (rows) => rows.reduce((a, r) => a + r.gasUsed, 0)
const phases = (rows, deploy, setup) => {
  const open = gas(rows, 'open'),
    claims = rows.filter((r) => r.stage.startsWith('claim-'))
  assert.equal(claims.length, 8)
  return {
    deployPress: gas(rows, deploy),
    setupPerKey: setup ? gas(rows, setup) : 0,
    openOneAuthorization: open,
    eightSeparateClaims: sum(claims),
    openPlusEight: open + sum(claims),
    recurringPerImpression: (open + sum(claims)) / 8,
    includingPressAndFreshKey: sum(rows),
  }
}
const before = phases(oldTx, 'deploy-press'),
  after = phases(newTx, 'deployPress', 'keySetup')
assert.deepEqual(
  oldTx.filter((x) => x.issuedId).map((x) => x.calldataSHA256),
  newTx.filter((x) => x.issuedId).map((x) => x.calldataSHA256),
)
const savings = before.openPlusEight - after.openPlusEight
const oldPin = inputs['pq03-pinned']
assert.deepEqual(qualification.entries, oldPin.entries)
assert.equal(qualification.heldOutSignaturesDrawn, false)
assert.equal(qualification.publicQualificationOnly, true)
const entries = qualification.entries.map((e) => {
  assert.equal(e.rows.length, 21)
  assert(e.rows.every((row) => row.valid === row.expected))
  const publicSix = e.rows.filter((x) => x.id.startsWith('captionist-'))
  assert.equal(publicSix.length, 6)
  assert(publicSix.every((x) => x.valid))
  const mean = (k) => publicSix.reduce((a, v) => a + v[k], 0) / publicSix.length
  const V = mean('verificationGas'),
    S = mean('setupGas'),
    uses = [1, 2, 16, 64]
  assert.equal(V, e.captionistSummary.meanVerificationGas)
  assert.equal(S, e.captionistSummary.meanSetupGasPerScoredCase)
  const reuse = uses.map((n) => ({ usesOfOneKey: n, totalGas: S + V * n, gasPerVerification: V + S / n }))
  assert.equal(reuse[2].gasPerVerification, e.captionistSummary.meanGasPerVerificationAt16)
  return { id: e.id, name: e.name, matchedPublic: 21, publicCasesScored: 6, V, S, reuse }
})
const studio = entries.find((x) => x.id === 'optimized'),
  zk = entries.find((x) => x.id === 'match-adapter')
const infrastructure = group('PQ03-infrastructure')
const candidateStack = sum(
  infrastructure.filter((row) =>
    ['keccak-helper', 'upstream-verifier', 'match-adapter'].includes(row.stage),
  ),
)
const originalVerifier = gas(group('captionist-history'), 'Deploy the signature verifier')
const keyAndPressDifference = after.setupPerKey + after.deployPress - before.deployPress
const model = [1, 2, 16, 64].map((n) => ({
  signedEightClaimBatches: n,
  impressions: 8 * n,
  baselineExcludingPress: n * before.openPlusEight,
  candidateFreshKeyExcludingPress: after.setupPerKey + n * after.openPlusEight,
  baselineIncludingPress: before.deployPress + n * before.openPlusEight,
  candidateIncludingPressAndKey: after.deployPress + after.setupPerKey + n * after.openPlusEight,
}))
console.log(
  JSON.stringify(
    {
      schema: 'strata.gas-independent-reconciliation/1',
      sourceCommit: commit,
      chainId: 46630,
      rpcHost: new URL(rpcURL).hostname,
      provenance:
        'eth_getTransactionByHash, eth_getTransactionReceipt and canonical block transaction-index inclusion. Gas units, not fiat. Research only.',
      sourceURLs: Object.fromEntries(names.map((id) => [id, source + files[id]])),
      transactions,
      pq01: {
        candidateReleaseStatus: 'Unsigned testnet candidate awaiting the protocol steward’s ML-DSA-65 signature.',
        baseline: before,
        candidate: after,
        calldataIdenticalForMatchedClaims: true,
        savingsPerComparablePreparedBatch: savings,
        sharedInfrastructureGas: { legacyVerifier: originalVerifier, candidateStack },
        projectedEightClaimBatchesToBeatLegacyIfAllInfrastructureMustBeDeployed:
          Math.floor((keyAndPressDifference + candidateStack - originalVerifier) / savings) + 1,
        projectedEightClaimBatchesIfOldVerifierAlreadyAvailableButEntireNewStackMustBeDeployed:
          Math.floor((keyAndPressDifference + candidateStack) / savings) + 1,
        firstFreshKeyBatchExcludingPress: after.setupPerKey + after.openPlusEight,
        preparedSavingPct: (100 * savings) / before.openPlusEight,
        comparableEightClaimBatchesToBreakEvenKeyOnly: Math.floor(after.setupPerKey / savings) + 1,
        comparableEightClaimBatchesToBreakEvenIncludingBothPressDeployments:
          Math.floor((after.setupPerKey + after.deployPress - before.deployPress) / savings) + 1,
        model,
        modelAssumption:
          'Independent identical-cost eight-claim batches using the same controller key and press. The count of signed batches is distinct from the count of impressions. Model above 8 impressions; a press with capacity 16 needs a compatible higher-cap edition or further deployment for more impressions.',
      },
      pq03: {
        venue: 'eth_simulateV1',
        measuredAtParent: qualification.blockNumber,
        earlierParentWithStateOverrides: oldPin.blockNumber,
        earlierBlockHash: oldPin.blockHash,
        parentBlockHash: qualification.blockHash,
        heldOutSignaturesDrawn: false,
        entries,
        projectedUsesWherePreparedBeatsPortIfDeployingBothStacksForOneKey:
          Math.floor((zk.S + candidateStack - gas(infrastructure, 'optimized')) / (studio.V - zk.V)) + 1,
        firstWholeUsesPerKeyWherePreparedBeatsStudioPort: Math.floor(zk.S / (studio.V - zk.V)) + 1,
        corpus:
          'The 15 NIST cases qualify correctness. Six positive Captionist signatures use three keys with case weights 3:2:1. The scores are public preflight, not a frozen held-out result.',
      },
    },
    null,
    2,
  ),
)
