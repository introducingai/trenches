import {readGenesisArchive} from './read-genesis-archive.mjs';
import {toUtf8String} from 'ethers';

export async function genesisReaderProfile(archive,tokenId,options){
 const result=await readGenesisArchive(archive,tokenId,options);
 return {
  schema:'strata/genesis-archive-prototype/1',
  identity:{chainId:String(result.chainId),contract:result.contract,tokenId:String(result.tokenId)},
  observation:{block:String(result.block),blockHash:result.blockHash,finality:'unconfirmed'},
  currentHolder:result.holder,
  head:result.head,
  verification:result.verification,
  layers:result.layers.map(l=>({
   version:l.version,previous:l.previous,commitment:l.commitment,roundId:l.roundId,receipt:l.receipt,digest:l.digest,
   authorizer:l.holder,submitter:l.postedBy,recipe:l.recipe,recipeHash:l.recipeHash,
   creator:{kind:Number(l.context.makerKind)===0?'resident':'human',address:l.context.maker,originEdition:Number(l.context.originEdition),role:Number(l.context.role)},
   instructions:{brief:toUtf8String(l.context.brief),rule:toUtf8String(l.context.rule)},svg:l.svg
  }))
 };
}
