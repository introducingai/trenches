import {zeroPadValue,TypedDataEncoder} from 'ethers';
import {verifiedTextWinner} from './settled-winner.mjs';

const domainName='Genesis Prototype Witness Log';
const recipeTypes={GenesisRecipe:[
 ['tokenId','uint256'],['previous','bytes32'],['nonce','uint256'],['roundId','bytes32'],['receipt','bytes32'],['recipeHash','bytes32'],['epoch','uint64'],['holder','address'],['pressHash','bytes32']
].map(([name,type])=>({name,type}))};
const contextTypes={GenesisContext:[
 ['recipeDigest','bytes32'],['briefHash','bytes32'],['ruleHash','bytes32'],['maker','address'],['originEdition','uint32'],['role','uint8'],['makerKind','uint8']
].map(([name,type])=>({name,type}))};

// Read-only preparation. The caller must independently pin the canonical receipt
// source and reviewed contract identity. No signing or submission happens here.
export async function prepareGenesisRecipe(archive,tokenId,envelope,verifySponsorship){
 const replay=await verifiedTextWinner(envelope,verifySponsorship);
 const w=replay.winner;
 const id=BigInt(tokenId);
 if(id<=0n)throw Error('Invalid token ID');
 // The frozen receipt reader currently supports host edition 3 only.
 // Until a reviewed token-to-edition mapping exists, reject other token IDs.
 if(id!==BigInt(w.hostEdition))throw Error('Host edition does not match target token');
 const provider=archive.runner.provider;
 const blockTag=await provider.getBlockNumber();
 const at={blockTag};
 const [chain,holder,previous,nonce,pressHash,councilAddress]=await Promise.all([
 provider.getNetwork(),archive.ownerOf(id,at),archive.recipeHead(id,at),archive.authorizationNonce(id,at),archive.pressHash(at),archive.council(at)]);
 const {Contract}=await import('ethers');
 const council=new Contract(councilAddress,['function epoch() view returns(uint64)'],provider);
 const epoch=await council.epoch(at);
 const domain={name:domainName,version:'1',chainId:chain.chainId,verifyingContract:await archive.getAddress()};
 const roundId=zeroPadValue(w.roundId,32);
 const value={tokenId:id,previous,nonce,roundId,receipt:w.receiptHash,recipeHash:w.recipeHash,epoch,holder,pressHash};
 const base=TypedDataEncoder.hash(domain,recipeTypes,value);
 const context={brief:replay.brief,rule:replay.rule,maker:w.maker,originEdition:w.originEdition,role:w.role,makerKind:w.makerKind};
 const digest=TypedDataEncoder.hash(domain,contextTypes,{recipeDigest:base,briefHash:w.briefHash,ruleHash:replay.ruleHash,maker:w.maker,originEdition:w.originEdition,role:w.role,makerKind:w.makerKind});
 if(base!==await archive.recipeDigest(id,previous,nonce,roundId,w.receiptHash,w.recipeHash,epoch,at)||digest!==await archive.contextDigest(base,context,at))throw Error('Signing digest mismatch');
 return {blockTag,domain,digest,recipe:replay.recipe,context,args:[id,previous,nonce,roundId,w.receiptHash,replay.recipe,epoch,context,'0x']};
}
