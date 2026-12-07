import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { AbiCoder, BrowserProvider, Contract, getAddress, keccak256, sha256, toUtf8Bytes } from 'ethers';
import ganache from 'ganache';
import { registry, registryCode } from '../../scripts/registry.mjs';
import { defaultFieldWebDir } from '../batch/compile-atlas.mjs';
import { buildPublicManifest } from './manifest.mjs';

const coder = AbiCoder.defaultAbiCoder();
const gasLimit = 28_000_000;
const rounds = JSON.parse(readFileSync(new URL('./beacon/rounds.json', import.meta.url)));

function replayOrder(ids, kind, seed) {
  const shuffled = [...ids];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const digest = keccak256(coder.encode(['bytes32','uint8','uint256'], [seed,kind,i]));
    const j = Number(BigInt(digest) % BigInt(i + 1));
    [shuffled[i],shuffled[j]] = [shuffled[j],shuffled[i]];
  }
  return shuffled;
}

async function expectRevert(action, label) {
  await assert.rejects(action, error => error.code === 'CALL_EXCEPTION', label);
}

function recover(uri, canonical, record) {
  const prefix = 'data:application/json;base64,';
  assert.ok(uri.startsWith(prefix));
  const bytes = Buffer.from(uri.slice(prefix.length),'base64');
  assert.deepEqual(bytes,Buffer.from(JSON.stringify(canonical)),'tokenURI metadata differs from cabinet');
  assert.equal(sha256(bytes),record.metadataHash);
  const meta = JSON.parse(bytes);
  const imagePrefix = 'data:image/svg+xml;base64,';
  assert.ok(meta.image.startsWith(imagePrefix));
  const image = Buffer.from(meta.image.slice(imagePrefix.length),'base64');
  assert.equal(sha256(image),record.imageHash);
  return {design:record.design, name:meta.name, metadataHash:sha256(bytes),imageHash:sha256(image),
    metadataBytes:bytes.length,imageBytes:image.length};
}

