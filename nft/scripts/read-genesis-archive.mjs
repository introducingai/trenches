import {AbiCoder,keccak256,sha256, toUtf8String} from 'ethers';
import {renderRecipe} from '../../field/web/press-versions.mjs';
const coder=AbiCoder.defaultAbiCoder();

// Prototype-specific reader; never treat this as the canonical Strata reader ABI.
export async function readGenesisArchive(archive,tokenId,{maxVersions=100}={}){
 const id=BigInt(tokenId),provider=archive.runner.provider;
 if(id<=0n||!Number.isSafeInteger(maxVersions)||maxVersions<0||maxVersions>1000)throw Error('Reader bounds');
 const block=await provider.getBlock('latest');
 if(!block?.hash)throw Error('Missing block identity');
 const at={blockTag:block.number};
 const [network,address,holder,pressHash,count,head]=await Promise.all([
 provider.getNetwork(),archive.getAddress(),archive.ownerOf(id,at),archive.pressHash(at),archive.recipeCount(id,at),archive.recipeHead(id,at)]);
 if(count>BigInt(maxVersions))throw Error('Archive exceeds reader limit');
 let previous=keccak256(coder.encode(['string','uint256','address','uint256','bytes32'],['genesis-recipe-birth/1',network.chainId,address,id,pressHash]));
 const layers=[],rounds=new Set();
 for(let version=1;version<=Number(count);version++){
  const [page,recipe,context,svg]=await Promise.all([archive.recipePage(id,version,at),archive.recipeAt(id,version,at),archive.contextAt(id,version,at),archive.renderRecipeAt(id,version,at)]);
  const commitment=keccak256(coder.encode(['string','bytes32','uint256','bytes32','address','address','bytes32'],['genesis-recipe/1',previous,version,page.digest,page.holder,page.postedBy,pressHash]));
  if(commitment!==page.commitment||rounds.has(page.roundId))throw Error('Archive commitment or round mismatch');
  if(toUtf8String(svg)!==renderRecipe(recipe))throw Error('Renderer mismatch');
  rounds.add(page.roundId);
  layers.push({version,previous,commitment,roundId:page.roundId,receipt:page.receipt,digest:page.digest,holder:page.holder,postedBy:page.postedBy,recipe,recipeHash:sha256(recipe),context,svg:toUtf8String(svg)});
  previous=commitment;
 }
 if(previous!==head||(await provider.getBlock(block.number))?.hash!==block.hash)throw Error('Archive head or block changed');
 return {profile:'genesis-recipe-prototype/1',chainId:network.chainId,contract:address,tokenId:id,block:block.number,blockHash:block.hash,holder,head,layers,verification:'commitment-and-render-consistency-only'};
}
