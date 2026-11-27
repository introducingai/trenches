import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import solc from 'solc';
import ganache from 'ganache';
import {AbiCoder,BrowserProvider,Contract,ContractFactory,Wallet,TypedDataEncoder,id,keccak256} from 'ethers';
import {catalogueParts,record,residentPlate,trenchPlate} from '../../web/pair-profile.mjs';
const sources=Object.fromEntries(['PairPress','PairRenderer','SupplyStudy'].map(n=>[n+'.sol',{content:fs.readFileSync(n+'.sol','utf8')}]));
sources['RejectResident.sol']={content:`pragma solidity 0.8.30;
interface IPress { function mintPair() external; }
contract RejectResident {
 address press; function draw(address p) external { press=p; IPress(p).mintPair(); }
 function onERC721Received(address,address,uint256,bytes calldata) external view returns(bytes4) {
   require(msg.sender==press,"second item declined"); return this.onERC721Received.selector;
 }
}`};
const input={language:'Solidity',sources,settings:{viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object','evm.deployedBytecode.object']}}}};
const compiled=JSON.parse(solc.compile(JSON.stringify(input),{import:p=>({contents:fs.readFileSync('node_modules/'+p,'utf8')})}));
assert.deepEqual((compiled.errors??[]).filter(e=>e.severity==='error').map(e=>e.formattedMessage),[]);
const uri=async(c,i)=>{
  const raw=await c.tokenURI(i);assert.ok(raw.startsWith('data:application/json;base64,'));
  return JSON.parse(Buffer.from(raw.split(',')[1],'base64').toString());
};
const stat=(meta,k)=>meta.attributes.find(a=>a.trait_type===k).value;
const abi=AbiCoder.defaultAbiCoder();
const types={Hang:[
  ['trench','uint256'],['resident','uint256'],['previous','bytes32'],['nonce','uint256'],
  ['deadline','uint256'],['cells','bytes8'],['ink','uint8']
].map(([name,type])=>({name,type}))};
test('CSC Trenches local EVM profile',async t=>{
 const rpc=ganache.provider({logging:{quiet:true},wallet:{deterministic:true},chain:{chainId:31337,hardfork:'shanghai'}});
 t.after(()=>rpc.disconnect());
 const provider=new BrowserProvider(rpc);provider.pollingInterval=15;
 const [alice,bob,guest]=await Promise.all([0,1,2].map(i=>provider.getSigner(i)));
 const walletA=new Wallet(Object.values(rpc.getInitialAccounts())[0].secretKey);
 const walletB=new Wallet(Object.values(rpc.getInitialAccounts())[1].secretKey);
 async function deploy(file,name,args=[]){
   const a=compiled.contracts[file+'.sol'][name];assert.ok(a.evm.deployedBytecode.object.length/2<=24576);
   const c=await new ContractFactory(a.abi,a.evm.bytecode.object,alice).deploy(...args);await c.waitForDeployment();return c;
 }
 const rights=id('Trenches local study rights fixture'),p=await deploy('PairPress','PairPress',[4,id('public test seed'),rights]);
 const r=new Contract(await p.residents(),compiled.contracts['PairPress.sol'].Residents.abi,alice);
 const pAddr=await p.getAddress(),a=await alice.getAddress(),b=await bob.getAddress();
 const ok=async tx=>(await tx).wait();
 const decline=await deploy('RejectResident','RejectResident');
 let regGas=0n,mintGas=0n;const pairs=[];
 await t.test('catalogue seals both collections with the actual self-contained plates',async()=>{
   await assert.rejects(p.mintPair.staticCall());
   for(const who of [false,true])for(let i=1;i<=4;i++){
     const parts=catalogueParts((who?residentPlate:trenchPlate)(i));
     const receipt=await ok(p.register(who,i,...parts));regGas+=receipt.gasUsed;
   }
   await assert.rejects(p.register.staticCall(false,1,'x','y'));
   await assert.rejects(r.tokenURI(5));await assert.rejects(r.locked(1));
 });
 await t.test('second receiver refusal rolls both NFTs and the draw back',async()=>{
   await assert.rejects(ok(decline.draw(pAddr,{gasLimit:1800000})));
   assert.equal(await p.totalMinted(),0n);assert.equal(await p.balanceOf(decline.target),0n);assert.equal(await r.balanceOf(decline.target),0n);
 });
 await t.test('draws without replacement, links both origins and returns both exact SVGs in tokenURI',async()=>{
   const all=[new Set(),new Set()];
   for(let n=0;n<4;n++){
     const receipt=await ok(p.mintPair());mintGas+=receipt.gasUsed;
     const event=receipt.logs.map(l=>{try{return p.interface.parseLog(l);}catch{return null;}}).find(e=>e?.name==='PairIssued');
     const trench=Number(event.args.trench),resident=Number(event.args.resident);
     pairs.push({trench,resident});all[0].add(trench);all[1].add(resident);
     for(const [c,key,partner,plate] of [[p,trench,resident,trenchPlate(trench)],[r,resident,trench,residentPlate(resident)]]){
       const meta=await uri(c,key);
       assert.equal(meta.image,record(plate).image);assert.deepEqual(meta.properties,plate.properties);
       assert.deepEqual(meta.attributes.slice(0,-2),plate.attributes);assert.equal(meta.origin_partner,partner);
       assert.equal(await c.ownerOf(key),a);assert.equal(await c.originPartner(key),BigInt(partner));
       assert.equal(await c.supportsInterface('0x49064906'),true);
       assert.equal(await c.supportsInterface('0x80ac58cd'),true);
     }
     assert.ok(receipt.logs.some(l=>l.address===r.target&&l.topics[0]===id('Locked(uint256)')));
   }
   assert.equal(all[0].size,4);assert.equal(all[1].size,4);await assert.rejects(p.mintPair.staticCall());
   assert.ok(pairs.some(x=>x.trench!==x.resident));assert.ok(await r.supportsInterface('0xb45a3c0e'));
   assert.equal(await r.locked(pairs[0].resident),true);
   t.diagnostic('4 pairs · average catalogue gas/pair '+regGas/4n+' · average mint gas/pair '+mintGas/4n);
 });
 const [{trench,resident}]=pairs;
 const birth=await p.births(trench);
 await t.test('a secondary buyer can invite a resident, without acquiring the character',async()=>{
   await ok(r.approve(b,resident));await ok(r.setApprovalForAll(b,true));
   for(const signer of [alice,bob])for(const f of ['transferFrom(address,address,uint256)','safeTransferFrom(address,address,uint256)','safeTransferFrom(address,address,uint256,bytes)']){
     const args=f.endsWith(',bytes)')?[a,b,resident,'0x']:[a,b,resident];
     await assert.rejects(r.connect(signer)[f].staticCall(...args));
   }
   await ok(p.invite(trench,resident));await ok(p.transferFrom(a,b,trench));assert.equal(await p.invitation(trench),0n);
   await assert.rejects(p.accept.staticCall(trench,resident));await ok(p.connect(bob).invite(trench,resident));
   await assert.rejects(p.connect(bob).accept.staticCall(trench,resident));await ok(p.accept(trench,resident));
   assert.equal(stat(await uri(p,trench),'Current resident'),resident);assert.equal(stat(await uri(r,resident),'Current trench'),trench);
   await ok(p.invite(pairs[1].trench,resident));await assert.rejects(p.accept.staticCall(pairs[1].trench,resident));
 });
 await t.test('authorized wall mark replays from bytes, survives sale and cannot be applied twice',async()=>{
   const domain={name:'The Trenches Pair Study',version:'1',chainId:31337,verifyingContract:pAddr};
   const data={trench,resident,previous:birth,nonce:await p.nonces(trench),deadline:BigInt((await provider.getBlock('latest')).timestamp)+3000n,cells:'0x183c7eff7e3c1800',ink:2};
   const sig=await walletB.signTypedData(domain,types,data);
   const args=({previous,nonce,deadline,cells,ink},s)=>[trench,previous,nonce,deadline,cells,ink,s];
   await assert.rejects(p.hang.staticCall(...args(data,await walletA.signTypedData(domain,types,data))));
   await assert.rejects(p.connect(guest).hang.staticCall(...args(data,sig)));
   await assert.rejects(p.hang.staticCall(...args({...data,ink:4},sig)));
   const confirmation=await ok(p.hang(...args(data,sig)));
   assert.equal(confirmation.logs.filter(l=>l.topics[0]===id('MetadataUpdate(uint256)')).length,2);
   const receipt=await p.receipt(trench,0),digest=TypedDataEncoder.hash(domain,types,data);
   assert.equal(receipt.digest,digest);assert.equal(receipt.maker,a);assert.equal(receipt.authorizedBy,b);
   assert.equal(receipt.commitment,keccak256(abi.encode(['bytes32','uint256','bytes32','address','bytes32'],[birth,1,digest,b,rights])));
   const meta=await uri(p,trench),art=Buffer.from(meta.image.split(',')[1],'base64').toString();
   const renderer=new Contract(await p.renderer(),compiled.contracts['PairRenderer.sol'].PairRenderer.abi,alice);
   assert.equal(art,trenchPlate(trench).svg.slice(0,-6)+Buffer.from((await renderer.stamp(receipt.cells,Number(receipt.ink))).slice(2),'hex').toString()+'</svg>');
   assert.equal(stat(meta,'Wall marks'),1);assert.equal(stat(await uri(r,resident),'Marks authored'),1);
   await assert.rejects(p.hang.staticCall(...args(data,sig)));
   const old={...data,previous:receipt.commitment,nonce:await p.nonces(trench)};
   const oldSig=await walletB.signTypedData(domain,types,old);
   await ok(p.connect(bob).transferFrom(b,a,trench));assert.equal(await p.postedAt(resident),0n);
   assert.equal(await p.occupant(trench),0n);assert.equal(await p.receiptCount(trench),1n);
   assert.equal(await p.births(trench),birth);assert.equal((await uri(p,trench)).image,meta.image);
   await ok(p.transferFrom(a,b,trench));await ok(p.connect(bob).invite(trench,resident));await ok(p.accept(trench,resident));
   await assert.rejects(p.hang.staticCall(...args(old,oldSig)));
   await ok(p.vacate(trench));assert.equal(await p.occupant(trench),0n);
 });
 await t.test('a spectator can transfer study Supply and sponsor a brief, independently of NFT ownership',async()=>{
   const supply=await deploy('SupplyStudy','SupplyStudy');
   const s=supply.connect(guest),fee=await s.FEE();await ok(s.claimStudyCredits());
   await assert.rejects(s.claimStudyCredits.staticCall());await assert.rejects(s.sponsor.staticCall(3));
   await ok(s.transfer(b,fee));await ok(s.sponsor(1));await ok(supply.connect(bob).sponsor(1));
   assert.equal(await s.commissions(1),2n);assert.equal(await s.totalSupply(),fee);
   assert.equal(await p.balanceOf(await guest.getAddress()),0n);
 });
});
