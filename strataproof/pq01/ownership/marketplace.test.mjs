import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { generateKeyPairSync, sign } from 'node:crypto'
import { readFileSync, writeFileSync } from 'node:fs'
import net from 'node:net'
import { fileURLToPath } from 'node:url'
import { setTimeout as sleep } from 'node:timers/promises'
import {
  AbiCoder, ContractFactory, JsonRpcProvider, ZeroAddress, ZeroHash,
  getBytes, hexlify, keccak256, sha256, toBeHex, toUtf8Bytes
} from 'ethers'
import solc from 'solc'
import { deployMarketplace, buyListing } from './marketplace/seaport.mjs'

const here = path => fileURLToPath(new URL(path, import.meta.url))
const read = path => readFileSync(here(path), 'utf8')
const abi = AbiCoder.defaultAbiCoder()
const domain = keccak256(toUtf8Bytes('strata.pq02.ownership/0.2'))
const verifier = '0xB758993b30a4Ac00dDd45592551a6d35C33388d6'
const runtime = read('./marketplace/MLDSA65Verifier.runtime.hex').trim()
const runtimeHash = '0xdb5761606475baf94709e61efef0892cb673ce9269261f5590dc213167de2b8f'
assert.equal(keccak256(runtime), runtimeHash)
const gas = { gasLimit: 28_000_000n }
const checks = []

function compile() {
  const receiver = 'pragma solidity 0.8.28; contract Receiver { bool public accept; bytes public seen; function setAccept(bool a) external {accept=a;} function onERC721Received(address,address,uint256,bytes calldata data) external returns(bytes4){seen=data; return accept ? this.onERC721Received.selector : bytes4(0);} }'
  const sources = { 'OwnershipProfile.sol': { content: read('./OwnershipProfile.sol') }, 'Receiver.sol': { content: receiver } }
  const settings = { optimizer: { enabled: true, runs: 200 }, viaIR: true, evmVersion: 'cancun', outputSelection: { '*': { '*': ['abi','evm.bytecode.object'] } } }
  const output = JSON.parse(solc.compile(JSON.stringify({ language: 'Solidity', sources, settings }), {
    import: name => ({ contents: read('./node_modules/' + name) })
  }))
  assert.deepEqual((output.errors ?? []).filter(e => e.severity === 'error'), [])
  return [output.contracts['OwnershipProfile.sol'].OwnershipProfile, output.contracts['Receiver.sol'].Receiver]
}

function key() {
  const { publicKey, privateKey } = generateKeyPairSync('ml-dsa-65')
  const encoded = publicKey.export({ type: 'spki', format: 'der' })
  const raw = hexlify(encoded.subarray(-1952))
  return { raw, commitment: sha256(raw), sign: digest => hexlify(sign(null, getBytes(digest), privateKey)) }
}
function keys() {
  const active = key(), backup = key()
  return { active, backup, pair: [active.commitment, backup.commitment] }
}
const payload = (types, values) => keccak256(abi.encode(types, values))
const pairHash = keys => payload(['bytes32','bytes32'], keys.pair)

async function proof(token, tag, owner, id, nonce, data, signer) {
  const message = sha256(abi.encode(
    ['bytes32', 'uint8', 'uint256', 'address', 'address', 'uint256', 'uint256', 'bytes32'],
    [domain, tag, 31337, token.target, owner, id, nonce, data]))
  assert.equal(await token.digest(tag, owner, id, nonce, data), message)
  return signer.sign(message)
}
async function tokenProof(token, tag, id, data, key) {
  return proof(token, tag, await token.ownerOf(id), id, (await token.position(id)).nonce, data, key)
}
async function ok(promise) {
  const receipt = await (await promise).wait()
  assert.equal(receipt.status, 1)
  return receipt
}
async function fails(promise, reason) {
  await assert.rejects(promise, err => err.code === 'CALL_EXCEPTION' && (!reason || err.reason === reason))
}
async function register(token, wallet, keys) {
  const s = await proof(token, 1, wallet.address, 0, 0, pairHash(keys), keys.active)
  return ok(token.connect(wallet).registerBuyer(keys.active.raw, keys.backup.commitment, s, gas))
}
async function permit(token, id, operator, to, end, mode, keys) {
  const p = payload(['address','address','uint256','uint8'], [operator,to,end,mode])
  const s = await tokenProof(token, 2, id, p, keys.active)
  return ok(token.authorizeDelivery(id, operator, to, end, mode, keys.active.raw, s, gas))
}
async function claimData(token,id,keys) {
  return [id,keys.active.raw,await tokenProof(token, 4, id, pairHash(keys), keys.active),gas]
}

