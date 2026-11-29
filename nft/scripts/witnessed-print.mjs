// Inputs are the settled Field wall record and the exact two downloaded files.
import {hexlify, id, sha256} from 'ethers';

export const witnessedTypes = {Mark: [
  ['tokenId','uint256'], ['holder','address'], ['battleId','bytes32'], ['roundId','bytes32'],
  ['submissionId','bytes32'], ['resultCommitment','bytes32'], ['recipeSha256','bytes32'],
  ['imageSha256','bytes32'], ['epoch','uint64']
].map(([name,type]) => ({name,type}))};

export function prepareWitnessedPrint(work, submissionId, recipe, png, {tokenId, holder, epoch}) {
  const entry = work.entries.find(item => item.id === submissionId && item.selected === true);
  if (!entry || !['winner','tie'].includes(work.resultType)) throw Error('Expected a selected settled print');
  if (!/^[a-f0-9]{64}$/.test(work.commitment) || !work.battleId || !work.roundId || !submissionId)
    throw Error('Missing settled round identifiers');
  const recipeSha256 = sha256(recipe);
  const imageSha256 = sha256(png);
  if (recipeSha256.slice(2) !== entry.recipeSha256 || imageSha256.slice(2) !== entry.imageSha256)
    throw Error('Archived file digest mismatch');
  if (entry.imageType !== 'image/png' || hexlify(png.subarray(0,8)) !== '0x89504e470d0a1a0a')
    throw Error('Expected exhibited PNG');
  const layout = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(recipe));
  if (layout.schema !== 'trenches/classic-record/1' || layout.kitId !== work.kitId || !Array.isArray(layout.scene?.nodes))
    throw Error('Expected archived Meme Surgery layout');
  return {tokenId,holder,epoch,battleId:id(work.battleId),roundId:id(work.roundId),submissionId:id(submissionId),
    resultCommitment:'0x'+work.commitment,recipeSha256,imageSha256};
}
