import {sha256,toUtf8Bytes,verifyTypedData} from 'ethers';
import {originalRound,originalRoles,originalResult} from '../../field/web/original-game.mjs';
import {renderRecipe} from '../../field/web/original-press.mjs';

export const winnerTypes={Winner:[
  ['fieldRound','uint64'],['hostEdition','uint32'],['originEdition','uint32'],['role','uint8'],['receiptHash','bytes32'],['recipeHash','bytes32']
].map(([name,type])=>({name,type}))};
const digest=s=>sha256(toUtf8Bytes(s));
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function verifiedWinner(envelope){
  const {record:r,receiptSha256}=envelope;
  if(r.schema!=='trenches/press-result/1'||r.hostEdition!==3||!Number.isSafeInteger(r.fieldRound)||r.fieldRound<1||
     receiptSha256!==digest(JSON.stringify(r)))throw Error('Invalid archived receipt');
  const editionIds=r.editionIds??[1,2,3,4];
  if(editionIds[2]!==r.hostEdition)throw Error('Host resident missing');
  const game=originalRound({editionIds,seed:r.seed,brief:r.brief,rule:r.rule,motif:r.motif});
  const expectedEntries=game.entries.map(e=>({...e,roleIndex:originalRoles.indexOf(e.role),svgSha256:digest(renderRecipe(e.recipe))}));
  const guest=r.votes.at(-1);
  if(!equal(r.entries,expectedEntries)||guest?.seat!=='guest'||guest.picks?.length!==3)throw Error('Frozen entries or ballot differ from press version 1');
  const ballot=originalResult(game,guest.picks);
  if(!equal(ballot,{votes:r.votes,ranking:r.ranking,winners:r.winners}))throw Error('Vote replay disagrees with result');
  if(ballot.winners.length!==1)throw Error('Joint winners stay in the field archive');
  const e=r.entries.find(p=>p.seat===r.winners[0]);
  return {recipe:e.recipe,winner:{fieldRound:r.fieldRound,hostEdition:r.hostEdition,originEdition:e.editionId,role:e.roleIndex,receiptHash:receiptSha256,recipeHash:sha256(e.recipe)}};
}
export async function signWinner(pair,envelope,attester){
  const {winner,recipe}=verifiedWinner(envelope);
  const domain={name:'CSC Trench Wall',version:'1',chainId:(await pair.runner.provider.getNetwork()).chainId,verifyingContract:await pair.getAddress()};
  const signature=await attester.signTypedData(domain,winnerTypes,winner);
  if(verifyTypedData(domain,winnerTypes,winner,signature)!==await pair.fieldAttester())throw Error('Pair expects a different field attester');
  return {winner,recipe,signature};
}
