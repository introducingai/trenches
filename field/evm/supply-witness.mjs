// Local operator, read-only Ethereum calls. Pins come from a trusted deployment
// manifest, never from a visitor, a referral link or the submitted receipt.
import {Contract,Interface,getAddress,keccak256} from 'ethers';
import {prompts} from '../web/commission-briefs.mjs';

const abi=[
  'event BriefSettled(uint256 indexed round,address indexed patron,uint8 brief,uint256 burned)',
  'function slots(uint256) view returns(address patron,uint8 brief,bool settled,uint256 amount)',
  'function openRound() view returns(uint256)'
];
const api=new Interface(abi);
const hash=/^0x[0-9a-fA-F]{64}$/;
const eventTopic=api.getEvent('BriefSettled').topicHash;
export async function supplyWitness(provider,pins,transactionHash) {
  if(!hash.test(transactionHash)||!hash.test(pins.codeHash)||!/^\d+$/.test(pins.chainId)||
    !Number.isSafeInteger(pins.confirmations)||pins.confirmations<2)
    throw Error('A pinned chain, deployment code hash, transaction and at least two confirmations are required.');
  const contract=getAddress(pins.contract).toLowerCase();
  const chainId=(await provider.getNetwork()).chainId.toString();
  if(chainId!==pins.chainId)throw Error('Unexpected chain.');
  const receipt=await provider.getTransactionReceipt(transactionHash);
  if(!receipt || receipt.status!==1)throw Error('Successful settlement transaction required.');
  const blockNumber=receipt.blockNumber,blockHash=receipt.blockHash.toLowerCase();
  const head=Number(BigInt(await provider.send('eth_blockNumber',[])));
  if(head-blockNumber+1<pins.confirmations)throw Error('Settlement needs more confirmations.');
  const block=await provider.getBlock(blockNumber);
  if(block?.hash?.toLowerCase()!==blockHash)throw Error('Settlement is outside the canonical chain.');
  const code=await provider.getCode(contract,blockNumber),codeHash=keccak256(code);
  if(code==='0x'||codeHash!==pins.codeHash.toLowerCase())throw Error('Deployment code differs from the pinned study.');
  const matches=receipt.logs.filter(log=>log.address.toLowerCase()===contract&&log.topics[0]===eventTopic);
  if(matches.length!==1)throw Error('Expected one settlement from the pinned study.');
  const log=matches[0], decoded=api.parseLog(log).args;
  const study=new Contract(contract,abi,provider),options={blockTag:blockNumber};
  const [slot,opened]=await Promise.all([study.slots(decoded.round,options),study.openRound(options)]);
  const index=Number(decoded.brief);
  if(decoded.round<1n||opened<=decoded.round||!slot.settled||slot.patron!==decoded.patron||
    slot.brief!==decoded.brief||slot.amount!==decoded.burned||slot.amount<=0n||index>2)
    throw Error('Auction slot and settlement disagree.');
  // Recheck by hash after the block-tag reads to catch a fork during ingestion.
  const canonical=await provider.send('eth_getBlockByNumber',['0x'+blockNumber.toString(16),false]);
  if(canonical?.hash?.toLowerCase()!==blockHash)throw Error('Settlement changed during verification.');
  return {schema:'trenches/supply-settlement/1',chainId,contract,codeHash,auctionRound:decoded.round.toString(),
    patron:decoded.patron.toLowerCase(),briefIndex:index,brief:prompts[index],amountBurned:decoded.burned.toString(),
    transactionHash:receipt.hash.toLowerCase(),logIndex:log.index,blockNumber,blockHash,confirmations:pins.confirmations};
}
