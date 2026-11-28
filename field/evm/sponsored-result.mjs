// Rehearse the exact vote and all four prints, then check the operator's own
// durable record of which particular game consumed the verified auction.
import {createHash} from 'node:crypto';
import {isDeepStrictEqual} from 'node:util';
import {originalGameRound,originalResult,originalRoles,renderRecipe,resultVersion} from '../web/press-versions.mjs';
import {supplyWitness} from './supply-witness.mjs';

const sha256=text=>'0x'+createHash('sha256').update(text).digest('hex');
export async function verifySponsoredResult(provider,pins,db,result) {
  const {record,receiptSha256}=result??{};
  const version=resultVersion(record?.schema);
  if(version<2||!record.sponsorship||
    receiptSha256!==sha256(JSON.stringify(record)))throw Error('Invalid or missing sponsored field receipt.');
  const witness=await supplyWitness(provider,pins,record.sponsorship.transactionHash);
  if(record.brief!==witness.brief||!isDeepStrictEqual(record.sponsorship,{...witness,pressRoundId:record.id}))
    throw Error('Field result and on-chain sponsor disagree.');
  const stored=db.prepare(`SELECT p.result FROM supply_settlements s JOIN press_games p ON p.id=s.game
    WHERE s.chain=? AND s.deployment=? AND s.auction=? AND s.game=?`).get(
      witness.chainId,witness.contract,witness.auctionRound,record.id);
  if(!stored?.result||!isDeepStrictEqual(JSON.parse(stored.result),result))
    throw Error('This local field did not store the submitted result for the sponsored game.');
  const round=originalGameRound(version,record);
  const guest=record.votes?.at(-1);
  if(guest?.seat!=='guest')throw Error('A played round requires a guest ballot.');
  const entries=round.entries.map(e=>({...e,roleIndex:originalRoles.indexOf(e.role),svgSha256:sha256(renderRecipe(e.recipe))}));
  const {votes,ranking,winners}=originalResult(round,guest.picks);
  if(!isDeepStrictEqual({entries,votes,ranking,winners},{
    entries:record.entries,votes:record.votes,ranking:record.ranking,winners:record.winners
  }))throw Error('The archived prints or ballot do not replay.');
  return witness;
}
