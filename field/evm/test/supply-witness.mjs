import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {tmpdir} from 'node:os';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import ganache from 'ganache';
import solc from 'solc';
import {BrowserProvider,ContractFactory,keccak256,TypedDataEncoder,Wallet,recoverAddress,ZeroHash} from 'ethers';
import {ingestPage} from '../watch-supply.mjs';
import {supplyWitness} from '../supply-witness.mjs';
import {supplyWeek} from '../supply-week.mjs';
import {verifySponsoredResult} from '../sponsored-result.mjs';
import {localSponsors} from '../../server/sponsor.mjs';
import {originalResult} from '../../web/press-versions.mjs';
import {prompts} from '../../web/commission-briefs.mjs';

function compile() {
  const source=readFileSync(new URL('../SupplyStudy.sol',import.meta.url),'utf8');
  const request={language:'Solidity',sources:{'SupplyStudy.sol':{content:source}},settings:{
    viaIR:true,optimizer:{enabled:true,runs:200},evmVersion:'shanghai',
    outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}
  }};
  const output=JSON.parse(solc.compile(JSON.stringify(request),{import:p=>({
    contents:readFileSync(new URL('../node_modules/'+p,import.meta.url),'utf8')
  })}));
  assert.deepEqual((output.errors??[]).filter(e=>e.severity==='error'),[]);
  return output.contracts['SupplyStudy.sol'].SupplyStudy;
}
test('two actual settled auctions sponsor one played and one abandoned round, exactly once',async t=>{
  const exportDirectory=process.env.TRENCHES_EXPORT_SPONSORED_REPLAY;
  const fixtureClock=exportDirectory?{time:new Date('2026-11-28T00:00:00Z')}:{};
  const rpc=ganache.provider({...(exportDirectory?{miner:{timestampIncrement:1}}:{}),logging:{quiet:true},wallet:{deterministic:true},chain:{chainId:31337,hardfork:'shanghai',...fixtureClock}});
  const provider=new BrowserProvider(rpc,undefined,{cacheTimeout:-1});
  provider.pollingInterval=10;
  t.after(async()=>{provider.destroy();await rpc.disconnect();});
  const compiled=compile(),patron=await provider.getSigner(1);
  const c=await new ContractFactory(compiled.abi,compiled.evm.bytecode.object,patron).deploy();
  await c.waitForDeployment();
  const contract=await c.getAddress();
  const pins={chainId:'31337',contract,codeHash:keccak256(await provider.getCode(contract)),confirmations:2};
  await (await c.claimStudyCredits()).wait();
  const advance=async seconds=>{
    await rpc.request({method:'evm_increaseTime',params:[seconds]});await rpc.request({method:'evm_mine',params:[]});
  };
  async function auction(index) {
    const round=await c.openRound();
    const bid=await (await c.sponsor(index)).wait();
    await advance(901);
    await assert.rejects(supplyWitness(provider,pins,bid.hash),/one settlement/);
    const tx=await (await c.settle(round)).wait();
    await assert.rejects(supplyWitness(provider,pins,tx.hash),/confirmations/);
    await advance(1);
    const witness=await supplyWitness(provider,pins,tx.hash);
    assert.equal(witness.brief,prompts[index]);assert.equal(witness.auctionRound,round.toString());
    assert.equal(witness.amountBurned,(await c.FEE()).toString());
    assert.equal(witness.patron,(await patron.getAddress()).toLowerCase());
    return witness;
  }
  const played=await auction(2), abandoned=await auction(1);
  await assert.rejects(supplyWitness(provider,{...pins,chainId:'9'},played.transactionHash),/chain/);
  await assert.rejects(supplyWitness(provider,{...pins,codeHash:'0x'+'01'.repeat(32)},played.transactionHash),/code/);
  const watcherDb=new DatabaseSync(':memory:');
  try {
    const manifest={...pins,deploymentBlock:1};
    const first=await ingestPage(provider,watcherDb,manifest);
    assert.equal(first.settlements,2);
    assert.equal(first.caughtUp,true);
    const retry=await ingestPage(provider,watcherDb,manifest);
    assert.equal(retry.settlements,0);
    assert.equal(retry.block,first.block);
    assert.deepEqual(watcherDb.prepare('SELECT auction FROM supply_settlements ORDER BY seq').all().map(row=>row.auction),
      [played.auctionRound,abandoned.auctionRound]);
    watcherDb.exec("UPDATE supply_cursor SET hash='invalid'");
    await assert.rejects(ingestPage(provider,watcherDb,manifest),/finalized block changed/);
  } finally { watcherDb.close(); }
  const directory=mkdtempSync(join(tmpdir(),'trenches-supply-'));
  t.after(()=>rmSync(directory,{recursive:true,force:true}));
  const file=join(directory,'field.sqlite');
  let db=new DatabaseSync(file),queue=localSponsors(db);
  t.after(()=>db.close());
  queue.enqueue(played);queue.enqueue(played);
  assert.equal(queue.next().auctionRound,played.auctionRound);
  const {pressRequest,localPress}=await import('../../server/press.mjs');
  async function post(path,body,attached=true) {
    return pressRequest(new Request('http://field.local/api/press/'+path,{
      method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)
    }),Object.assign(localPress(db),attached?{sponsor:queue}:{}));
  }
  const request={brief:prompts[0],staged:true,sponsorship:{...played,patron:'0x'+'01'.repeat(20)}};
  const ordinary=await (await post('start',request,false)).json();
  assert.equal(ordinary.brief,prompts[0]);assert.equal(ordinary.sponsorship,undefined);
  const rejected={id:ordinary.id,capability:'unused',opened:Date.now(),round:JSON.stringify({
    version:2,brief:played.brief,sponsorship:{...played,pressRoundId:ordinary.id}
  })};
  assert.throws(()=>queue.open(played,rejected),/UNIQUE/);
  assert.deepEqual(queue.next(),played);
  if(exportDirectory){
    // Pin the *public* inputs of this one in-process game for byte-for-byte replay.
    // Preserve the real random capability. The store and chain are disposable.
    const uuid=crypto.randomUUID.bind(crypto);let used=false;
    t.mock.method(crypto,'randomUUID',()=>{if(used)return uuid();used=true;return '81aa7a72-0532-4fa7-a133-683e96a70f21';});
    t.mock.method(crypto,'getRandomValues',view=>{
      assert.equal(view.length,7);view.set([694012,2003<<12,1,2,174,776,212]);return view;
    });
  }
  const start=await post('start',request);
  if(exportDirectory)t.mock.restoreAll();
  assert.equal(start.status,201);
  const first=await start.json();
  assert.equal(first.brief,played.brief);
  assert.deepEqual(first.sponsorship,{...played,pressRoundId:first.id});
  assert.equal(queue.next(),null);
  assert.equal(queue.enqueue(played).pressRoundId,first.id);
  // The cross-package signer accepts a sole winner. Exercise that path even if
  // the four randomly selected prints tie under a particular guest ranking.
  assert.equal(first.phase,'draft');
  const revised=await (await post('revise',{id:first.id,key:first.key})).json();
  assert.equal(revised.phase,'revised');
  assert.deepEqual(revised.sponsorship,first.sponsorship);
  const stage=JSON.parse(db.prepare('SELECT round FROM press_games WHERE id=?').get(first.id).round);
  const seats=first.entries.map(e=>e.seat);
  const rankings=seats.flatMap(a=>seats.filter(b=>a!==b).flatMap(b=>
    seats.filter(c=>c!==a&&c!==b).map(c=>[a,b,c])));
  const picks=rankings.find(v=>originalResult(stage,v).winners.length===1);
  assert.ok(picks);
  const ballot={id:first.id,key:first.key,picks};
  const final=await (await post('vote',ballot)).json();
  assert.equal(final.record.schema,'trenches/press-result/4');assert.deepEqual(final.record.sponsorship,first.sponsorship);
  assert.equal(final.receiptSha256,'0x'+createHash('sha256').update(JSON.stringify(final.record)).digest('hex'));
  assert.equal((await (await post('vote',ballot)).json()).receiptSha256,final.receiptSha256);
  assert.deepEqual({...await supplyWitness(provider,pins,played.transactionHash),pressRoundId:first.id},final.record.sponsorship);
  assert.deepEqual(await verifySponsoredResult(provider,pins,db,final),played);
  if(process.env.TRENCHES_NFT_WITNESS_MODULE){
    const {verifiedTextWinner,sponsorshipVerifier,textWinnerTypes}=await import(pathToFileURL(process.env.TRENCHES_NFT_WITNESS_MODULE));
    const {winner}=await verifiedTextWinner(final,sponsorshipVerifier(provider,pins,final));
    const expectedHash='0x'+createHash('sha256').update(JSON.stringify(final.record.sponsorship)).digest('hex');
    assert.equal(winner.sponsorHash,expectedHash);assert.equal(winner.receiptHash,final.receiptSha256);
    const message={...winner,epoch:1,nonce:1,previous:ZeroHash};
    const ruleHash='0x'+createHash('sha256').update(final.record.rule).digest('hex');
    const typedHash=w=>TypedDataEncoder.hashStruct('StrataTextWinner',textWinnerTypes,{result:w,ruleHash});
    const signer=Wallet.createRandom(),signed=signer.signingKey.sign(typedHash(message));
    assert.equal(recoverAddress(typedHash(message),signed),signer.address);
    assert.notEqual(recoverAddress(typedHash({...message,sponsorHash:ZeroHash}),signed),signer.address);
    t.diagnostic('Cross-package single winner and signed sponsorship digest replayed.');
  }
  if(exportDirectory){
    const {exportSponsoredReplay}=await import('../fixtures/export-sponsored-replay.mjs');
    await exportSponsoredReplay({directory:exportDirectory,rpc,provider,pins,final});
  }
  const invented=structuredClone(final);
  invented.record.votes.at(-1).picks.reverse();
  invented.receiptSha256='0x'+createHash('sha256').update(JSON.stringify(invented.record)).digest('hex');
  await assert.rejects(verifySponsoredResult(provider,pins,db,invented),/did not store/);
  queue.enqueue(abandoned);
  const second=await (await post('start',request)).json();
  assert.equal(second.brief,prompts[1]);assert.equal(second.sponsorship.pressRoundId,second.id);
  db.prepare('UPDATE press_games SET opened=0 WHERE id=?').run(second.id);
  const next=await (await post('start',request)).json();
  assert.equal(next.sponsorship,undefined);assert.equal(next.brief,prompts[0]);
  db.close();db=new DatabaseSync(file);queue=localSponsors(db);
  assert.equal(queue.next(),null);
  assert.equal(queue.enqueue(abandoned).pressRoundId,second.id);
  assert.equal(db.prepare('SELECT result FROM press_games WHERE id=?').get(second.id),undefined);
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM press_games WHERE result IS NOT NULL').get().n,1);
  const cohort={firstSlot:Number(played.auctionRound),fromBlock:0,wallets:[await patron.getAddress()]};
  const report=await supplyWeek(provider,pins,db,cohort);
  assert.deepEqual([report.rosterWallets,report.activeRosterWallets,report.rosterBids,
    report.slotsSettled,report.verifiedPlayed,report.openedWithoutVerifiedResult],[1,1,2,2,1,1]);
  assert.equal(report.lastSlot-report.firstSlot+1,672);
  assert.equal(report.biddingWindow,'open');
  assert.equal(report.rosterWalletsBiddingOnMultipleDays,0);
  const outside=await supplyWeek(provider,pins,db,{...cohort,wallets:[await (await provider.getSigner(2)).getAddress()]});
  assert.deepEqual([outside.rosterBids,outside.otherBids,outside.rosterSettlements],[0,2,0]);
  await assert.rejects(supplyWeek(provider,pins,db,{...cohort,wallets:[...cohort.wallets,...cohort.wallets]}),/Duplicate/);
  await advance(7*86400);await advance(1);
  assert.equal((await supplyWeek(provider,pins,db,cohort)).biddingWindow,'closed');
});
