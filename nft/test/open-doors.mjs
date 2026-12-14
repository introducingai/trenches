// The two doors kept open at launch: append-only art revisions with holder pinning,
// and scoped agent mandates on each Trench's own account.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import ganache from 'ganache';
import solc from 'solc';
import {BrowserProvider,Contract,ContractFactory,id,sha256,toUtf8Bytes} from 'ethers';
import {compileLaunch} from '../launch/compile.mjs';
import {DEFAULT_NETWORK,resolveNetwork} from '../launch/networks.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {recoverPublicMint} from '../scripts/recover-public-mint.mjs';

const read=path=>readFile(new URL(path,import.meta.url));
const rounds=JSON.parse(await read('../rehearsal/public-draw/beacon/rounds.json'));
const beacon=rounds.find(record=>record.round===1_000_000);
const release=1_727_521_075+(beacon.round-1)*3;
const closes=release-300;
const rights=toUtf8Bytes('Local Trenches test fixture. Mint transfers the token. Artist rights reserved.');
const price=117n;
const confirmed=async pending=>(await pending).wait();
const rejected=pending=>assert.rejects(pending,error=>error.code==='CALL_EXCEPTION');

function wallFixture(){
  const source=`// SPDX-License-Identifier: MIT
pragma solidity 0.8.30;
contract Wall {
  event Posted(address indexed desk, string text);
  uint256 public posts;
  function post(string calldata text) external { ++posts; emit Posted(msg.sender, text); }
  function clear() external { posts = 0; }
}`;
  const input={language:'Solidity',sources:{'Wall.sol':{content:source}},
    settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const out=JSON.parse(solc.compile(JSON.stringify(input)));
  assert.deepEqual(out.errors?.filter(x=>x.severity==='error')??[],[]);
  const w=out.contracts['Wall.sol'].Wall;
  return {abi:w.abi,bytecode:'0x'+w.evm.bytecode.object};
}

test('the birth image is permanent, revisions are append-only, and each holder chooses what their token shows',async t=>{
  const manifest=JSON.parse(await read('../launch/art/manifest.json'));
  const chain=ganache.provider({logging:{quiet:true},wallet:{deterministic:true},miner:{timestampIncrement:1},
    chain:{chainId:Number(resolveNetwork(DEFAULT_NETWORK).chainId),hardfork:'shanghai',time:new Date((closes-600)*1000)}});
  const provider=new BrowserProvider(chain,undefined,{cacheTimeout:-1});
  provider.pollingInterval=10;
  t.after(async()=>{provider.destroy();await chain.disconnect()});
  const [studio,holder,buyer,agent,stranger]=await Promise.all([0,1,2,3,4].map(i=>provider.getSigner(i)));
  await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const compiled=compileLaunch();
  const deploy=async (artifact,signer,...args)=>{
    const out=await new ContractFactory(artifact.abi,artifact.bytecode,signer).deploy(...args);
    await out.waitForDeployment();
    return out;
  };
  const catalogue=await deploy(compiled.catalogue,studio);
  for(const sample of manifest.samples){
    const bytes=await read('../launch/art/'+sample.file);
    const page=await catalogue.addPage.staticCall(bytes);
    await confirmed(catalogue.addPage(bytes));
    await confirmed(catalogue.addDesign(sample.kind==='trench'?0:1,sample.design,[page]));
  }
  await confirmed(catalogue.seal());
  const deskImplementation=await deploy(compiled.desk,studio);
  const book=await deploy(compiled.revisions,studio,studio.address);
  const pair=await deploy(compiled.press,studio,catalogue.target,rights,price,studio.address,closes,release+86400,deskImplementation.target,book.target);
  await confirmed(pair.connect(holder)['reserve()']({value:price}));
  await chain.request({method:'evm_mine',params:[release+1]});
  await confirmed(pair.reveal('0x'+beacon.signature));
  await confirmed(pair.assign(1));
  const minted=await confirmed(pair.mint(1));
  const design=Number(await pair.trenchDesign(1));
  const birth=await recoverPublicMint(provider,pair.target,1,minted.blockNumber);
  assert.equal(birth.shownRevision,0);
  assert.equal(birth.shownImageSha256,birth.sectionSha256);

  // Only the steward can add pages or revisions, and every revision names the release that adopted it.
  const svg=toUtf8Bytes('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><rect width="10" height="10" fill="#F3E7D2"/></svg>');
  const releaseHash=id('strata/release/genesis/revision-1');
  await rejected(book.connect(stranger).addPage.staticCall(svg));
  const page=await book.addPage.staticCall(svg);
  await confirmed(book.addPage(svg));
  await rejected(book.connect(stranger).publish.staticCall(0,design,[page],true,releaseHash));
  await rejected(book.publish.staticCall(0,design,[page],true,'0x'+'00'.repeat(32)));
  await rejected(book.publish.staticCall(0,design,[page],false,releaseHash));
  await confirmed(book.publish(0,design,[page],true,releaseHash));
  assert.equal(await book.count(0,design),1n);
  const [digest,adoptedBy,,isSvg]=await book.revisionAt(0,design,1);
  assert.equal(digest,sha256(svg));
  assert.equal(adoptedBy,releaseHash);
  assert.equal(isSvg,true);

  // By default the token follows the latest revision; the sealed ground never changes.
  const revised=await confirmed(pair.connect(holder).setApprovalForAll(stranger.address,false));
  const afterRevision=await recoverPublicMint(provider,pair.target,1,revised.blockNumber);
  assert.equal(afterRevision.shownRevision,1);
  assert.equal(afterRevision.shownImageSha256,sha256(svg));
  assert.equal(afterRevision.commitment,birth.commitment);
  assert.equal(afterRevision.sectionSha256,birth.sectionSha256);

  // The holder can pin the birth image, and only the holder can choose.
  await rejected(pair.connect(stranger).pinRevision.staticCall(1,0,1));
  await rejected(pair.connect(holder).pinRevision.staticCall(1,0,3));
  const pinned=await confirmed(pair.connect(holder).pinRevision(1,0,1));
  const birthAgain=await recoverPublicMint(provider,pair.target,1,pinned.blockNumber);
  assert.equal(birthAgain.shownRevision,0);
  assert.equal(birthAgain.shownImageSha256,birth.sectionSha256);
  const followLatest=await confirmed(pair.connect(holder).pinRevision(1,0,0));
  assert.equal((await recoverPublicMint(provider,pair.target,1,followLatest.blockNumber)).shownRevision,1);

  // Mandates: the holder lets an agent post to one wall function from the Trench's own account.
  const wall=await deploy(wallFixture(),studio);
  const deskAddress=await pair.deskOf(1);
  const desk=new Contract(deskAddress,compiled.desk.abi,provider);
  assert.equal(await desk.owner(),holder.address);
  assert.equal(await provider.getCode(deskAddress).then(code=>code.length>2),true);
  const post=wall.interface.getFunction('post').selector, clear=wall.interface.getFunction('clear').selector;
  const later=release+86400*30;
  await rejected(desk.connect(agent).grantMandate.staticCall(agent.address,wall.target,post,later));
  await rejected(desk.connect(holder).grantMandate.staticCall(agent.address,pair.target,post,later));
  await rejected(desk.connect(holder).grantMandate.staticCall(agent.address,deskAddress,post,later));
  await rejected(desk.connect(holder).grantMandate.staticCall(agent.address,wall.target,post,release));
  await confirmed(desk.connect(holder).grantMandate(agent.address,wall.target,post,later));
  assert.equal(await desk.mandateActive(agent.address,wall.target,post),true);
  await confirmed(desk.connect(agent).agentCall(wall.target,wall.interface.encodeFunctionData('post',['a print for the west wall'])));
  assert.equal(await wall.posts(),1n);
  // Out of scope: another function, another caller, the owner-only call path, and value.
  await rejected(desk.connect(agent).agentCall.staticCall(wall.target,wall.interface.encodeFunctionData('clear')));
  await rejected(desk.connect(stranger).agentCall.staticCall(wall.target,wall.interface.encodeFunctionData('post',['x'])));
  await rejected(desk.connect(agent).executeCall.staticCall(wall.target,0,wall.interface.encodeFunctionData('post',['x'])));
  assert.equal(await desk.mandateActive(agent.address,wall.target,clear),false);
  // A sale ends every mandate the previous holder granted.
  await confirmed(pair.connect(holder).transferFrom(holder.address,buyer.address,1));
  assert.equal(await desk.owner(),buyer.address);
  assert.equal(await desk.mandateActive(agent.address,wall.target,post),false);
  await rejected(desk.connect(agent).agentCall.staticCall(wall.target,wall.interface.encodeFunctionData('post',['stale'])));
  // The new holder can grant again, and revoke.
  await confirmed(desk.connect(buyer).grantMandate(agent.address,wall.target,post,later));
  await confirmed(desk.connect(agent).agentCall(wall.target,wall.interface.encodeFunctionData('post',['new season'])));
  assert.equal(await wall.posts(),2n);
  await confirmed(desk.connect(buyer).revokeMandate(agent.address,wall.target,post));
  await rejected(desk.connect(agent).agentCall.staticCall(wall.target,wall.interface.encodeFunctionData('post',['revoked'])));
  // Expiry ends a mandate too.
  const soon=Number((await provider.getBlock('latest')).timestamp)+60;
  await confirmed(desk.connect(buyer).grantMandate(agent.address,wall.target,post,soon));
  await chain.request({method:'evm_mine',params:[soon+1]});
  await rejected(desk.connect(agent).agentCall.staticCall(wall.target,wall.interface.encodeFunctionData('post',['late'])));
  // Agents never gain the account's signature authority.
  assert.equal(await desk.isValidSigner(agent.address,'0x'),'0x00000000');
});
