import {ContractFactory, keccak256, toUtf8Bytes} from 'ethers';
import {pilotArtwork} from '../traits/artwork.mjs';

export const types={Hang:[
  ['tokenId','uint256'],['policyVersion','uint256'],['previous','bytes32'],['nonce','uint256'],
  ['deadline','uint256'],['maker','address'],['fieldRound','uint64'],['gesture','uint8'],
  ['ink','uint8'],['evidence','bytes32']
].map(([name,type])=>({name,type}))};
export const paperTrials=[
  {fieldRound:1,gesture:1,ink:0,caption:'Room to let'},
  {fieldRound:2,gesture:2,ink:1,caption:'Still here?'}
];
export function deployArguments(){
  const art=pilotArtwork();
  return [art.plan,art.resident,JSON.stringify(art.trenchAttributes),JSON.stringify(art.residentAttributes)].map(value=>toUtf8Bytes(value));
}
export function factory(compiled,signer){
  const a=compiled.TrenchPair;
  return new ContractFactory(a.abi,'0x'+a.evm.bytecode.object,signer);
}
export async function printAction(pair,maker,trial,now){
  const a={tokenId:1,policyVersion:1,previous:await pair.head(),nonce:await pair.nonce(),deadline:now+3600,
    maker,fieldRound:trial.fieldRound,gesture:trial.gesture,ink:trial.ink,
    evidence:keccak256(toUtf8Bytes('CSC specimen | '+trial.fieldRound+' | '+trial.caption))};
  const network=await pair.runner.provider.getNetwork();
  return {a,domain:{name:'CSC Trench Wall',version:'1',chainId:network.chainId,verifyingContract:await pair.getAddress()}};
}
