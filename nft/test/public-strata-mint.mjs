import assert from 'node:assert/strict';
import {generateKeyPairSync} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import ganache from 'ganache';
import solc from 'solc';
import {BrowserProvider,Contract,ContractFactory,ZeroHash,hexlify,sha256,toUtf8Bytes} from 'ethers';
import {compileLaunch} from '../launch/compile.mjs';
import {DEFAULT_NETWORK,resolveNetwork} from '../launch/networks.mjs';
import {trenchPlate,residentPlate} from '../rehearsal/catalogue/pair-profile.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {recoverPublicMint} from '../scripts/recover-public-mint.mjs';

const read=path=>readFile(new URL(path,import.meta.url));
const rounds=JSON.parse(await read('../rehearsal/public-draw/beacon/rounds.json'));
const beacon=rounds.find(record=>record.round===1_000_000);
const release=1_727_521_075+(beacon.round-1)*3;
const closes=release-300;
const rights=toUtf8Bytes('Local Trenches test fixture. Mint transfers the token. Artist rights reserved.');
const price=117n;

function disposablePublicKey() {
  const {publicKey}=generateKeyPairSync('ml-dsa-65');
  const der=publicKey.export({format:'der',type:'spki'});
  assert.equal(der.length,1974);
  return hexlify(der.subarray(-1952));
}

const confirmed=async pending=>(await pending).wait();
const rejected=pending=>assert.rejects(pending,error=>error.code==='CALL_EXCEPTION');

