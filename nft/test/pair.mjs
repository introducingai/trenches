import test from 'node:test';
import {encodeHang,decodeString} from '../../field/web/pair-codec.mjs';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import ganache from 'ganache';
import {AbiCoder,BrowserProvider,Contract,Wallet,TypedDataEncoder,keccak256,toUtf8Bytes,toUtf8String} from 'ethers';
import {compile} from '../scripts/compile.mjs';
import {deployArguments,factory,paperTrials,printAction,types} from '../scripts/specimen.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {pilotArtwork} from '../traits/artwork.mjs';

const decode=(s,prefix)=>{assert.ok(s.startsWith(prefix));return Buffer.from(s.slice(prefix.length),'base64').toString('utf8');};
const readMetadata=async c=>JSON.parse(decode(await c.tokenURI(1),'data:application/json;base64,'));
const imageOf=m=>decode(m.image,'data:image/svg+xml;base64,');
const hexDigest=bytes=>'0x'+createHash('sha256').update(bytes).digest('hex');
const abi=AbiCoder.defaultAbiCoder();
const probe=art=>!/(?:https?:\/\/(?!www.w3.org\/2000\/svg)|ipfs:|<script\b)/.test(art);
const plain=o=>JSON.parse(JSON.stringify(o,(_,v)=>typeof v==='bigint'?v.toString():v));

