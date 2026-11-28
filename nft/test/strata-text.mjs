import assert from 'node:assert/strict';
import test from 'node:test';
import {execFile} from 'node:child_process';
import {createServer} from 'node:https';
import {mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {promisify} from 'node:util';
import {ContractFactory,JsonRpcProvider,TypedDataEncoder,Wallet,hexlify,id,sha256,toUtf8Bytes,toUtf8String} from 'ethers';
import ganache from 'ganache';
import {verifyTarget} from '../scripts/audit-target.mjs';
import {deployArguments} from '../scripts/specimen.mjs';
import {registry,registryCode} from '../scripts/registry.mjs';
import {creditTypes,prepareTextWinner,textWinnerTypes,verifiedWinnerV2,verifiedWinnerV3,verifiedWinnerV4,verifiedTextWinner} from '../scripts/settled-winner.mjs';
import {localPress,pressRequest} from '../../field/server/press.mjs';
import {originalBriefs,originalRules,renderRecipe} from '../../field/web/press-versions.mjs';

const exec=promisify(execFile);
const bytes=s=>hexlify(toUtf8Bytes(s));
const size=hex=>(hex.length-2)/2;
const nftRoot=fileURLToPath(new URL('../',import.meta.url));

test('v4 field, witness CLI and sold NFT preserve the exact brief, halfway rule and original print',async t=>{
  const db=new DatabaseSync(':memory:');t.after(()=>db.close());
  const store=localPress(db);
  const uri='https://field.local/api/press';
  async function post(path,body){
    const response=await pressRequest(new Request(uri+path,{method:'POST',body:JSON.stringify(body)}),store);
    assert.equal(response.status,path==='/start'?201:200);return response.json();
  }
  let final;
  for(let i=0;i<50;i++){
    const room=await post('/start',{brief:originalBriefs[i%originalBriefs.length],staged:true});
    assert.equal(room.phase,'draft');assert.equal(room.rule,undefined);
    const revised=await post('/revise',{id:room.id,key:room.key});
    assert.equal(revised.phase,'revised');assert.ok(revised.rule);
    const played=await post('/vote',{id:room.id,key:room.key,picks:['C','A','B']});
    if(played.record.winners.length===1){final=played;break;}
    await assert.rejects(verifiedWinnerV4(played),/Joint/);
  }
  assert.ok(final,'a unique winner within fifty commissions');
  const {record}=final;
  assert.equal(record.schema,'trenches/press-result/4');
  const archived=JSON.parse(await readFile(new URL('fixtures/field-round-v2.json',import.meta.url)));
  await verifiedWinnerV2(archived);
  await assert.rejects(verifiedTextWinner(archived));
  const historic=JSON.parse(await readFile(new URL('fixtures/field-round-v3.json',import.meta.url)));
  assert.equal(historic.receiptSha256,'0x28455c4d375c5508dff604e0385a26a4214db1ed4700236a59539ec42db9dfed');
  assert.deepEqual(await verifiedTextWinner(historic),await verifiedWinnerV3(historic));
  await assert.rejects(verifiedWinnerV4(historic));
  await assert.rejects(verifiedWinnerV3(final));
  const relabeled=structuredClone(historic);relabeled.record.schema=record.schema;
  relabeled.receiptSha256=sha256(bytes(JSON.stringify(relabeled.record)));
  await assert.rejects(verifiedTextWinner(relabeled),/artwork/);
  assert.ok(record.entries.every(e=>e.halfway.alternatives.length===3));
  for(const edit of [
    entry=>{entry.halfway.selected=(entry.halfway.selected+1)%3;},
    entry=>{entry.halfway.alternatives[(entry.halfway.selected+1)%3].score++;},
    entry=>{entry.halfway.alternatives.reverse();}
  ]){
    const tampered=structuredClone(final);
    edit(tampered.record.entries[0]);
    tampered.receiptSha256=sha256(bytes(JSON.stringify(tampered.record)));
    await assert.rejects(verifiedTextWinner(tampered),/artwork/);
  }
  await assert.rejects(verifiedWinnerV2(final));
  for(const [key,catalog] of [['brief',originalBriefs],['rule',originalRules]]){
    const fake=structuredClone(final);fake.record[key]=catalog.find(text=>text!==record[key]);
    fake.receiptSha256=sha256(bytes(JSON.stringify(fake.record)));
    await assert.rejects(verifiedWinnerV4(fake),/artwork|result/);
  }

  const chain=ganache.server({logging:{quiet:true},chain:{chainId:46630},wallet:{deterministic:true},miner:{timestampIncrement:1}});
  await chain.listen(0,'127.0.0.1');
  t.after(()=>chain.close());
  await chain.provider.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const localRpc='http://127.0.0.1:'+chain.address().port;
  const rpc=new JsonRpcProvider(localRpc,undefined,{cacheTimeout:-1,polling:true});rpc.pollingInterval=20;
  t.after(()=>rpc.destroy());
  const owner=await rpc.getSigner(0),holder=await owner.getAddress();
  const buyer=await rpc.getSigner(1),buyerAddress=await buyer.getAddress();
  const witnesses=[Wallet.createRandom(),Wallet.createRandom()].sort((a,b)=>a.address.toLowerCase().localeCompare(b.address.toLowerCase()));
  const {artifacts:arts,manifest}=verifyTarget();
  assert.deepEqual(manifest.deployment,['FieldWitnesses','RecipePressV2','StrataTextPair']);
  for(const name of ['StrataPair','TrenchPair','OriginalCuts','MarketPageV2'])
    assert.ok(manifest.sourceSha256['nft/contracts/'+name+'.sol']);
  assert.equal(manifest.sourceSha256['nft/contracts/PressPair.sol'],undefined);
  assert.equal(manifest.sourceSha256['nft/contracts/RecipePress.sol'],undefined);
  assert.ok(manifest.javascriptSha256['field/web/original-game-v4.mjs']);
  async function deploy(name,args=[]){
    const artifact=arts[name],factory=new ContractFactory(artifact.abi,artifact.evm.bytecode.object,owner);
    const initBytes=size((await factory.getDeployTransaction(...args)).data);
    assert.ok(initBytes<=49152,name+' init');
    const c=await factory.deploy(...args);
    const receipt=await c.deploymentTransaction().wait();
    const runtimeBytes=size(await rpc.getCode(await c.getAddress()));
    assert.ok(runtimeBytes<=24576,name+' runtime');
    return {c,deployGas:String(receipt.gasUsed),initBytes,runtimeBytes};
  }
  const {c:council}=await deploy('FieldWitnesses',[witnesses.map(w=>w.address),2]);
  const {c:press}=await deploy('RecipePressV2');
  const {c:pair,...deployment}=await deploy('StrataTextPair',[...deployArguments(),await press.getAddress(),await council.getAddress()]);
  await (await pair.openCut()).wait();
  const prior=await prepareTextWinner(pair,historic);
  const oldSigs=await Promise.all(witnesses.map(async wallet=>({signer:wallet.address,
    signature:await wallet.signTypedData(prior.domain,textWinnerTypes,{result:prior.winner,ruleHash:prior.ruleHash})})));
  await pair.checkpointText.staticCall(prior.winner,prior.recipe,{brief:prior.brief,rule:prior.rule},oldSigs,'0x');
  const first=await prepareTextWinner(pair,final);
  const {winner,recipe,brief,rule,ruleHash,domain}=first;
  assert.equal(sha256(brief),winner.briefHash);assert.equal(sha256(rule),ruleHash);
  assert.equal(await pair.supportsInterface(id('instructionsOf(uint256,uint256)').slice(0,10)),true);
  assert.equal(await pair.textDigest(winner,ruleHash),TypedDataEncoder.hash(domain,textWinnerTypes,{result:winner,ruleHash}));

  // Exercise the operator's actual HTTPS read, preparation, individual signing,
  // simulation and submission using only the in-memory SQLite field and local EVM.
  const temp=await mkdtemp(join(tmpdir(),'strata-text-'));t.after(()=>rm(temp,{recursive:true,force:true}));
  const key=join(temp,'tls.key'),cert=join(temp,'tls.pem');
  await exec('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-keyout',key,'-out',cert,
    '-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1']);
  const field=createServer({key:await readFile(key),cert:await readFile(cert)},async(req,res)=>{
    const response=await pressRequest(new Request(new URL(req.url,uri)),store);
    res.writeHead(response.status,{'Content-Type':'application/json'});res.end(await response.text());
  });
  await new Promise(resolve=>field.listen(0,'127.0.0.1',resolve));t.after(()=>new Promise(resolve=>field.close(resolve)));
  const env={...process.env,RPC_URL:localRpc,STRATA_PAIR:await pair.getAddress(),TRENCH_FIELD_ORIGIN:'https://127.0.0.1:'+field.address().port,
    NODE_EXTRA_CA_CERTS:cert,TRENCH_RUNNER_ADDRESS:holder};
  const cli=async(mode,more=[],settings={})=>(await exec(process.execPath,['scripts/strata-relay.mjs',mode,record.id,...more],
    {cwd:nftRoot,env:{...env,...settings}})).stdout.trim();
  const prepared=JSON.parse(await cli('prepare'));
  assert.equal(prepared.briefText,record.brief);assert.equal(prepared.ruleText,record.rule);
  assert.equal(prepared.message.ruleHash,ruleHash);
  const approvals=await Promise.all(witnesses.map(async w=>JSON.parse(await cli('witness',[],{FIELD_WITNESS_KEY:w.privateKey}))));
  assert.ok(approvals.every(a=>a.digest===prepared.digest));
  const file=join(temp,'approvals.json');await writeFile(file,JSON.stringify(approvals));
  assert.match(await cli('simulate',[file]),/Simulation passed/);
  await assert.rejects(pair.checkpoint.staticCall(winner,recipe,approvals,'0x'));
  await assert.rejects(pair.checkpointText.staticCall(winner,recipe,{brief:bytes(record.brief+' '),rule},approvals,'0x'),/brief commitment/);
  await assert.rejects(pair.checkpointText.staticCall(winner,recipe,{brief,rule:bytes(record.rule+' ')},approvals,'0x'),/witness signature/);
  const sent=await cli('submit',[file],{TRENCH_RUNNER_KEY:chain.provider.getInitialAccounts()[holder.toLowerCase()].secretKey});
  const tx=await rpc.getTransaction(sent.match(/0x[0-9a-f]{64}/i)[0]);
  const receipt=await tx.wait();
  const logs=receipt.logs.map(l=>{try{return pair.interface.parseLog(l);}catch{return null;}});
  const stratum=logs.find(l=>l?.name==='Stratum').args;
  const instructions=logs.find(l=>l?.name==='InstructionsWitnessed').args;
  assert.equal(instructions.version,stratum.version);assert.equal(instructions.ruleHash,ruleHash);
  assert.deepEqual([...instructions.approvingWitnesses],witnesses.map(w=>w.address));
  assert.equal(stratum.winner.epoch,1n);assert.equal(stratum.winner.receiptHash,final.receiptSha256);
  assert.equal(stratum.authorizedBy,holder);assert.equal(stratum.postedBy,holder);assert.equal(tx.from,holder);
  const input=pair.interface.parseTransaction({data:tx.data}).args;
  assert.equal(input.text.brief,brief);assert.equal(input.text.rule,rule);
  assert.deepEqual(input.approvals.map(a=>a.signature),approvals.map(a=>a.signature));
  const page=await rpc.getCode(stratum.page);
  assert.equal(size(page),161+size(brief)+size(rule)+size(recipe));assert.ok(page.endsWith(brief.slice(2)+rule.slice(2)+recipe.slice(2)));
  assert.equal(await pair.recipeOf(1,1),recipe);
  assert.deepEqual([...(await pair.instructionsOf(1,1))],[record.brief,record.rule]);
  await (await pair.transferFrom(holder,buyerAddress,1)).wait();
  assert.equal(await pair.ownerOf(1),buyerAddress);
  const sold=pair.connect(buyer);
  assert.deepEqual([...(await sold.instructionsOf(1,1))],[record.brief,record.rule]);
  assert.equal(toUtf8String(await sold.section(1,1)),renderRecipe(recipe));
  assert.equal(await sold.matrixHead(1),stratum.commitment);
  const metadata=JSON.parse(Buffer.from((await sold.tokenURI(1)).split(',')[1],'base64'));
  assert.equal(metadata.properties.profile,'csc-trenches/strata/3');
  assert.equal(Buffer.from(metadata.image.split(',')[1],'base64').toString(),renderRecipe(recipe));
  const metrics={...deployment,checkpointGas:String(receipt.gasUsed),checkpointInputBytes:size(tx.data),pageBytes:size(page),
    briefBytes:size(brief),ruleBytes:size(rule),recipeBytes:size(recipe),
    afterSale:{instructionsGas:String(await sold.instructionsOf.estimateGas(1,1)),sectionGas:String(await sold.section.estimateGas(1,1)),
      tokenURIGas:String(await sold.tokenURI.estimateGas(1))}};
  // Separate synthetic, wallet-authored stratum uses byte-limit and multibyte
  // boundaries that the finite field brief catalogue does not currently contain.
  const next=record.entries.find(e=>e.recipe!==recipe).recipe;
  const [epoch,nonce,previous]=await sold.checkpointContext();
  const maker=Wallet.createRandom(),human={...winner,fieldRound:winner.fieldRound+1,roundId:'0x00000000000040008000000000000002',
    epoch,nonce,previous,originEdition:0,role:255,makerKind:1,maker:maker.address,
    receiptHash:sha256(bytes('Independent protocol fixture for UTF-8 limits')),recipeHash:sha256(next)};
  const full='é'.repeat(96),multi='A\u0301 · 岩 · 🔥';
  const bounded={brief:bytes(full),rule:bytes(multi)};
  async function proof(text){
    const result={...human,briefHash:sha256(text.brief)},message={result,ruleHash:sha256(text.rule)};
    const sigs=await Promise.all(witnesses.map(async w=>({signer:w.address,signature:await w.signTypedData(domain,textWinnerTypes,message)})));
    const digest=TypedDataEncoder.hash(domain,textWinnerTypes,message);
    const consent=await maker.signTypedData(domain,creditTypes,{winnerDigest:digest});
    return [result,next,text,sigs,consent];
  }
  const good=await proof(bounded);
  for(const bad of ['0x',bytes(full+'a'),'0x80','0xc0af','0xe08080','0xeda080','0xf4908080','0xe282','0xe228a1']){
    await assert.rejects(sold.checkpointText.staticCall(...await proof({brief:bad,rule:bounded.rule})),/instruction length|utf8/);
    await assert.rejects(sold.checkpointText.staticCall(...await proof({brief:bounded.brief,rule:bad})),/instruction length|utf8/);
  }
  const altered=[...good];altered[2]={...bounded,rule:bytes(multi.normalize('NFC'))};
  await assert.rejects(sold.checkpointText.staticCall(...altered),/witness signature/);
  await assert.rejects(sold.checkpointText.staticCall(...good.slice(0,4),'0x'),/maker consent/);
  await (await sold.checkpointText(...good)).wait();
  assert.deepEqual([...(await sold.instructionsOf(1,2))],[full,multi]);
  assert.deepEqual([...(await sold.instructionsOf(1,1))],[record.brief,record.rule]);
  assert.equal(sha256(await sold.recipeOf(1,2)),human.recipeHash);
  await assert.rejects(sold.instructionsOf(1,0));await assert.rejects(sold.instructionsOf(1,3));
  console.log('Strata text profile local EVM',JSON.stringify(metrics));
});
