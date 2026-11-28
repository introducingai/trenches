import {hexlify,sha256,toUtf8Bytes,verifyTypedData} from 'ethers';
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

// The release-v1 signer above only accepts press-result/1. The v2 typed message
// also binds this particular round UUID, exact UTF-8 brief and authorship claim.
export const strataTypes={StrataWinner:[
  ['fieldRound','uint64'],['hostEdition','uint32'],['originEdition','uint32'],['role','uint8'],['makerKind','uint8'],
  ['maker','address'],['roundId','bytes16'],['briefHash','bytes32'],['receiptHash','bytes32'],['recipeHash','bytes32'],['sponsorHash','bytes32'],
  ['epoch','uint64'],['nonce','uint256'],['previous','bytes32']
].map(([name,type])=>({name,type}))};
export const creditTypes={MakerCredit:[{name:'winnerDigest',type:'bytes32'}]};

export const textWinnerTypes={
  StrataTextWinner:[{name:'result',type:'StrataWinner'},{name:'ruleHash',type:'bytes32'}],
  ...strataTypes
};
export const MAX_INSTRUCTION_BYTES=192;

async function replayMarketWinner(version,envelope,verifySponsorship){
  const {record:r,receiptSha256}=envelope;
  if(!r || r.schema!=='trenches/press-result/'+version || r.hostEdition!==3 || !Number.isSafeInteger(r.fieldRound) || r.fieldRound<1 ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(r.id) ||
    typeof r.brief!=='string' || !r.brief || receiptSha256!==digest(JSON.stringify(r)))throw Error('Invalid v'+version+' archived receipt');
  const fields=['schema','id','fieldRound','hostEdition','seed','editionIds','brief','rule','motif','entries','votes','ranking','winners'];
  if(Object.hasOwn(r,'sponsorship'))fields.push('sponsorship');
  let sponsorHash='0x'+'00'.repeat(32);
  if(fields.includes('sponsorship')){
    const s=r.sponsorship;
    if(s?.schema!=='trenches/supply-settlement/1'||s.pressRoundId!==r.id||s.brief!==r.brief||typeof verifySponsorship!=='function')
      throw Error('Sponsored receipt needs independent chain evidence for this round and brief');
    if(!await verifySponsorship(s))throw Error('Invalid sponsor settlement');
    sponsorHash=digest(JSON.stringify(s));
  }
  if(Object.keys(r).length!==fields.length || !fields.every(key=>Object.hasOwn(r,key)))throw Error('Unexpected record fields or authorship claim');
  if(!Array.isArray(r.editionIds) || r.editionIds.length!==4 || r.editionIds[2]!==r.hostEdition ||
    r.editionIds.some((id,role)=>!Number.isInteger(id)||id<1||id>4000||(id-1)%4!==role))throw Error('Invalid field resident identity');
  const press=await import('../../field/web/press-versions.mjs');
  const catalog=version===2?await import('../../field/web/original-game-v2.mjs'):
    version===3?await import('../../field/web/original-game-v3.mjs'):press;
  if(!Number.isSafeInteger(r.seed)||r.seed<0||r.seed>=2**52||!catalog.originalBriefs.includes(r.brief)||
    !catalog.originalRules.includes(r.rule)||!['bowl','chair','radio','banner'].includes(r.motif))throw Error('Invalid field brief, rule, seed or inherited motif');
  const game=press.originalGameRound(version,{editionIds:r.editionIds,seed:r.seed,brief:r.brief,rule:r.rule,motif:r.motif});
  const expected=game.entries.map(e=>({...e,roleIndex:press.originalRoles.indexOf(e.role),svgSha256:digest(press.renderRecipe(e.recipe))}));
  const guest=r.votes?.at(-1);
  if(!equal(r.entries,expected) || guest?.seat!=='guest' || !Array.isArray(guest.picks) || guest.picks.length!==3 ||
    new Set(guest.picks).size!==3 || !guest.picks.every(seat=>expected.some(e=>e.seat===seat)))throw Error('Invalid field artwork or guest ballot');
  const ballot=press.originalResult(game,guest.picks);
  if(!equal(ballot,{votes:r.votes,ranking:r.ranking,winners:r.winners}))throw Error('Vote replay disagrees with field result');
  if(ballot.winners.length!==1)throw Error('Joint winners stay in the field archive');
  const e=expected.find(entry=>entry.seat===ballot.winners[0]);
  return {recipe:e.recipe,winner:{fieldRound:r.fieldRound,hostEdition:r.hostEdition,originEdition:e.editionId,role:e.roleIndex,
    makerKind:0,maker:'0x0000000000000000000000000000000000000000',roundId:'0x'+r.id.replaceAll('-',''),
    briefHash:digest(r.brief),receiptHash:receiptSha256,recipeHash:sha256(e.recipe),sponsorHash}};
}