test('pair custody, signed prints and onchain historical rendering',async t=>{
  const compiled=compile();
  const chain=ganache.provider({logging:{quiet:true},chain:{chainId:31337,hardfork:'shanghai',time:new Date('2026-11-20T12:00:00Z')},
    wallet:{deterministic:true},miner:{timestampIncrement:1}});
  t.after(()=>chain.disconnect());
  await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});
  rpc.pollingInterval=10;
  const [seller,buyer,printer]=await Promise.all([0,1,2].map(i=>rpc.getSigner(i)));
  const owner=await seller.getAddress(), next=await buyer.getAddress(), maker=await printer.getAddress();
  const localKeys=chain.getInitialAccounts();
  const sign=(addr,domain,a)=>new Wallet(localKeys[addr.toLowerCase()].secretKey).signTypedData(domain,types,a);
  const art=pilotArtwork();
  const form=factory(compiled,seller), args=deployArguments();
  const deployData=(await form.getDeployTransaction(...args)).data;
  assert.ok((deployData.length-2)/2<=49152,'EIP-3860 init code');
  const pair=await form.deploy(...args);
  await pair.waitForDeployment();
  const pairAddress=await pair.getAddress(), resident=new Contract(await pair.resident(),compiled.BoundResident.abi,seller);
  const desk=new Contract(await pair.desk(),compiled.CutAccount.abi,seller);
  const residentAddress=await resident.getAddress(), deskAddress=await desk.getAddress();
  const born=await (await pair.openCut()).wait();
  assert.equal(await pair.ownerOf(1),owner);assert.equal(await resident.ownerOf(1),deskAddress);
  assert.equal(await resident.locked(1),true);
  assert.deepEqual([...(await desk.token())],[31337n,pairAddress,1n]);
  for(const [c,id] of [[pair,'0x80ac58cd'],[pair,'0x5b5e139f'],[pair,'0x49064906'],[resident,'0xb45a3c0e'],[desk,'0x6faff5f1']])assert.ok(await c.supportsInterface(id));
  assert.equal(await desk.isValidSigner(owner,'0x'),desk.interface.getFunction('isValidSigner').selector);
  await assert.rejects(pair.openCut.staticCall());
  await assert.rejects(pair.tokenURI(2));await assert.rejects(resident.locked(2));await assert.rejects(pair.render(1,1));
  await assert.rejects(desk.executeCall.staticCall(residentAddress,0,resident.interface.encodeFunctionData('transferFrom',[deskAddress,next,1])));
  await assert.rejects(pair.transferFrom.staticCall(owner,deskAddress,1));
  const nativeURI=await pair.tokenURI(1);
  assert.equal(decodeString(abi.encode(['string'],[nativeURI])),nativeURI);
  const residentMetadata=await readMetadata(resident);
  assert.equal(imageOf(residentMetadata),art.resident);
  assert.equal(residentMetadata.properties.trench_collection,pairAddress.toLowerCase());
  const renderer=new Contract(await pair.renderer(),compiled.PrintRenderer.abi,seller);
  assert.equal(toUtf8String(await renderer.read(await renderer.plan())),art.plan);
  const fields=deployArguments();
  const packageHash=hexDigest(Buffer.from(abi.encode(['string','bytes32','bytes32','bytes32','bytes32'],
    ['trenches/paper/1',...fields.map(hexDigest)]).slice(2),'hex'));
  assert.equal(await renderer.packageHash(),packageHash);
  const engineHash=hexDigest(Buffer.from(abi.encode(['bytes32','bytes32'],[keccak256(await rpc.getCode(await pair.renderer())),packageHash]).slice(2),'hex'));
  const rightsHash=hexDigest(await pair.rightsStatement());
  assert.equal(engineHash,await pair.engineHash());assert.equal(rightsHash,await pair.rightsHash());
  const birth=keccak256(abi.encode(['string','uint256','address','uint256','uint256','address','address','bytes32','bytes32'],
    ['csc-trenches/1',31337,pairAddress,1,3,residentAddress,deskAddress,engineHash,rightsHash]));
  assert.equal(await pair.birth(),birth);
  const evidence={network:'Local EVM rehearsal',chainId:31337,trench:pairAddress,resident:residentAddress,desk:deskAddress,firstOwner:owner,nextOwner:next,
    residentMetadata,engineHash,rightsHash,packageHash,birth,states:[]};
  async function capture(label){
    const version=evidence.states.length;
    const m=await readMetadata(pair),svg=toUtf8String(await pair.render(1,version));
    assert.ok(probe(svg));assert.equal(svg,imageOf(m));
    assert.equal(m.properties.resident_collection,residentAddress.toLowerCase());
    assert.equal(m.properties.resident_account,deskAddress.toLowerCase());
    assert.equal(m.attributes.find(a=>a.trait_type==='Wall impressions').value,version);
    assert.ok(m.attributes.some(a=>a.value==='Billposter'));
    const snapshot={version,label,renderSha256:hexDigest(Buffer.from(svg)),metadata:m};
    if(version){const r=await pair.transition(1,version);snapshot.credit={maker:r.maker,authorizedBy:r.authorizedBy,fieldRound:Number(r.fieldRound),gesture:r.gesture.toString(),ink:r.ink.toString(),previous:r.previous,commitment:r.commitment,evidence:r.evidence};}
    evidence.states.push(snapshot);
  }
  await capture('Birth');
  let prev=birth,stale;
  for(const trial of paperTrials){
    const now=(await rpc.getBlock('latest')).timestamp;
    const holder=trial.fieldRound===1?owner:next;
    const {a,domain}=await printAction(pair,maker,trial,now);
    if(trial.fieldRound===2){
      stale={...a,nonce:a.nonce-1n};
      await assert.rejects(pair.hang.staticCall(stale,await sign(owner,domain,stale),await sign(maker,domain,stale)));
    }
    assert.equal(await pair.actionDigest(a),TypedDataEncoder.hash(domain,types,a));
    const o=await sign(holder,domain,a),m=await sign(maker,domain,a);
    assert.equal(encodeHang(pair.interface.getFunction('hang').selector,a,o),pair.interface.encodeFunctionData('hang',[a,o,'0x']));
    await assert.rejects(pair.hang.staticCall(a,m,m));
    await assert.rejects(pair.hang.staticCall(a,o,o));
    await assert.rejects(pair.hang.staticCall({...a,deadline:1},o,m));
    await assert.rejects(pair.hang.staticCall({...a,gesture:4},o,m));
    const tx=await (await pair.connect(printer).hang(a,o,m)).wait();
    assert.ok(tx.logs.some(l=>l.topics[0]===pair.interface.getEvent('MetadataUpdate').topicHash));
    const p=await pair.transition(1,trial.fieldRound);
    assert.equal(p.previous,prev);assert.equal(p.authorizedBy,holder);assert.equal(p.maker,maker);
    prev=keccak256(abi.encode(['bytes32','uint256','bytes32','address','address','bytes32','bytes32'],
      [prev,trial.fieldRound,p.digest,holder,maker,engineHash,rightsHash]));
    assert.equal(prev,p.commitment);await assert.rejects(pair.hang.staticCall(a,o,m));
    await capture(trial.caption);
    if(trial.fieldRound===1){
      const transfer=await (await pair.transferFrom(owner,next,1)).wait(); evidence.transferTx=transfer.hash;
      assert.equal(await pair.ownerOf(1),next);assert.equal(await desk.owner(),next);assert.equal(await resident.ownerOf(1),deskAddress);
      assert.equal(await desk.isValidSigner(owner,'0x'),'0x00000000');
      assert.equal(await desk.connect(buyer).isValidSigner(next,'0x'),desk.interface.getFunction('isValidSigner').selector);
    }
  }
  assert.equal(await pair.stateCount(1),3n);assert.equal(await pair.nonce(),3n);
  assert.deepEqual(await readMetadata(resident),residentMetadata);
  assert.equal(new Set(evidence.states.map(s=>s.renderSha256)).size,3);
  for(const s of evidence.states)assert.equal(hexDigest(Buffer.from(toUtf8String(await pair.render(1,s.version)))),s.renderSha256);
  if(process.env.EXPORT_PAIR_PROOF){
    writeFileSync(new URL('../../field/web/pair-proof.json',import.meta.url),JSON.stringify(plain(evidence))+'\n');
    writeFileSync(new URL('../../field/web/pair-deploy.json',import.meta.url),JSON.stringify({network:46630,registry,registryCode,deployData,
      openCut:pair.interface.encodeFunctionData('openCut'),residentSelector:pair.interface.encodeFunctionData('resident'),deskSelector:pair.interface.encodeFunctionData('desk'),
      birthSelector:pair.interface.encodeFunctionData('birth'),headSelector:pair.interface.encodeFunctionData('head'),nonceSelector:pair.interface.encodeFunctionData('nonce'),stateSelector:pair.interface.encodeFunctionData('stateCount',[1]),ownerSelector:pair.interface.encodeFunctionData('ownerOf',[1]),tokenURI:pair.interface.encodeFunctionData('tokenURI',[1]),
      hangSelector:pair.interface.getFunction('hang').selector,types:types.Hang,trials:paperTrials.map(s=>({...s,evidence:keccak256(toUtf8Bytes('CSC specimen | '+s.fieldRound+' | '+s.caption))})),
      openedGas:born.gasUsed.toString(),deployGas:(await pair.deploymentTransaction().wait()).gasUsed.toString()})+'\n');
  }
});
