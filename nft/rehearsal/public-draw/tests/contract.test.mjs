import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {AbiCoder, BrowserProvider, ContractFactory, keccak256, sha256} from 'ethers';
import ganache from 'ganache';
import {compilePublicDraw} from '../compile-contract.mjs';
import {registry, registryCode} from '../../../scripts/registry.mjs';

const rounds = JSON.parse(readFileSync(new URL('../beacon/rounds.json', import.meta.url)));
const correct = rounds.find(r => r.round === 1_000_000);
const neighbor = rounds.find(r => r.round === correct.round + 1);
const release = 1_727_521_075 + (correct.round - 1) * 3;
const abc = AbiCoder.defaultAbiCoder();
const failure = (operation, reason) => assert.rejects(operation, err =>
  err.code === 'CALL_EXCEPTION' && (!reason || err.reason === reason));

test('fixed evmnet round, grouped upload rollback, late relay and permissionless partial-mint recovery', async t => {
  const chain = ganache.provider({logging:{quiet:true}, chain:{chainId:46630,hardfork:'shanghai', time:new Date((release-500)*1000)}, miner:{timestampIncrement:1},wallet:{deterministic:true}});
  const rpc = new BrowserProvider(chain, undefined, {cacheTimeout:-1});
  rpc.pollingInterval = 10;
  t.after(async () => {rpc.destroy(); await chain.disconnect();});
  const [issuer, holder, relay] = await Promise.all([0,1,2].map(i => rpc.getSigner(i)));
  const artifact = compilePublicDraw().PublicDraw;
  assert.ok(artifact.evm.deployedBytecode.object.length / 2 <= 24_576);
  assert.ok(artifact.evm.bytecode.object.length / 2 + 32 <= 49_152);
  const factory = new ContractFactory(artifact.abi, artifact.evm.bytecode.object, issuer);
  await failure(() => factory.deploy(4));
  await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const pair = await factory.deploy(2);
  await pair.waitForDeployment();
  const send = async call => (await call).wait();
  const prefix = Buffer.from('{"image":"data:image/svg+xml;base64,');
  const image = Buffer.from('<svg/>');
  const suffix = Buffer.from('"}');
  const json = Buffer.concat([prefix,Buffer.from(image.toString('base64')),suffix]);
  const pages = [Buffer.concat([prefix,image]), suffix];
  const sizes = [[prefix.length,image.length],[suffix.length]];
  await failure(() => pair.connect(holder).addPages.staticCall(sizes,pages),'packing closed');
  await failure(() => pair.addPages.staticCall([...sizes,[suffix.length]],[...pages,suffix]),'duplicate fragment');
  assert.equal(await pair.pageCount(),0n);
  await send(pair.addPages(sizes,pages));
  assert.equal(await pair.fragmentCount(),3n);
  for (const [i, lengths] of sizes.entries()) {
    assert.equal(await pair.pageHash(i),keccak256(abc.encode(['uint16[]','bytes'],[lengths,pages[i]])));
  }
  const register = kind => [7,8].map(design =>
    [kind,design,'0x0000','0x0001','0x0002',sha256(json),sha256(image)]);
  const [first] = register(0);
  await failure(() => pair.addRecords.staticCall([first,first]),'design');
  assert.equal(await pair.recordCount(0),0n);
  for (const kind of [0,1]) await send(pair.addRecords(register(kind)));
  await send(pair.connect(relay).seal());
  await failure(() => pair.reserveMany.staticCall(0),'seats unavailable');
  await failure(() => pair.reserveMany.staticCall(3),'seats unavailable');
  await send(pair.connect(holder).reserveMany(1));
  assert.equal(await pair.targetRound(),0n);
  await failure(() => pair.reveal.staticCall('0x' + correct.signature),'draw not ready');
  // Close two seconds before the exact schedule boundary to exercise ceiling division.
  await chain.request({method:'evm_mine',params:[release-303]});
  await send(pair.connect(holder).reserveMany(1));
  assert.equal(await pair.closedAt(),BigInt(release-302));
  assert.equal(await pair.targetRound(),BigInt(correct.round));
  assert.equal(await pair.roundTime(),BigInt(release));
  await failure(() => pair.mintRemaining.staticCall(),'no mint available');
  await failure(() => pair.reveal.staticCall('0x'+correct.signature),'draw not ready');
  await failure(() => pair.reserveMany.staticCall(1),'seats unavailable');
  await chain.request({method:'evm_mine',params:[release+90*86400]});
  await failure(() => pair.connect(relay).reveal.staticCall('0x'+neighbor.signature));
  assert.equal(await pair.revealed(),false);
  await send(pair.connect(relay).reveal('0x'+correct.signature));
  assert.equal(await pair.randomness(),'0x'+correct.randomness);
  const expectedSeed = keccak256(abc.encode(['uint256','address','bytes32','uint64','bytes32'],
    [46630,pair.target,await pair.catalogueHash(),correct.round,'0x'+correct.randomness]));
  assert.equal(await pair.seed(),expectedSeed);
  await failure(() => pair.reveal.staticCall('0x'+correct.signature),'draw not ready');
  await send(pair.connect(relay).mint(2));
  await send(pair.connect(relay).mintRemaining());
  assert.equal(await pair.minted(),2n);
  assert.equal(await pair.ownerOf(1),holder.address);
  assert.equal(await pair.ownerOf(2),holder.address);
  assert.equal(await pair.tokenURI(1),'data:application/json;base64,'+json.toString('base64'));
  await failure(() => pair.mintRemaining.staticCall(),'no mint available');
});
