import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { Contract, ContractFactory, ZeroAddress, ZeroHash, concat, zeroPadValue } from 'ethers'

const require = createRequire(import.meta.url)
const pkg = '@opensea/seaport-js'
assert.equal(require(pkg + '/package.json').version, '4.0.7')
const artifacts = pkg + '/src/artifacts/'
const seaportArtifact = require(artifacts + 'seaport/contracts/Seaport.sol/Seaport.json')
const conduitArtifact = require(artifacts + 'seaport-core/src/conduit/Conduit.sol/Conduit.json')
const controllerArtifact = require(artifacts + 'seaport-core/src/conduit/ConduitController.sol/ConduitController.json')

const fields = pairs => pairs.map(([name, type]) => ({ name, type }))
const item = [
  ['itemType', 'uint8'], ['token', 'address'], ['identifierOrCriteria', 'uint256'],
  ['startAmount', 'uint256'], ['endAmount', 'uint256']
]
const orderTypes = {
  OfferItem: fields(item),
  ConsiderationItem: fields([...item, ['recipient', 'address']]),
  OrderComponents: fields([
    ['offerer', 'address'], ['zone', 'address'], ['offer', 'OfferItem[]'],
    ['consideration', 'ConsiderationItem[]'], ['orderType', 'uint8'],
    ['startTime', 'uint256'], ['endTime', 'uint256'], ['zoneHash', 'bytes32'],
    ['salt', 'uint256'], ['conduitKey', 'bytes32'], ['counter', 'uint256']
  ])
}

async function deploy(artifact, signer, ...args) {
  const factory = new ContractFactory(artifact.abi, artifact.bytecode, signer)
  const contract = await factory.deploy(...args)
  await contract.waitForDeployment()
  return contract
}

export async function deployMarketplace(deployer) {
  const controller = await deploy(controllerArtifact, deployer)
  const seaport = await deploy(seaportArtifact, deployer, controller.target)
  const [version] = await seaport.information()
  assert.equal(version, '1.6')
  const owner = await deployer.getAddress()
  const conduitKey = concat([owner, zeroPadValue('0x01', 12)])
  await (await controller.createConduit(conduitKey, owner)).wait()
  const [address, exists] = await controller.getConduit(conduitKey)
  assert.equal(exists, true)
  await (await controller.updateChannel(address, seaport.target, true)).wait()
  const conduit = new Contract(address, conduitArtifact.abi, deployer)
  return { seaport, conduit, conduitKey, controller }
}

// The locally executed marketplace signs and settles a fixed-price ETH listing.
export async function buyListing({ market, token, tokenId, seller, buyer, price = 1_000_000_000n }) {
  const { seaport, conduit, conduitKey } = market
  const sellerAddress = await seller.getAddress()
  const buyerAddress = await buyer.getAddress()
  assert.notEqual(sellerAddress, buyerAddress)
  assert.ok(price > 0n)
  if (!(await token.isApprovedForAll(sellerAddress, conduit.target))) {
    await (await token.connect(seller).setApprovalForAll(conduit.target, true)).wait()
  }
  const provider = buyer.provider
  const block = await provider.getBlock('latest')
  const parameters = {
    offerer: sellerAddress, zone: ZeroAddress,
    offer: [{ itemType: 2, token: token.target, identifierOrCriteria: tokenId, startAmount: 1n, endAmount: 1n }],
    consideration: [{ itemType: 0, token: ZeroAddress, identifierOrCriteria: 0n, startAmount: price, endAmount: price, recipient: sellerAddress }],
    orderType: 0, startTime: block.timestamp - 1, endTime: block.timestamp + 86_400,
    zoneHash: ZeroHash, salt: BigInt(block.hash), conduitKey
  }
  const domain = {
    name: 'Seaport', version: '1.6', chainId: (await provider.getNetwork()).chainId,
    verifyingContract: seaport.target
  }
  const components = { ...parameters, counter: await seaport.getCounter(sellerAddress) }
  const orderHash = await seaport.getOrderHash(components)
  const signature = await seller.signTypedData(domain, orderTypes, components)
  const order = { parameters: { ...parameters, totalOriginalConsiderationItems: 1n }, signature }
  const tx = await seaport.connect(buyer).fulfillOrder(order, ZeroHash, { value: price })
  const receipt = await tx.wait()
  assert.equal(receipt.status, 1)
  const fulfilled = receipt.logs
    .filter(log => log.address.toLowerCase() === seaport.target.toLowerCase())
    .map(log => seaport.interface.parseLog(log)).find(event => event?.name === 'OrderFulfilled')
  assert.equal(fulfilled?.args.orderHash, orderHash)
  assert.equal(fulfilled.args.offerer, sellerAddress)
  assert.equal(fulfilled.args.recipient, buyerAddress)
  assert.equal(await token.ownerOf(tokenId), buyerAddress)
  const sellerBalanceAt = height => provider.send('eth_getBalance', [sellerAddress, '0x' + height.toString(16)])
  const previous = BigInt(await sellerBalanceAt(receipt.blockNumber - 1))
  const current = BigInt(await sellerBalanceAt(receipt.blockNumber))
  assert.equal(current - previous, price)

  const trace = await provider.send('debug_traceTransaction', [receipt.hash, { tracer: 'callTracer' }])
  const expected = token.interface.encodeFunctionData('transferFrom', [sellerAddress, buyerAddress, tokenId])
  function containsConduitTransfer(call) {
    return (call.from?.toLowerCase() === conduit.target.toLowerCase()
      && call.to?.toLowerCase() === token.target.toLowerCase() && call.input === expected)
      || (call.calls ?? []).some(containsConduitTransfer)
  }
  assert.ok(containsConduitTransfer(trace), 'trace must contain Conduit -> ERC-721.transferFrom')
  return receipt
}
