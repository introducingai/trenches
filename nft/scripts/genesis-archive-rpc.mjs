import {JsonRpcProvider,Contract,keccak256} from 'ethers';
import {genesisReaderProfile} from './genesis-reader-profile.mjs';
const abi=[
 'function ownerOf(uint256) view returns(address)',
 'function pressHash() view returns(bytes32)',
 'function recipeCount(uint256) view returns(uint256)',
 'function recipeHead(uint256) view returns(bytes32)',
 'function recipePage(uint256,uint256) view returns(tuple(bytes32 commitment,bytes32 digest,bytes32 receipt,bytes32 roundId,address data,address holder,address postedBy))',
 'function recipeAt(uint256,uint256) view returns(bytes)',
 'function contextAt(uint256,uint256) view returns(tuple(bytes brief,bytes rule,address maker,uint32 originEdition,uint8 role,uint8 makerKind))',
 'function renderRecipeAt(uint256,uint256) view returns(bytes)'
];
export async function readGenesisRpc({chainId,contract,codeHash,tokenId,rpcUrl}){
 const provider=new JsonRpcProvider(rpcUrl);
 try{
  if((await provider.getNetwork()).chainId!==BigInt(chainId))throw Error('Wrong chain');
  const code=await provider.getCode(contract);
  if(code==='0x'||keccak256(code).toLowerCase()!==codeHash.toLowerCase())throw Error('Wrong runtime');
  return await genesisReaderProfile(new Contract(contract,abi,provider),tokenId,{maxVersions:32});
 }finally{provider.destroy();}
}
