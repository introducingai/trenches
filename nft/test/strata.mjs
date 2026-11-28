import assert from 'node:assert/strict';
import test from 'node:test';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {AbiCoder,BrowserProvider,ContractFactory,TypedDataEncoder,Wallet,ZeroAddress,ZeroHash,
  id,keccak256,sha256,toUtf8Bytes,toUtf8String} from 'ethers';
import ganache from 'ganache';
import {compile} from '../scripts/compile.mjs';
import {deployArguments} from '../scripts/specimen.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {prepareStrataWinner,strataTypes,creditTypes,verifiedWinnerV2,verifiedWinner} from '../scripts/settled-winner.mjs';
import {localPress,pressRequest} from '../../field/server/press.mjs';
import {originalBriefs,originalGameRound,renderRecipe} from '../../field/web/press-versions.mjs';

const encode=x=>sha256(toUtf8Bytes(x));
const order=(a,b)=>a.toLowerCase().localeCompare(b.toLowerCase());
const sorted=wallets=>wallets.map(w=>w.address).sort(order);
async function approvals(wallets,domain,types,value){
  const result=await Promise.all(wallets.map(async w=>({signer:w.address,signature:await w.signTypedData(domain,types,value)})));
  return result.sort((a,b)=>order(a.signer,b.signer));
}