const [profileArtifact, receiverArtifact] = compile()
const socket = net.createServer()
await new Promise(resolve => socket.listen(0,'127.0.0.1',resolve))
const port = socket.address().port
await new Promise(resolve => socket.close(resolve))
const node = spawn(process.env.ANVIL_BIN || 'anvil', ['--port', String(port), '--host','127.0.0.1','--chain-id','31337','--hardfork','cancun','--gas-limit','80000000','--silent'], { stdio: ['ignore','ignore','pipe'] })
let launchError
node.on('error', e => { launchError = e })
const provider = new JsonRpcProvider('http://127.0.0.1:' + port, 31337, { staticNetwork:true,cacheTimeout:-1,pollingInterval:25 })
async function mine(count) {
  if (count > 0) await provider.send('anvil_mine',[toBeHex(count)])
}
const height = async () => Number(BigInt(await provider.send('eth_blockNumber',[])))
try {
  for (let i=0;i<100;++i) {
    if (launchError) throw launchError
    try { await provider.send('eth_chainId',[]); break } catch { await sleep(30) }
  }
  await provider.send('anvil_setCode',[verifier,runtime])
  assert.equal(keccak256(await provider.getCode(verifier)),runtimeHash)
  const [issuer,seller,buyer,registered,relay] = await Promise.all([0,1,2,3,4].map(index => provider.getSigner(index)))
  async function deploy(artifact,...args) {
    const contract = await new ContractFactory(artifact.abi,artifact.evm.bytecode.object,issuer).deploy(...args)
    await contract.waitForDeployment()
    return contract
  }
  const trenches = await deploy(profileArtifact,0,0,4,verifier)
  const market = await deployMarketplace(issuer)
  const s = keys(), b = keys(), r = keys(), replacement = keys()
  const id = 101
  await fails(trenches.issue.staticCall(seller.address,id),'distinct keys required')
  await register(trenches,seller,s)
  await register(trenches,registered,r)
  await ok(trenches.issue(seller.address,id))
  assert.equal((await trenches.position(id)).phase,1n)
  checks.push('Trenches requires active and recovery key enrollment at mint')

  await ok(trenches.connect(seller).setApprovalForAll(market.conduit.target,true))
  await fails(trenches.connect(seller).transferFrom.staticCall(seller.address,buyer.address,id),'missing permit')
  const expiry = await height()+90
  await permit(trenches,id,market.conduit.target,ZeroAddress,expiry,1,s)
  await fails(trenches.connect(seller).transferFrom.staticCall(seller.address,buyer.address,id),'missing permit')
  const receipt = await buyListing({market,token:trenches,tokenId:id,seller,buyer})
  let state = await trenches.position(id)
  assert.equal(state.phase,2n)
  assert.equal(state[0].active,ZeroHash)
  assert.equal(state[0].recovery,ZeroHash)
  assert.equal((await trenches.permits(id)).operator,ZeroAddress)
  checks.push('Signed paid Seaport 1.6 order settled through its approved conduit; exact ETH proceeds, ownership, order event and transfer calldata verified')
  checks.push('Buyer with no prior PQ registration took ERC-721 title with both seller credentials removed')
  await register(trenches,buyer,b)
  const claim = await claimData(trenches,id,b)
  await fails(trenches.connect(relay).claim.staticCall(...claim),'buyer wallet must bootstrap')
  await fails(trenches.connect(buyer).claim.staticCall(id,s.active.raw,claim[2],gas),'key')
  await ok(trenches.connect(buyer).claim(...claim))
  assert.equal((await trenches.position(id))[0].active,b.active.commitment)
  await fails(trenches.connect(buyer).claim.staticCall(...claim),'not claimable')
  checks.push('Unregistered buyer bootstrap required buyer wallet and fresh ML-DSA proof; stale seller and claim replay rejected')

  const safe3 = 'safeTransferFrom(address,address,uint256)'
  const safe4 = 'safeTransferFrom(address,address,uint256,bytes)'
  const receiver = await deploy(receiverArtifact)
  // Capture the exact nonce to exercise cancellation and prevent a signed permit from returning.
  await permit(trenches,id,buyer.address,ZeroAddress,expiry,0,b)
  await fails(trenches.connect(buyer)[safe3].staticCall(buyer.address,receiver.target,id),'prebound buyer required')
  const cancel = await tokenProof(trenches,3,id,ZeroHash,b.active)
  await ok(trenches.cancelDelivery(id,b.active.raw,cancel,gas))
  await fails(trenches.connect(buyer)[safe3].staticCall(buyer.address,registered.address,id),'missing permit')
  await permit(trenches,id,buyer.address,registered.address,await height()+2,0,b)
  await mine(3)
  await fails(trenches.connect(buyer)[safe3].staticCall(buyer.address,registered.address,id),'missing permit')
  await permit(trenches,id,buyer.address,registered.address,expiry,0,b)
  await ok(trenches.connect(buyer)[safe3](buyer.address,registered.address,id))
  await ok(trenches.connect(relay).claim(...await claimData(trenches,id,r)))
  checks.push('Prebound-only policy, signed cancellation, permit deadline, ordinary 3-argument safe transfer and relayed recipient claim')
  await permit(trenches,id,registered.address,receiver.target,expiry,1,r)
  await fails(trenches.connect(registered)[safe4].staticCall(registered.address,receiver.target,id,'0x1234'))
  assert.equal(await trenches.ownerOf(id),registered.address)
  assert.equal((await trenches.permits(id)).operator,registered.address)
  await ok(receiver.setAccept(true))
  await ok(trenches.connect(registered)[safe4](registered.address,receiver.target,id,'0x1234'))
  assert.equal(await receiver.seen(),'0x1234')
  assert.equal(await trenches.ownerOf(id),receiver.target)
  checks.push('4-argument safe transfer honored ERC-721 receiver rejection, preserved permit and delivered callback data to an accepting receiver')

  const graceEnd = await height()+20
  const legacy = await deploy(profileArtifact,1,graceEnd,4,verifier)
  await fails(legacy.issue.staticCall(seller.address,201),'holder recovery required')
  await ok(legacy.connect(seller).precommitLegacyRecovery(s.backup.commitment))
  for (const i of [201,202,203]) await ok(legacy.issue(seller.address,i))
  await register(legacy,seller,s)
  await register(legacy,registered,r)
  await ok(legacy.connect(seller).enrollDuringGrace(202))
  await ok(legacy.connect(seller).transferFrom(seller.address,registered.address,203))
  await ok(legacy.connect(relay).claim(...await claimData(legacy,203,r)))
  await mine(graceEnd-await height())
  await fails(legacy.connect(seller).transferFrom.staticCall(seller.address,buyer.address,201),'enroll, recover or claim')
  await fails(legacy.connect(seller).enrollDuringGrace.staticCall(201),'outside grace')
  await fails(legacy.connect(buyer).precommitLegacyRecovery.staticCall(b.backup.commitment),'outside grace')
  checks.push('Legacy grace allowed standard transfer and holder enrollment; cutoff rejected late wallet-only enrollment or a late recovery commitment')
  const recoveryEnd = await height()+80
  const recoveryPayload = payload(['bytes32','bytes32','uint256'],[...replacement.pair,recoveryEnd])
  async function startArgs(backup) {
    return [201,replacement.pair,recoveryEnd,backup.raw,await tokenProof(legacy,5,201,recoveryPayload,backup),gas]
  }
  await fails(legacy.connect(relay).startRecovery.staticCall(...await startArgs(b.backup)),'key')
  await ok(legacy.connect(relay).startRecovery(...await startArgs(s.backup)))
  const cancelRecovery = await tokenProof(legacy,6,201,ZeroHash,s.backup)
  await ok(legacy.connect(relay).cancelRecovery(201,s.backup.raw,cancelRecovery,gas))
  const args = await startArgs(s.backup)
  await ok(legacy.connect(relay).startRecovery(...args))
  const finish = await tokenProof(legacy,7,201,pairHash(replacement),replacement.active)
  await fails(legacy.connect(relay).finishRecovery.staticCall(201,replacement.active.raw,finish,gas),'recovery delay')
  await mine(4)
  await ok(legacy.connect(relay).finishRecovery(201,replacement.active.raw,finish,gas))
  await fails(legacy.connect(relay).startRecovery.staticCall(...args),'key')
  assert.equal(await legacy.ownerOf(201),seller.address)
  checks.push('Unenrolled legacy holder recovered after grace via precommitted backup, cancellation, enforced delay and replacement-key possession; former backup rejected')
  const safeData = '0x5678'
  const direct = payload(['address','uint256','uint8','bytes32'], [registered.address,recoveryEnd,0,sha256(safeData)])
  const dsig = await tokenProof(legacy,8,201,direct,replacement.active)
  await fails(legacy.connect(relay).directDelivery.staticCall(201,registered.address,recoveryEnd,0,'0x5679',replacement.active.raw,dsig,gas),'signature')
  await ok(legacy.connect(relay).directDelivery(201,registered.address,recoveryEnd,0,safeData,replacement.active.raw,dsig,gas))
  assert.equal(await legacy.ownerOf(201),registered.address)
  await ok(legacy.connect(relay).claim(...await claimData(legacy,201,r)))
  checks.push('Recovered PQ holder delivered through a relayer without the old wallet or operator approval; wrong callback bytes rejected')
  const result = {
    status:'passed', environment:'disposable local Anvil EVM', chainId:31337, compiler:solc.version(),
    signature:'ML-DSA-65, pure, empty context; newly generated research keys',
    verifier:{address:verifier,runtimeKeccak256:runtimeHash},
    marketplace:{protocol:'Seaport 1.6',package:'@opensea/seaport-js@4.0.7',seaport:market.seaport.target,conduit:market.conduit.target,collection:trenches.target,tokenId:id,priceWei:'1000000000',seller:seller.address,buyer:buyer.address,transactionHash:receipt.hash,block:receipt.blockNumber,gasUsed:receipt.gasUsed.toString(),trace:'Conduit called ERC721.transferFrom(seller,buyer,101)'},
    checks
  }
  const json = JSON.stringify(result,null,2)+'\n'
  if (process.argv.includes('--record')) writeFileSync(here('./conformance.json'),json)
  process.stdout.write(json)
} finally {
  provider.destroy()
  node.kill()
}
