// Read a confirmed auction ledger and the operator's durable field archive.
// Slot membership defines the seven-day cohort; a late settlement stays with its slot.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {Contract,Interface,JsonRpcProvider,getAddress,keccak256} from 'ethers';
import {verifySponsoredResult} from './sponsored-result.mjs';

const abi=[
  'event BriefBid(uint256 indexed round,address indexed patron,uint8 brief,uint256 amount)',
  'event BriefSettled(uint256 indexed round,address indexed patron,uint8 brief,uint256 burned)',
  'function epoch() view returns(uint256)',
  'function INTERVAL() view returns(uint256)'
];
const iface=new Interface(abi);
const duration=7*24*60*60;
const iso=seconds=>new Date(seconds*1000).toISOString();

export async function supplyWeek(provider,pins,db,cohort){
  const {firstSlot,fromBlock,wallets}=cohort;
  if(!Number.isSafeInteger(firstSlot)||firstSlot<1||!Number.isSafeInteger(fromBlock)||fromBlock<0||
    !Array.isArray(wallets)||!wallets.length)throw Error('Cohort needs a first slot, deployment block and consented wallet roster.');
  const roster=new Set(wallets.map(w=>getAddress(w).toLowerCase()));
  if(roster.size!==wallets.length)throw Error('Duplicate cohort wallet.');
  const address=getAddress(pins.contract);
  if((await provider.getNetwork()).chainId.toString()!==pins.chainId ||
    !Number.isSafeInteger(pins.confirmations)||pins.confirmations<2)throw Error('Invalid chain or confirmation policy.');
  const height=Number(BigInt(await provider.send('eth_blockNumber',[])))-pins.confirmations+1;
  if(height<fromBlock)throw Error('Deployment has insufficient confirmed history.');
  const block=await provider.getBlock(height);
  const code=await provider.getCode(address,height);
  if(code==='0x'||keccak256(code)!==pins.codeHash.toLowerCase())throw Error('Unexpected study deployment.');
  const c=new Contract(address,abi,provider);
  const [epoch,interval]=await Promise.all([c.epoch({blockTag:height}),c.INTERVAL({blockTag:height})]);
  const step=Number(interval),start=Number(epoch)+(firstSlot-1)*step;
  if(step!==900||!Number.isSafeInteger(start))throw Error('Unsupported study interval or slot.');
  // A scanner starting later could silently undercount early bids.
  const beginning=await provider.getBlock(fromBlock);
  if(!beginning || beginning.timestamp>start)throw Error('Scan from the deployment block or earlier than the cohort window.');
  const lastSlot=firstSlot+duration/step-1;
  const topics=[[iface.getEvent('BriefBid').topicHash,iface.getEvent('BriefSettled').topicHash]];
  const bidders=new Map(),winningPatrons=new Set(),activeSlots=new Set();
  const won=new Map();
  let rosterBids=0,otherBids=0,rosterSettlements=0,checkedReceipts=0,opened=0,queued=0,notImported=0;
  const hasLedger=!!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='supply_settlements'").get();
  const hasGames=!!db.prepare("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='press_games'").get();
  for(let from=fromBlock;from<=height;from+=1000){
    const logs=await provider.getLogs({address,topics,fromBlock:from,toBlock:Math.min(from+999,height)});
    for(const log of logs){
      const event=iface.parseLog(log),slot=Number(event.args.round);
      if(slot<firstSlot||slot>lastSlot)continue;
      const patron=event.args.patron.toLowerCase();
      if(event.name==='BriefBid'){
        activeSlots.add(slot);
        if(!roster.has(patron)){otherBids++;continue;}
        rosterBids++;
        if(!bidders.has(patron))bidders.set(patron,new Set());
        bidders.get(patron).add(Math.floor((slot-firstSlot)*step/86400));
      }else{
        if(won.has(slot))throw Error('More than one settlement for one slot.');
        won.set(slot,{tx:log.transactionHash,patron});
      }
    }
  }
  for(const [slot,{tx,patron}] of won){
    if(!roster.has(patron))continue;
    rosterSettlements++;winningPatrons.add(patron);
    const row=hasLedger && db.prepare('SELECT tx,game FROM supply_settlements WHERE chain=? AND deployment=? AND auction=?')
      .get(pins.chainId,address.toLowerCase(),String(slot));
    if(!row){notImported++;continue;}
    if(row.tx.toLowerCase()!==tx.toLowerCase())throw Error('Local settlement differs from confirmed chain.');
    if(!row.game){queued++;continue;}
    const game=hasGames && db.prepare('SELECT result FROM press_games WHERE id=?').get(row.game);
    if(!game?.result){opened++;continue;}
    await verifySponsoredResult(provider,pins,db,JSON.parse(game.result));checkedReceipts++;
  }
  const canonical=await provider.send('eth_getBlockByNumber',['0x'+height.toString(16),false]);
  if(canonical?.hash?.toLowerCase()!==block.hash.toLowerCase())throw Error('Confirmed audit block changed; rerun.');
  return {schema:'trenches/supply-week/1',start:iso(start),end:iso(start+duration),firstSlot,lastSlot,
    chain:pins.chainId,contract:address,confirmedBlock:height,confirmedHash:block.hash,asOf:iso(block.timestamp),
    biddingWindow:block.timestamp<start?'upcoming':block.timestamp<start+duration?'open':'closed',
    rosterWallets:roster.size,activeRosterWallets:bidders.size,rosterWalletsBiddingOnMultipleDays:
      [...bidders.values()].filter(days=>days.size>=2).length,rosterBids,otherBids,slotsWithBids:activeSlots.size,
    slotsSettled:won.size,slotsAwaitingSettlement:activeSlots.size-won.size,rosterSettlements,
    distinctRosterWinners:winningPatrons.size,notImported,queued,openedWithoutVerifiedResult:opened,
    verifiedPlayed:checkedReceipts};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  if(process.argv.length!==4)throw Error('Usage: node evm/supply-week.mjs DEPLOYMENT.json COHORT.json');
  const [manifest,cohort]=await Promise.all(process.argv.slice(2).map(async name=>JSON.parse(await readFile(name,'utf8'))));
  const {rpcUrl,fieldDatabase,...pins}=manifest;
  const provider=new JsonRpcProvider(rpcUrl),db=new DatabaseSync(fieldDatabase,{readOnly:true});
  try {console.log(JSON.stringify(await supplyWeek(provider,pins,db,cohort),null,2));}
  finally {db.close();provider.destroy();}
}