async function deliveryWallets() {
  const name='DeliveryWallets.sol';
  const file=await read('./fixtures/'+name);
  const input={language:'Solidity',sources:{[name]:{content:file.toString('utf8')}},
    settings:{evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const result=JSON.parse(solc.compile(JSON.stringify(input)));
  assert.deepEqual(result.errors?.filter(x=>x.severity==='error')??[],[]);
  return ['ReservationWallet','ReceivingWallet'].map(key=>{
    const artifact=result.contracts[name][key];
    return {abi:artifact.abi,bytecode:'0x'+artifact.evm.bytecode.object};
  });
}

test('a buyer reserves a paired Trench, independently recovers the original on-chain art, then transfers it',async t=>{
  const manifest=JSON.parse(await read('../launch/art/manifest.json'));
  const chain=ganache.provider({logging:{quiet:true},wallet:{deterministic:true},miner:{timestampIncrement:1},
    chain:{chainId:Number(resolveNetwork(DEFAULT_NETWORK).chainId),hardfork:'shanghai',time:new Date((closes-600)*1000)}});
  const provider=new BrowserProvider(chain,undefined,{cacheTimeout:-1});
  provider.pollingInterval=10;
  t.after(async()=>{provider.destroy();await chain.disconnect()});
  const [artist,buyer,otherBuyer,market]=await Promise.all([0,1,2,3].map(i=>provider.getSigner(i)));
  await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const compiled=compileLaunch();
  const deploy=async (artifact,...args)=>{
    const out=await new ContractFactory(artifact.abi,artifact.bytecode,artist).deploy(...args);
    await out.waitForDeployment();
    return out;
  };
  const catalogue=await deploy(compiled.catalogue);
  const images=new Map();
  for(const sample of manifest.samples){
    const bytes=await read('../launch/art/'+sample.file);
    const svg=sample.kind==='trench'?trenchPlate(sample.design,3).svg:residentPlate(sample.design).svg;
    assert.equal(sha256(toUtf8Bytes(svg)).slice(2),sample.fieldSvgSha256);
    assert.equal(sha256(bytes).slice(2),sample.pngSha256);
    assert.equal(bytes.length,sample.bytes);
    images.set(sample.pngSha256,{kind:sample.kind,design:sample.design,bytes});
    // Split each artwork across two contract-code pages, including a non-aligned boundary.
    const pages=[];
    for(const chunk of [bytes.subarray(0,1273),bytes.subarray(1273)]){
      const address=await catalogue.addPage.staticCall(chunk);
      await confirmed(catalogue.addPage(chunk));
      pages.push(address);
    }
    await confirmed(catalogue.addDesign(sample.kind==='trench'?0:1,sample.design,pages));
  }
  await confirmed(catalogue.seal());
  await rejected(catalogue.addPage.staticCall('0xff'));
  const deskImplementation=await deploy(compiled.desk);
  const revisionBook=await deploy(compiled.revisions,artist.address);
  const press=()=>deploy(compiled.press,catalogue.target,rights,price,artist.address,closes,release+86400,deskImplementation.target,revisionBook.target);
  await rejected(new ContractFactory(compiled.press.abi,compiled.press.bytecode,artist).deploy(catalogue.target,rights,price,artist.address,closes,release+86400,revisionBook.target,revisionBook.target));
  const pair=await press();
  const missedDraw=await press();
  const deliveryDraw=await press();
  const [reserving,receiving]=await deliveryWallets();
  const payerWallet=await deploy(reserving), receivingWallet=await deploy(receiving);
  const pub1=disposablePublicKey(),pub2=disposablePublicKey(),replacement=disposablePublicKey();
  await confirmed(payerWallet.reserveAt(deliveryDraw.target,pub1,{value:price}));
  await confirmed(payerWallet.reserveAt(deliveryDraw.target,'0x',{value:price}));
  await confirmed(missedDraw.connect(buyer)['reserve(bytes)']('0x',{value:price}));
  await rejected(missedDraw.connect(buyer).refund.staticCall(1,buyer.address));
  await rejected(missedDraw.withdraw.staticCall());
  for(const intf of ['0x01ffc9a7','0x80ac58cd','0x5b5e139f','0x1474acd6'])assert(await pair.supportsInterface(intf));
  assert.equal(await pair.supportsInterface('0xffffffff'),false);
  await rejected(pair.connect(buyer)['reserve(bytes)'].staticCall('0x1234',{value:price}));
  await rejected(pair.connect(buyer)['reserve(bytes)'].staticCall(pub1,{value:price-1n}));
  await confirmed(pair.connect(buyer)['reserve(bytes)'](pub1,{value:price}));
  await confirmed(pair.connect(otherBuyer)['reserve()']({value:price}));
  await rejected(pair.connect(market)['reserve(bytes)'].staticCall(replacement,{value:price}));
  await rejected(pair.connect(market).reveal.staticCall('0x'+beacon.signature));
  await chain.request({method:'evm_mine',params:[release+1]});
  await rejected(pair.connect(market).reveal.staticCall('0x'+rounds.find(r=>r.round===beacon.round+1).signature));
  await confirmed(pair.connect(market).reveal('0x'+beacon.signature));
  await rejected(pair.connect(market).reveal.staticCall('0x'+beacon.signature));
  await rejected(pair.withdraw.staticCall());
  await confirmed(pair.connect(market).assign(1));
  await confirmed(pair.connect(market).assign(1));
  await confirmed(pair.connect(market).mint(1));
  const lastMint=await confirmed(pair.connect(market).mint(2));
  assert.equal(await pair.proceeds(),price*2n);
  const treasuryBalance=await provider.getBalance(artist.address);
  await confirmed(pair.connect(market).withdraw());
  assert.equal(await provider.getBalance(artist.address),treasuryBalance+price*2n);
  await rejected(pair.withdraw.staticCall());
  await rejected(pair.connect(market).mint.staticCall(1));
  await rejected(pair.groundOf.staticCall(0));
  await rejected(pair.layerAt.staticCall(1,0));
  await rejected(pair.partAt.staticCall(1,1,0,0,1));
  await rejected(pair.partAt.staticCall(1,0,7,0,1));
  await rejected(pair.partAt.staticCall(1,0,0,0,4097));
  const resident=new Contract(await pair.resident(),[
    'function ownerOf(uint256) view returns(address)','function locked(uint256) view returns(bool)',
    'function tokenURI(uint256) view returns(string)','function supportsInterface(bytes4) view returns(bool)'
  ],provider);
  assert(await resident.supportsInterface('0xb45a3c0e'));
  const birth=[];
  for (const [i,[holder,expectedKey]] of [[buyer,sha256(pub1)],[otherBuyer,ZeroHash]].entries()){
    const token=i+1;
    const recovery=await recoverPublicMint(provider,pair.target,token,lastMint.blockNumber);
    assert.equal(recovery.owner,holder.address);
    assert.equal(recovery.mintKey,expectedKey);
    assert.equal(recovery.currentKey,expectedKey);
    assert.equal(recovery.keyAtMint,expectedKey!==ZeroHash);
    assert.equal(recovery.keyCurrentlyEnrolled,expectedKey!==ZeroHash);
    assert.equal(recovery.rightsSha256,sha256(rights));
    const artwork=images.get(recovery.sectionSha256.slice(2));
    assert.equal(artwork.kind,'trench');
    assert.equal(recovery.beneficiary,holder.address);
    assert.equal(recovery.mintRecipient,holder.address);
    assert.equal(recovery.trenchDesign,artwork.design);
    assert.deepEqual(recovery.image,artwork.bytes);
    const deskAddress=await pair.deskOf(token);
    assert.equal(await resident.ownerOf(token),deskAddress);
    const desk=new Contract(deskAddress,['function owner() view returns(address)'],provider);
    assert.equal(await desk.owner(),holder.address);
    assert(await resident.locked(token));
    const residentMetadata=JSON.parse(Buffer.from((await resident.tokenURI(token)).split(',')[1],'base64').toString('utf8'));
    assert(residentMetadata.image.startsWith('data:image/png;base64,'));
    // Season 2 is reserved: every Trench says its underground is sealed; the Resident card does not.
    assert(!residentMetadata.attributes.some(a=>a.trait_type==='Below'));
    const trenchMetadata=JSON.parse(Buffer.from((await pair.tokenURI(token)).split(',')[1],'base64').toString('utf8'));
    assert.deepEqual(trenchMetadata.attributes.find(a=>a.trait_type==='Below'),{trait_type:'Below',value:'Sealed'});
    const portrait=Buffer.from(residentMetadata.image.split(',')[1],'base64');
    const residentArt=images.get(sha256(portrait).slice(2));
    assert.equal(residentArt.kind,'resident');
    assert.equal(residentArt.design,recovery.residentDesign);
    birth.push({recovery,portraitHash:sha256(portrait)});
  }
  assert.notEqual(birth[0].recovery.sectionSha256,birth[1].recovery.sectionSha256);
  assert.notEqual(birth[0].portraitHash,birth[1].portraitHash);
  await rejected(pair.connect(buyer).enrollCurrentKey.staticCall(2,replacement));
  await rejected(pair.connect(otherBuyer).enrollCurrentKey.staticCall(2,'0x'));
  await confirmed(pair.connect(otherBuyer).enrollCurrentKey(2,pub2));
  assert.equal(await pair.mintKeyCommitment(2),ZeroHash);
  assert.equal(await pair.currentKeyCommitment(2),sha256(pub2));
  const keylessSale=await confirmed(pair.connect(otherBuyer).transferFrom(otherBuyer.address,buyer.address,2));
  const secondSale=await recoverPublicMint(provider,pair.target,2,keylessSale.blockNumber);
  assert.equal(secondSale.owner,buyer.address);
  assert.equal(secondSale.keyAtMint,false);
  assert.equal(secondSale.keyCurrentlyEnrolled,false);
  assert.equal(secondSale.commitment,birth[1].recovery.commitment);
  await rejected(pair.connect(buyer)['safeTransferFrom(address,address,uint256)'].staticCall(buyer.address,catalogue.target,1));
  assert.equal(await pair.ownerOf(1),buyer.address);
  assert.equal(await pair.currentKeyCommitment(1),sha256(pub1));
  await confirmed(pair.connect(buyer).setApprovalForAll(market.address,true));
  const sold=await confirmed(pair.connect(market)['safeTransferFrom(address,address,uint256)'](buyer.address,otherBuyer.address,1));
  const transferred=await recoverPublicMint(provider,pair.target,1,sold.blockNumber);
  assert.equal(transferred.owner,otherBuyer.address);
  assert.equal(transferred.mintKey,sha256(pub1));
  assert.equal(transferred.currentKey,ZeroHash);
  assert.equal(transferred.commitment,birth[0].recovery.commitment);
  assert.deepEqual(transferred.image,birth[0].recovery.image);
  const boundDesk=new Contract(await pair.deskOf(1),['function owner() view returns(address)'],provider);
  assert.equal(await boundDesk.owner(),otherBuyer.address);
  await rejected(pair.connect(buyer).enrollCurrentKey.staticCall(1,replacement));
  await confirmed(pair.connect(otherBuyer).enrollCurrentKey(1,replacement));
  assert.equal(await pair.currentKeyCommitment(1),sha256(replacement));
  assert.equal(await pair.mintKeyCommitment(1),sha256(pub1));
  // Check the original owner's byte-for-byte snapshot at the old block after the transfer.
  const beforeSale=await recoverPublicMint(provider,pair.target,1,lastMint.blockNumber);
  assert.equal(beforeSale.owner,buyer.address);
  assert.equal(beforeSale.currentKey,sha256(pub1));
  await confirmed(deliveryDraw.reveal('0x'+beacon.signature));
  await confirmed(deliveryDraw.assign(2));
  await rejected(deliveryDraw.mint.staticCall(1));
  await rejected(deliveryDraw.deskOf.staticCall(1));
  await rejected(deliveryDraw.residentIdOf.staticCall(1));
  await rejected(deliveryDraw.stateCount.staticCall(1));
  await rejected(deliveryDraw.matrixHead.staticCall(1));
  assert.equal(await deliveryDraw.minted(),0n);
  assert.equal(await deliveryDraw.proceeds(),0n);
  await rejected(deliveryDraw.withdraw.staticCall());
  await rejected(deliveryDraw.connect(otherBuyer).nominateDelivery.staticCall(1,receivingWallet.target));
  await confirmed(payerWallet.nominateAt(deliveryDraw.target,1,receivingWallet.target));
  await rejected(deliveryDraw.connect(otherBuyer)['acceptDelivery(uint256,bytes)'].staticCall(1,pub2));
  await rejected(receivingWallet.acceptAt.staticCall(deliveryDraw.target,1,'0xff'));
  await receivingWallet.acceptAt.staticCall(deliveryDraw.target,1,'0x');
  const delivered=await confirmed(receivingWallet.acceptWithoutKeyAt(deliveryDraw.target,1));
  const rerouted=await recoverPublicMint(provider,deliveryDraw.target,1,delivered.blockNumber);
  assert.equal(rerouted.beneficiary,payerWallet.target);
  assert.equal(rerouted.mintRecipient,receivingWallet.target);
  assert.equal(rerouted.owner,receivingWallet.target);
  assert.equal(rerouted.mintKey,ZeroHash);
  assert.equal(rerouted.currentKey,ZeroHash);
  assert.equal(await deliveryDraw.reservedKeyCommitment(1),sha256(pub1));
  assert.equal(await deliveryDraw.residentIdOf(1),1n);
  assert.equal(await deliveryDraw.stateCount(1),1n);
  assert.equal(await deliveryDraw.matrixHead(1),rerouted.commitment);
  assert.equal(await deliveryDraw.proceeds(),price);
  await rejected(receivingWallet.acceptAt.staticCall(deliveryDraw.target,1,pub2));
  await confirmed(payerWallet.nominateAt(deliveryDraw.target,2,receivingWallet.target));
  const withKey=await confirmed(receivingWallet.acceptAt(deliveryDraw.target,2,pub2));
  const enrolledNominee=await recoverPublicMint(provider,deliveryDraw.target,2,withKey.blockNumber);
  assert.equal(await deliveryDraw.reservedKeyCommitment(2),ZeroHash);
  assert.equal(enrolledNominee.mintKey,sha256(pub2));
  assert.equal(enrolledNominee.owner,receivingWallet.target);
  t.diagnostic('Recovered both original Trench and Resident pairs with and without a mint key; a nominee may choose independently of the reservation.');
  // A deliberately unrevealed, partially reserved sale returns exactly the deposit once.
  await chain.request({method:'evm_mine',params:[release+86400]});
  await rejected(missedDraw.reveal.staticCall('0x'+beacon.signature));
  await rejected(missedDraw.connect(market).refund.staticCall(1,otherBuyer.address));
  const beforeRefund=await provider.getBalance(otherBuyer.address);
  await confirmed(missedDraw.connect(buyer).refund(1,otherBuyer.address));
  assert.equal(await provider.getBalance(otherBuyer.address),beforeRefund+price);
  assert.equal(await missedDraw.proceeds(),0n);
  assert.equal(await missedDraw.refunded(1),true);
  await rejected(missedDraw.connect(buyer).refund.staticCall(1,otherBuyer.address));
  await rejected(missedDraw.mint.staticCall(1));
  await rejected(pair.connect(buyer).refund.staticCall(1,buyer.address));
});