export const verifiedWinnerV2=(envelope,verifySponsorship)=>replayMarketWinner(2,envelope,verifySponsorship);

export const verifiedWinnerV3=(envelope,verifySponsorship)=>replayTextWinner(3,envelope,verifySponsorship);
export const verifiedWinnerV4=(envelope,verifySponsorship)=>replayTextWinner(4,envelope,verifySponsorship);

export async function verifiedTextWinner(envelope,verifySponsorship){
  const schema=envelope?.record?.schema;
  if(schema==='trenches/press-result/3')return verifiedWinnerV3(envelope,verifySponsorship);
  if(schema==='trenches/press-result/4')return verifiedWinnerV4(envelope,verifySponsorship);
  throw Error('Text checkpoints require an archived v3 or v4 field receipt');
}

async function replayTextWinner(version,envelope,verifySponsorship){
  const replay=await replayMarketWinner(version,envelope,verifySponsorship);
  const {brief,rule}=envelope.record;
  const encode=text=>{
    const bytes=toUtf8Bytes(text);
    if(bytes.length<1||bytes.length>MAX_INSTRUCTION_BYTES)throw Error('Instruction length is outside the onchain byte limit');
    return hexlify(bytes);
  };
  return {...replay,brief:encode(brief),rule:encode(rule),ruleHash:digest(rule)};
}

export async function prepareStrataWinner(pair,envelope,verifySponsorship){
  return prepareWinner(pair,await verifiedWinnerV2(envelope,verifySponsorship));
}

export async function prepareTextWinner(pair,envelope,verifySponsorship){
  return prepareWinner(pair,await verifiedTextWinner(envelope,verifySponsorship));
}

async function prepareWinner(pair,replay){
  const {winner,...print}=replay;
  const {chainId}=await pair.runner.provider.getNetwork();
  const domain={name:'CSC Trench Wall',version:'1',chainId,verifyingContract:await pair.getAddress()};
  const [epoch,nonce,previous]=await pair.checkpointContext();
  return {...print,winner:{...winner,epoch,nonce,previous},domain};
}

// Pins and provider are local witness configuration. A receipt only supplies its
// transaction hash. The field binds the verified settlement to one round UUID.
export function sponsorshipVerifier(provider,pins,canonicalEnvelope) {
  // The caller obtains this envelope from the pinned result endpoint (or the
  // field database). An auction log alone never chooses the game's UUID.
  const record=canonicalEnvelope?.record;
  if(!record?.sponsorship || canonicalEnvelope.receiptSha256!==digest(JSON.stringify(record)))throw Error('Missing canonical field settlement');
  const attached=JSON.stringify(record.sponsorship);
  return async s=>{
    if(record.id!==s.pressRoundId||record.brief!==s.brief||JSON.stringify(s)!==attached)return false;
    const {supplyWitness}=await import('../../field/evm/supply-witness.mjs');
    const observed=await supplyWitness(provider,pins,s.transactionHash);
    const expected={...observed,pressRoundId:s.pressRoundId};
    return Object.keys(expected).length===Object.keys(s).length &&
      Object.entries(expected).every(([key,value])=>Object.hasOwn(s,key)&&s[key]===value);
  };
}
