// Test-only publication of a local field receipt and its two-witness checkpoint.
// The caller supplies the live in-process chain and already verified field result.
import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {ContractFactory,TypedDataEncoder,Wallet,keccak256,sha256,toUtf8Bytes,toUtf8String,verifyTypedData} from 'ethers';
import {verifyTarget} from '../../../nft/scripts/audit-target.mjs';
import {registry,registryCode} from '../../../nft/scripts/registry.mjs';
import {deployArguments} from '../../../nft/scripts/specimen.mjs';
import {prepareTextWinner,sponsorshipVerifier,textWinnerTypes} from '../../../nft/scripts/settled-winner.mjs';
import {renderRecipe} from '../../web/press-versions.mjs';

export async function exportSponsoredReplay({directory,rpc,provider,pins,final}) {
  const {artifacts,manifest}=verifyTarget();
  const record=final.record;
  assert.equal(record.schema,'trenches/press-result/4');
  assert.equal(record.winners.length,1);
  await rpc.request({method:'evm_setAccountCode',params:[registry,registryCode]});
  const owner=await provider.getSigner(0);
  const accounts=Object.values(rpc.getInitialAccounts());
  const witnesses=[2,3].map(index=>new Wallet(accounts[index].secretKey))
    .sort((a,b)=>a.address.toLowerCase().localeCompare(b.address.toLowerCase()));
  async function deploy(name,args=[]) {
    const a=artifacts[name],f=new ContractFactory(a.abi,a.evm.bytecode.object,owner);
    const c=await f.deploy(...args);await c.waitForDeployment();return c;
  }
  const council=await deploy('FieldWitnesses',[witnesses.map(w=>w.address),2]);
  const press=await deploy('RecipePressV2');
  const pair=await deploy('StrataTextPair',[...deployArguments(),press.target,council.target]);
  await (await pair.openCut()).wait();
  const prepared=await prepareTextWinner(pair,final,sponsorshipVerifier(provider,pins,final));
  const {domain,winner,ruleHash,brief,rule,recipe}=prepared;
  const message={result:winner,ruleHash};
  const digest=TypedDataEncoder.hash(domain,textWinnerTypes,message);
  assert.equal(await pair.textDigest(winner,ruleHash),digest);
  assert.equal(winner.receiptHash,final.receiptSha256);
  assert.equal(winner.sponsorHash,sha256(toUtf8Bytes(JSON.stringify(record.sponsorship))));
  const approvals=await Promise.all(witnesses.map(async signer=>{
    const signature=await signer.signTypedData(domain,textWinnerTypes,message);
    assert.equal(verifyTypedData(domain,textWinnerTypes,message,signature),signer.address);
    return {signer:signer.address,signature};
  }));
  await assert.rejects(pair.checkpointText.staticCall(winner,recipe,{brief,rule},approvals.slice(0,1),'0x'));
  const mined=await (await pair.checkpointText(winner,recipe,{brief,rule},approvals,'0x')).wait();
  const logs=mined.logs.map(log=>{try{return pair.interface.parseLog(log)}catch{return null}});
  const stratum=logs.find(log=>log?.name==='Stratum')?.args;
  const instructions=logs.find(log=>log?.name==='InstructionsWitnessed')?.args;
  assert.equal(stratum.winner.receiptHash,final.receiptSha256);
  assert.equal(stratum.winner.sponsorHash,winner.sponsorHash);
  assert.deepEqual([...instructions.approvingWitnesses],approvals.map(a=>a.signer));
  const tokenId=1,version=Number(stratum.version);
  const storedRecipe=await pair.recipeOf(tokenId,version);
  const texts=await pair.instructionsOf(tokenId,version);
  const svg=toUtf8String(await pair.section(tokenId,version));
  assert.equal(storedRecipe,recipe);
  assert.deepEqual([...texts],[record.brief,record.rule]);
  assert.equal(svg,renderRecipe(recipe));
  const svgSha256=sha256(toUtf8Bytes(svg));
  const entry=record.entries.find(e=>e.seat===record.winners[0]);assert.equal(svgSha256,entry.svgSha256);
  assert.equal(await pair.matrixHead(tokenId),stratum.commitment);
  const page=await provider.getCode(stratum.page,mined.blockNumber);
  const supplyReceipt=await provider.getTransactionReceipt(record.sponsorship.transactionHash);
  const bids=await provider.getLogs({address:pins.contract,fromBlock:0,toBlock:supplyReceipt.blockNumber,
    topics:[keccak256(toUtf8Bytes('BriefBid(uint256,address,uint8,uint256)'))]});
  const auctionTopic=BigInt(record.sponsorship.auctionRound);
  const winningBid=bids.find(b=>BigInt(b.topics[1])===auctionTopic);
  assert.ok(winningBid);
  const evidence={schema:'trenches/sponsored-checkpoint-replay/1',network:'Local Ganache',chainId:String(domain.chainId),
    guestBallot:'Automated fixture using the same guest ballot endpoint as a visitor.',
    supply:{bidTransaction:winningBid.transactionHash,settlementTransaction:supplyReceipt.hash,blockNumber:supplyReceipt.blockNumber,
      blockHash:supplyReceipt.blockHash,logIndex:record.sponsorship.logIndex,codeHash:pins.codeHash,confirmations:pins.confirmations},
    field:{receiptSha256:final.receiptSha256,roundId:record.id,fieldRound:record.fieldRound,
      winningSeat:entry.seat,role:entry.role,editionId:entry.editionId,svgSha256},
    checkpoint:{domain,types:textWinnerTypes,message,digest,threshold:Number(await council.threshold()),approvals,
      council:council.target,press:press.target,pair:pair.target,tokenId,version,submittedBy:mined.from,transactionHash:mined.hash,
      blockNumber:mined.blockNumber,blockHash:mined.blockHash,gasUsed:String(mined.gasUsed),
      previous:winner.previous,commitment:stratum.commitment,page:stratum.page,pageBytes:(page.length-2)/2,
      pageCodeHash:keccak256(page),recipe:storedRecipe,recipeHash:sha256(storedRecipe),brief:texts[0],rule:texts[1],svgSha256,
      fieldAuditTarget:sha256(toUtf8Bytes(JSON.stringify(manifest)))}};
  const json=data=>JSON.stringify(data,(_,v)=>typeof v==='bigint'?v.toString():v,2)+'\n';
  await mkdir(directory,{recursive:true});
  await writeFile(join(directory,'sponsored-round-v4.json'),json(final));
  await writeFile(join(directory,'sponsored-checkpoint-v4.json'),json(evidence));
}