test('archived v2 blind ballots remain replayable strata, with distinct witnesses, maker, owner and runner',async t=>{
  const sql=new DatabaseSync(':memory:');t.after(()=>sql.close());const db=localPress(sql);
  async function post(path,data){
    const response=await pressRequest(new Request('http://field.local/api/press/'+path,{method:'POST',body:JSON.stringify(data)}),db);
    assert.equal(response.status,path==='start'?201:200);return response.json();
  }
  const a=JSON.parse(readFileSync(new URL('fixtures/field-round-v2.json',import.meta.url)));
  assert.equal(a.receiptSha256,'0xde1e721ff05ba1911ace96672fce0b3c39663bcd3def0ee9f27486338178cfba');
  await verifiedWinnerV2(a);
  // Issue an old-format SQLite room using the frozen generator, then route its
  // real guest ballot through the current API, which issues newer games today.
  await pressRequest(new Request('http://field.local/api/press/results/'+a.record.id),db);
  let b;
  for(let seed=1;seed<=50;seed++){
    const room=originalGameRound(2,{brief:originalBriefs[1],seed});
    const id=crypto.randomUUID(),key=crypto.randomUUID();
    sql.prepare('INSERT INTO press_games(seq,id,capability,opened,round) VALUES(?,?,?,?,?)')
      .run(a.record.fieldRound+seed,id,encode(key),Date.now(),JSON.stringify(room));
    const result=await post('vote',{id,key,picks:['B','C','A']});
    assert.equal(result.record.schema,'trenches/press-result/2');
    if(result.record.winners.length===1){b=result;break;}
    await assert.rejects(verifiedWinnerV2(result),/Joint/);
  }
  assert.ok(b,'one unique winner within fifty legacy rooms');
  const archivedV1=JSON.parse(readFileSync(new URL('fixtures/field-round-1.json',import.meta.url)));
  assert.throws(()=>verifiedWinner(a)); await assert.rejects(verifiedWinnerV2(archivedV1));
  const changed=structuredClone(a);
  changed.record.maker='human';changed.receiptSha256=encode(JSON.stringify(changed.record));
  await assert.rejects(verifiedWinnerV2(changed),/authorship/);
  const sp=structuredClone(a);
  sp.record.sponsorship={schema:'trenches/supply-settlement/1',pressRoundId:a.record.id,brief:a.record.brief};
  sp.receiptSha256=encode(JSON.stringify(sp.record));
  await assert.rejects(verifiedWinnerV2(sp),/independent chain evidence/);
  await assert.rejects(verifiedWinnerV2(sp,async()=>false),/Invalid sponsor/);

  const arts=compile(),chain=ganache.provider({logging:{quiet:true},chain:{chainId:31337},wallet:{deterministic:true},miner:{timestampIncrement:1}});
  t.after(()=>chain.disconnect());
  await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
  const [owner,runner,buyer]=await Promise.all([0,1,2].map(i=>rpc.getSigner(i)));
  const wallets=Array.from({length:4},()=>Wallet.createRandom()),maker=Wallet.createRandom();
  const metrics={};
  async function deploy(name,args){
    const art=arts[name],f=new ContractFactory(art.abi,art.evm.bytecode.object,owner);
    const req=await f.getDeployTransaction(...args);
    assert.ok((req.data.length-2)/2<=49152);
    const c=await f.deploy(...args);
    metrics[name]={deployGas:String((await c.deploymentTransaction().wait()).gasUsed),runtime:(await rpc.getCode(await c.getAddress())).slice(2).length/2};
    assert.ok(metrics[name].runtime<=24576);
    return c;
  }
  const council=await deploy('FieldWitnesses',[sorted(wallets.slice(0,3)),2]);
  const press=await deploy('RecipePressV2',[]);
  const pair=await deploy('StrataPair',[...deployArguments(),await press.getAddress(),await council.getAddress()]);
  await (await pair.openCut()).wait();
  assert.equal(await pair.supportsInterface(id('instructionsOf(uint256,uint256)').slice(0,10)),false);
  const holder=await owner.getAddress(),payer=await runner.getAddress(),newHolder=await buyer.getAddress();
  const first=await prepareStrataWinner(pair,a),{winner:w,recipe,domain}=first;
  assert.equal(w.briefHash,encode(a.record.brief));assert.equal(w.sponsorHash,ZeroHash);
  assert.equal(w.roundId,'0x'+a.record.id.replaceAll('-',''));
  assert.equal(w.maker,ZeroAddress);assert.equal(w.makerKind,0);
  const sign=(value,withWallets=wallets.slice(0,2))=>approvals(withWallets,domain,strataTypes,value);
  const sig=await sign(w);
  const witnessDigest=TypedDataEncoder.hash(domain,strataTypes,w);
  assert.equal(await pair.winnerDigest(w),witnessDigest);
  assert.equal(await pair.head(),w.previous);
  const runPair=pair.connect(runner);
  const deadline=(await rpc.getBlock('latest')).timestamp+1800;
  const grant={runner:payer,expires:deadline,firstRound:w.fieldRound,lastRound:b.record.fieldRound+5,remaining:3};
  await assert.rejects(runPair.checkpoint.staticCall(w,recipe,sig,'0x'));
  await (await pair.permitRunner(grant)).wait();
  for(const bad of [sig.slice(0,1),[sig[0],sig[0]],[...sig].reverse()])await assert.rejects(runPair.checkpoint.staticCall(w,recipe,bad,'0x'));
  for(const bad of [{...w,briefHash:encode('a different prompt')},{...w,roundId:'0x'+'44'.repeat(16)},{...w,sponsorHash:encode('fictitious patron')}])
    await assert.rejects(runPair.checkpoint.staticCall(bad,recipe,sig,'0x'));
  await assert.rejects(runPair.checkpoint.staticCall({...w,maker:maker.address},recipe,await sign({...w,maker:maker.address}),'0x'));
  const receipt=await (await runPair.checkpoint(w,recipe,sig,'0x')).wait();
  const log=receipt.logs.map(l=>{try{return pair.interface.parseLog(l);}catch{return null;}}).find(x=>x?.name==='Stratum').args;
  assert.equal(log.roundId,w.roundId);assert.equal(log.winner.briefHash,w.briefHash);assert.equal(log.winner.sponsorHash,ZeroHash);
  assert.equal(log.authorizedBy,holder);assert.equal(log.postedBy,payer);assert.equal(log.winner.maker,ZeroAddress);
  const raw=await rpc.getCode(log.page);
  assert.equal((raw.length-2)/2,159+(recipe.length-2)/2);assert.ok(raw.endsWith(recipe.slice(2)));
  const commit=keccak256(AbiCoder.defaultAbiCoder().encode(['bytes32','uint256','bytes32','address','address','bytes32','bytes32'],
    [w.previous,1,witnessDigest,holder,payer,await pair.pressHash(),await pair.rightsHash()]));
  assert.equal(commit,await pair.matrixHead(1));assert.equal(commit,log.commitment);
  assert.deepEqual([...(await pair.stratum(1,1))],[w.previous,commit,ZeroAddress,holder,BigInt(w.fieldRound),w.recipeHash]);
  assert.deepEqual([...(await pair.creatorOf(1,1))],[BigInt(w.originEdition),BigInt(w.role),0n,ZeroAddress]);
  const historical=await pair.transition(1,1);
  assert.equal(historical.digest,witnessDigest);assert.equal(historical.evidence,w.receiptHash);assert.equal(historical.nonce,w.nonce);
  const output=toUtf8String(await pair.section(1,1));
  assert.equal(output,renderRecipe(recipe));assert.equal(output,toUtf8String(await pair.render(1,1)));
  const metadata=JSON.parse(Buffer.from((await pair.tokenURI(1)).split(',')[1],'base64'));
  assert.equal(metadata.properties.profile,'csc-trenches/strata/2');
  assert.equal(Buffer.from(metadata.image.split(',')[1],'base64').toString(),output);
  assert.equal(await pair.roundIdAt(1,1),w.roundId);assert.equal(await pair.recipeOf(1,1),recipe);
  metrics.checkpoint={gas:String(receipt.gasUsed),recipeBytes:(recipe.length-2)/2,pageRuntimeBytes:(raw.length-2)/2,
    tokenURIGas:String(await pair.tokenURI.estimateGas(1)),sectionGas:String(await pair.section.estimateGas(1,1))};
  const pre=await prepareStrataWinner(pair,b),preSig=await sign(pre.winner);
  await (await pair.transferFrom(holder,newHolder,1)).wait();
  assert.equal((await pair.grant()).runner,ZeroAddress);
  assert.equal(toUtf8String(await pair.section(1,1)),output);
  const buyerPair=pair.connect(buyer);
  await assert.rejects(buyerPair.checkpoint.staticCall(pre.winner,pre.recipe,preSig,'0x'));
  const second=await prepareStrataWinner(pair,b),secondSig=await sign(second.winner);
  const next=sorted([wallets[1],wallets[2],wallets[3]]);
  const rotation={epoch:1,roster:keccak256(AbiCoder.defaultAbiCoder().encode(['address[]'],[next])),threshold:2,deadline};
  const rtypes={Rotate:[{name:'epoch',type:'uint64'},{name:'roster',type:'bytes32'},{name:'threshold',type:'uint8'},{name:'deadline',type:'uint64'}]};
  const rdomain={name:'Strata Field Witnesses',version:'2',chainId:31337,verifyingContract:await council.getAddress()};
  const rotSig=await approvals(wallets.slice(0,2),rdomain,rtypes,rotation);
  await assert.rejects(council.rotate.staticCall(next,1,deadline,rotSig));
  await assert.rejects(council.rotate.staticCall(next,2,deadline,rotSig.slice(0,1)));
  await (await council.rotate(next,2,deadline,rotSig)).wait();
  await assert.rejects(council.rotate.staticCall(next,2,deadline,rotSig));
  await assert.rejects(buyerPair.checkpoint.staticCall(second.winner,second.recipe,secondSig,'0x'));
  const fresh=await prepareStrataWinner(pair,b);
  await assert.rejects(buyerPair.checkpoint.staticCall(fresh.winner,fresh.recipe,await sign(fresh.winner),'0x'));
  const active=wallets.slice(1,3);
  await (await buyerPair.checkpoint(fresh.winner,fresh.recipe,await sign(fresh.winner,active),'0x')).wait();
  const [epoch,nonce,previous]=await pair.checkpointContext();
  const duplicate={...w,epoch,nonce,previous,fieldRound:b.record.fieldRound+1};
  await assert.rejects(buyerPair.checkpoint.staticCall(duplicate,recipe,await sign(duplicate,active),'0x'));
  // Separate human-authored protocol fixture. No visitor vote becomes an author.
  const human={...duplicate,roundId:'0x00000000000040008000000000000001',briefHash:encode('A human overprint'),
    receiptHash:encode('Human fixture with independent creator consent'),makerKind:1,maker:maker.address,originEdition:0,role:255};
  const hsig=await sign(human,active), hd=TypedDataEncoder.hash(domain,strataTypes,human);
  await assert.rejects(buyerPair.checkpoint.staticCall(human,recipe,hsig,'0x'));
  await assert.rejects(buyerPair.checkpoint.staticCall(human,recipe,hsig,hsig[0].signature));
  const consent=await maker.signTypedData(domain,creditTypes,{winnerDigest:hd});
  await (await buyerPair.checkpoint(human,recipe,hsig,consent)).wait();
  assert.deepEqual([...(await pair.creatorOf(1,3))],[0n,255n,1n,maker.address]);
  assert.deepEqual([...(await pair.stratum(1,3))].slice(2,4),[maker.address,newHolder]);
  assert.equal(await pair.strataCount(1),4n);
  assert.equal(toUtf8String(await pair.section(1,1)),output);
  assert.equal(await pair.section(1,0),await pair.render(1,0));
  console.log('Strata local EVM measurements',JSON.stringify(metrics));
});
