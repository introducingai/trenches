import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync} from 'node:fs';
import {BrowserProvider,ContractFactory,Wallet,toUtf8String} from 'ethers';
import ganache from 'ganache';
import {compile} from '../scripts/compile.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {prepareGenesisRecipe} from '../scripts/prepare-genesis-recipe.mjs';
import {renderRecipe} from '../../field/web/press-versions.mjs';

test('archived v3 receipt reconstructs a Genesis recipe after transfer',async t=>{
 const chain=ganache.provider({logging:{quiet:true},chain:{chainId:31337},wallet:{deterministic:true}});
 t.after(()=>chain.disconnect());
 await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
 const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
 const owner=await rpc.getSigner(0),buyer=await rpc.getSigner(1);
 const holder=await owner.getAddress(),recipient=await buyer.getAddress();
 const arts=compile();
 async function deploy(name,args=[]){
  const a=arts[name],c=await new ContractFactory(a.abi,a.evm.bytecode.object,owner).deploy(...args);
  await c.waitForDeployment();return c;
 }
 const witnesses=[Wallet.createRandom(),Wallet.createRandom()].sort((a,b)=>a.address.toLowerCase().localeCompare(b.address.toLowerCase()));
 const council=await deploy('FieldWitnesses',[witnesses.map(w=>w.address),2]);
 const press=await deploy('RecipePressV2');
 const archive=await deploy('GenesisRecipeArchive',[await council.getAddress(),await press.getAddress()]);
 for(let i=0;i<3;i++)await (await archive.openPair(holder)).wait();
 const envelope=JSON.parse(readFileSync(new URL('fixtures/field-round-v3.json',import.meta.url)));
 await assert.rejects(()=>prepareGenesisRecipe(archive,1,envelope),/Host edition/);
 const prepared=await prepareGenesisRecipe(archive,3,envelope);
 const approvals=witnesses.map(w=>({signer:w.address,signature:w.signingKey.sign(prepared.digest).serialized}));
 await assert.rejects(archive.archiveRecipe.staticCall(...prepared.args,approvals.slice(0,1)));
 await (await archive.archiveRecipe(...prepared.args,approvals)).wait();
 assert.equal(await archive.recipeCount(3),1n);
 assert.equal(await archive.recipeCount(1),0n);
 assert.equal(await archive.recipeAt(3,1),prepared.recipe);
 const context=await archive.contextAt(3,1);
 assert.equal(context.brief,prepared.context.brief);
 assert.equal(context.rule,prepared.context.rule);
 assert.equal(context.originEdition,BigInt(prepared.context.originEdition));
 const svg=toUtf8String(await archive.renderRecipeAt(3,1));
 assert.equal(svg,renderRecipe(prepared.recipe));
 const head=await archive.recipeHead(3);
 await (await archive.transferFrom(holder,recipient,3)).wait();
 assert.equal(await archive.recipeHead(3),head);
 assert.equal(toUtf8String(await archive.renderRecipeAt(3,1)),svg);
 await assert.rejects(archive.connect(buyer).archiveRecipe.staticCall(...prepared.args,approvals));
});