// No RPC endpoint argument exists here. This can only transact in a disposable in-process EVM.
export async function rehearse(fieldWebDir = defaultFieldWebDir) {
  const manifest = await buildPublicManifest(fieldWebDir);
  const {chainId,beacon,contract,pages,records,size,catalogueHash} = manifest;
  const pulse = rounds.find(p => p.round === 1_000_000);
  const nextPulse = rounds.find(p => p.round === pulse.round + 1);
  const release = beacon.genesisTime + (pulse.round - 1) * beacon.period;
  const signature = '0x' + pulse.signature;
  const pulseRandomness = sha256(signature);
  assert.equal(pulseRandomness,'0x'+pulse.randomness);
  const modules = name => import(pathToFileURL(resolve(fieldWebDir,name)).href);
  const [{trenchPlate,record}, {anatomyPlate}] = await Promise.all([modules('pair-profile.mjs'),modules('resident-anatomy.mjs')]);
  const chain = ganache.provider({logging:{quiet:true},
    chain:{chainId,hardfork:'shanghai',time:new Date((release-3600)*1000)},
    miner:{timestampIncrement:1}, wallet:{deterministic:true}});
  const rpc = new BrowserProvider(chain,undefined,{cacheTimeout:-1});
  rpc.pollingInterval=20;
  const evm = (method,params=[]) => chain.request({method,params});
  const transactions = [];
  async function track(label, action, retain=true) {
    const receipt = await (await action).wait();
    assert.equal(receipt.status,1,label);
    const info = {label,block:receipt.blockNumber,hash:receipt.hash,gasUsed:Number(receipt.gasUsed)};
    if (retain) transactions.push(info);
    return info;
  }
  try {
    await evm('evm_setAccountCode',[registry,registryCode]);
    const [curator,holder,relayer,buyer] = await Promise.all([0,1,2,3].map(i => rpc.getSigner(i)));
    const deployment = await curator.sendTransaction({data:contract.deployData,gasLimit});
    const deployed = await deployment.wait();
    assert.equal(deployed.status,1);
    transactions.push({label:'deploy',block:deployed.blockNumber,hash:deployed.hash,gasUsed:Number(deployed.gasUsed)});
    const pair = new Contract(deployed.contractAddress,contract.abi,curator);
    assert.equal(await pair.curator(),curator.address);
    assert.equal(await pair.catalogueHash(),manifest.initialCatalogueHash);
    await expectRevert(() => pair.reserveMany.staticCall(1),'reservation before freeze');
    assert.equal(keccak256(await rpc.getCode(await pair.beacon())),manifest.beacon.verifierCodeHash);
    for (let i=0;i<pages.length;i+=3) {
      const group=pages.slice(i,i+3);
      await track('pages-'+i+'-'+group.length,pair.addPages(group.map(p=>p.lengths),group.map(p=>p.data),{gasLimit}));
      for(const [k,p] of group.entries()) assert.equal(await pair.pageHash(i+k),p.hash);
    }
    for (let i=0;i<records.length;i+=2) {
      const group=records.slice(i,i+2);
      await track('records-'+i+'-'+group.length,pair.addRecords(group,{gasLimit}));
      assert.equal(await pair.catalogueHash(),group.at(-1).catalogueHashAfter);
    }
    assert.equal(await pair.catalogueHash(),catalogueHash);
    await track('freeze',pair.seal({gasLimit}));
    await expectRevert(() => pair.reserveMany.staticCall(size+1),'overfilled reservation');
    const branchBeforeReservations = await evm('evm_snapshot');
    await track('partial-reserve',pair.connect(holder).reserveMany(1,{gasLimit}),false);
    assert.equal(await pair.targetRound(),0n);
    assert.equal(await pair.holders(1),holder.address);
    await expectRevert(() => pair.connect(relayer).reveal.staticCall(signature),'incomplete reservations');
    assert.equal(await evm('evm_revert',[branchBeforeReservations]),true);
    // Ganache increments the timestamp by one second for the subsequent reservation.
    await evm('evm_mine',[{timestamp:release-beacon.minDelaySeconds-1}]);
    const close = await track('reserve-four',pair.connect(holder).reserveMany(size,{gasLimit}));
    assert.equal(await pair.targetRound(),BigInt(pulse.round));
    assert.equal(await pair.closedAt(),BigInt(release-beacon.minDelaySeconds));
    assert.equal(await pair.roundTime(),BigInt(release));
    await expectRevert(() => pair.connect(relayer).reveal.staticCall(signature),'premature release of a historical fixture');
    await expectRevert(() => pair.reserveMany.staticCall(1),'closed reservations');
    await expectRevert(() => pair.mint.staticCall(1),'mint before proof');

    const expectedSeed = keccak256(coder.encode(['uint256','address','bytes32','uint64','bytes32'],
      [chainId,pair.target,catalogueHash,pulse.round,pulseRandomness]));
    const expectedOrder = [0,1].map(kind => replayOrder(records.filter(r=>r.kind===kind).map(r=>r.design),kind,expectedSeed));
    async function inspectReveal() {
      assert.equal(await pair.targetRound(),BigInt(pulse.round));
      assert.equal(await pair.seed(),expectedSeed);
      assert.equal(await pair.randomness(),pulseRandomness);
      const ids=[];
      for(let i=0;i<size;i++) {
        const assigned=[...await pair.designIds(i+1)].map(Number);
        assert.deepEqual(assigned,expectedOrder.map(pool=>pool[i]));
        ids.push(assigned);
      }
      return ids;
    }
    const anchor = await evm('evm_snapshot');
    await evm('evm_mine',[{timestamp:release}]);
    await expectRevert(() => pair.reveal.staticCall('0x'+nextPulse.signature),'authentic signature from a different round');
    const corrupted = Buffer.from(pulse.signature,'hex');
    corrupted[31] ^= 1;
    await expectRevert(() => pair.reveal.staticCall(corrupted),'damaged round signature');
    const onTime = await track('timely-reveal',pair.connect(relayer).reveal(signature,{gasLimit}),false);
    const onTimeIds = await inspectReveal();
    await expectRevert(() => pair.reveal.staticCall(signature),'timely duplicate fulfillment');
    assert.equal(await evm('evm_revert',[anchor]),true);

    // Rewind to the identical closed state, then lose the entire block-hash window
    // and defer fulfillment for a week. Anyone can submit the identical public proof.
    await evm('evm_mine',[{blocks:300}]);
    await evm('evm_mine',[{timestamp:release+7*86_400}]);
    const late = await track('late-reveal',pair.connect(buyer).reveal(signature,{gasLimit}));
    assert.ok(late.block-close.block>256);
    const lateTimestamp=(await rpc.getBlock(late.block)).timestamp;
    assert.ok(lateTimestamp-release>=7*86_400);
    const lateIds = await inspectReveal();
    assert.deepEqual(lateIds,onTimeIds);
    await expectRevert(() => pair.reveal.staticCall('0x'+nextPulse.signature),'attempt to replace the committed release');

    const resident = new Contract(await pair.resident(),[
      'function locked(uint256) view returns(bool)','function ownerOf(uint256) view returns(address)',
      'function tokenURI(uint256) view returns(string)','function trench() view returns(address)'],rpc);
    assert.equal(await resident.trench(),pair.target);
    await track('mint-all',pair.connect(relayer).mintRemaining({gasLimit}));
    for(let id=1;id<=size;id++) assert.equal(await pair.ownerOf(id),holder.address);
    await expectRevert(() => pair.mintRemaining.staticCall(),'cannot mint all seats again');
    await expectRevert(() => pair.mint.staticCall(1),'duplicate claim');
    await track('transfer-1',pair.connect(holder).transferFrom(holder.address,buyer.address,1,{gasLimit}));
    const pairs=[];
    const verificationBlock = await rpc.getBlockNumber();
    const tag={blockTag:verificationBlock};
    for(let i=0;i<size;i++) {
      const token=i+1, owner=token===1?buyer.address:holder.address;
      const desk=await pair.deskOf(token,tag);
      const account=new Contract(desk,['function token() view returns(uint256,address,uint256)',
        'function owner() view returns(address)'],rpc);
      assert.equal(await pair.ownerOf(token,tag),owner);
      assert.equal(await resident.ownerOf(token,tag),desk);
      assert.equal(await resident.locked(token,tag),true);
      assert.deepEqual([...await account.token(tag)], [BigInt(chainId),pair.target,BigInt(token)]);
      assert.equal(await account.owner(tag),owner);
      const [trenchId,residentId]=lateIds[i];
      const plates=[trenchPlate(trenchId,3),anatomyPlate(residentId,'gen0-v2')];
      const artwork=[];
      for(const [kind,nft] of [pair,resident].entries()) {
        const expected=records.find(r=>r.kind===kind && r.design===lateIds[i][kind]);
        const verified=recover(await nft.tokenURI(token,tag),record(plates[kind]),expected);
        assert.deepEqual([...await pair.artHashes(kind,token,tag)],[verified.metadataHash,verified.imageHash]);
        artwork.push(verified);
      }
      pairs.push({tokenId:token,controller:owner,desk,trench:artwork[0],resident:artwork[1]});
      console.error('Verified both token URIs and custody for pair',token);
    }
    assert.equal(new Set(pairs.map(p=>p.desk)).size,size);
    return {schema:'trenches/public-draw-rehearsal/1',environment:'disposable local EVM using Robinhood testnet chain ID',
      chainId,contract:pair.target,resident:getAddress(resident.target),verificationBlock,
      manifestHash:sha256(toUtf8Bytes(JSON.stringify(manifest)+'\n')),catalogueHash,
      beacon:{round:pulse.round,chainHash:beacon.chainHash,signature,randomness:pulseRandomness,releaseUnix:release},
      draw:{seed:expectedSeed,closeBlock:close.block,onTimeBlock:onTime.block,onTimeGas:onTime.gasUsed,
        onTimeIds,lateBlock:late.block,lateTimestamp,delaySeconds:lateTimestamp-release,blocksAfterClose:late.block-close.block,
        lateGas:late.gasUsed,lateIds},
      tests:{earlyProofRejected:true,wrongRoundRejected:true,damagedProofRejected:true,duplicateRevealRejected:true,
        timelyEqualsLate:true,artworksRecovered:size*2,custodyIsolated:true},pairs,transactions};
  } finally {
    rpc.destroy();await chain.disconnect();
  }
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const [, , output, field] = process.argv;
  const text=JSON.stringify(await rehearse(field),null,2)+'\n';
  if(output)writeFileSync(resolve(output),text);else process.stdout.write(text);
}
