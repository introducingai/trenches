import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {BrowserProvider,ContractFactory,Wallet,sha256,toUtf8String,toUtf8Bytes} from 'ethers';
import ganache from 'ganache';
import {compile} from '../scripts/compile.mjs';
import {deployArguments} from '../scripts/specimen.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {verifiedWinner,signWinner} from '../scripts/settled-winner.mjs';
import {originalBriefs,originalRound,originalRoles,originalResult} from '../../field/web/original-game.mjs';
import {renderRecipe} from '../../field/web/original-press.mjs';

test('frozen game ballot reaches the NFT, survives a sale and revokes the runner',async t=>{
 const a=JSON.parse(readFileSync(new URL('fixtures/field-round-1.json',import.meta.url),'utf8'));
 assert.equal(a.receiptSha256,'0xcd795f74317d29d45a1eb8323ffed91c549da262fbe2cdba9177946e0330254c');
 // Replay the original v1 code directly; the live field only starts v2 games now.
 function legacyRound(fieldRound){
   for(let seed=1;seed<65;seed++){
     const room=originalRound({seed,brief:originalBriefs[fieldRound-1],editionIds:[1,2,3,4]});
     const entries=room.entries.map(e=>({...e,roleIndex:originalRoles.indexOf(e.role),svgSha256:sha256(toUtf8Bytes(renderRecipe(e.recipe)))}));
     const ballot=originalResult(room,['B','C','A']);
     if(ballot.winners.length!==1)continue;
     const record={schema:'trenches/press-result/1',id:'00000000-0000-4000-8000-'+String(fieldRound).padStart(12,'0'),fieldRound,hostEdition:3,
       seed,editionIds:room.editionIds,brief:room.brief,rule:room.rule,motif:room.motif,entries,...ballot};
     return {record,receiptSha256:sha256(toUtf8Bytes(JSON.stringify(record)))};
   }
   throw Error('No unique winner in legacy fixture series');
 }
 const b=legacyRound(2),c=legacyRound(3);
 const compiled=compile(),chain=ganache.provider({logging:{quiet:true},chain:{chainId:31337},wallet:{deterministic:true},miner:{timestampIncrement:1}});
 t.after(()=>chain.disconnect());await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
 const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
 const [owner,runner,buyer]=await Promise.all([0,1,2].map(i=>rpc.getSigner(i)));
 const attester=Wallet.createRandom();
 const deploy=async(name,args)=>{const contract=compiled[name],f=new ContractFactory(contract.abi,contract.evm.bytecode.object,owner);
   assert.ok(((await f.getDeployTransaction(...args)).data.length-2)/2<=49152,'init size '+name);
   const deployed=await f.deploy(...args);return deployed.waitForDeployment();};
 const press=await deploy('RecipePress',[]),pair=await deploy('PressPair',[...deployArguments(),await press.getAddress(),attester.address]);
 await (await pair.openCut()).wait();
 const signed=async r=>{const {winner,recipe,signature}=await signWinner(pair,r,attester);return [winner,recipe,signature];};
 const first=await signed(a),second=await signed(b),third=await signed(c);
 const runnerPair=pair.connect(runner),run=async(args)=>{await (await runnerPair.checkpoint(...args)).wait();};
 const latest=(await rpc.getBlock('latest')).timestamp;
 const terms={runner:await runner.getAddress(),expires:latest+3600,firstRound:a.record.fieldRound,lastRound:c.record.fieldRound,remaining:1};
 await assert.rejects(runnerPair.checkpoint.staticCall(...first));
 await (await pair.permitRunner(terms)).wait();
 await assert.rejects(runnerPair.checkpoint.staticCall({...first[0],originEdition:100},first[1],first[2]));
 await assert.rejects(runnerPair.checkpoint.staticCall(first[0],second[1],first[2]));
 await run(first);
 assert.equal((await pair.grant()).remaining,0n);
 await assert.rejects(runnerPair.checkpoint.staticCall(...second));
 const art=r=>r.record.entries.find(p=>p.seat===r.record.winners[0]);
 const assertImage=async(r,version)=>{
   const winner=art(r),svg=toUtf8String(await pair.render(1,version));
   assert.equal(svg,renderRecipe(winner.recipe));assert.equal(sha256(toUtf8Bytes(svg)),winner.svgSha256);
   const plate=await pair.plate(version);assert.equal(plate.recipe,winner.recipe);assert.equal(plate.originEdition,BigInt(winner.editionId));
   const metadata=JSON.parse(Buffer.from((await pair.tokenURI(1)).split(',')[1],'base64'));assert.equal(Buffer.from(metadata.image.split(',')[1],'base64').toString(),svg);
 };
 await assertImage(a,1);
 await (await pair.permitRunner({...terms,remaining:3})).wait();
 await (await pair.revokeRunner()).wait();await assert.rejects(runnerPair.checkpoint.staticCall(...second));
 await (await pair.permitRunner({...terms,remaining:3})).wait();
 await (await pair.transferFrom(await owner.getAddress(),await buyer.getAddress(),1)).wait();
 await assert.rejects(runnerPair.checkpoint.staticCall(...second));await assert.rejects(pair.checkpoint.staticCall(...second));
 await (await pair.connect(buyer).permitRunner({...terms,firstRound:b.record.fieldRound,lastRound:b.record.fieldRound,remaining:2})).wait();
 await assert.rejects(runnerPair.checkpoint.staticCall(...third));await run(second);await assertImage(b,2);
 assert.equal(toUtf8String(await pair.render(1,1)),renderRecipe(art(a).recipe));
 assert.equal(await pair.stateCount(1),3n);await assert.rejects(runnerPair.checkpoint.staticCall(...second));
 await (await pair.connect(buyer).permitRunner({...terms,remaining:2})).wait();
 await chain.request({method:'evm_increaseTime',params:[3601]});await chain.request({method:'evm_mine',params:[]});
 await assert.rejects(runnerPair.checkpoint.staticCall(...third));
 const changed=structuredClone(a);changed.record.entries[0].recipe='0xffff';
 assert.throws(()=>verifiedWinner(changed));
 console.log('Verified two game-to-contract checkpoints. First winner:',art(a).role,first[1].length/2-1,'recipe bytes.');
});
