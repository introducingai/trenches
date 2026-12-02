import {Contract, getAddress} from 'ethers';
const abi=['function ownerOf(uint256) view returns(address)','function resident() view returns(address)','function desk() view returns(address)','function trench() view returns(address)','function locked(uint256) view returns(bool)','function token() view returns(uint256,address,uint256)','function owner() view returns(address)'];
const same=(a,b)=>getAddress(a)===getAddress(b);
export async function readRegisteredPair(provider, registration, makeContract=(address)=>new Contract(address,abi,provider)){
  const {trench,resident}=registration;
  if(!trench||!resident||trench.chainId!==resident.chainId||String(trench.tokenId)!=='1'||String(resident.tokenId)!=='1'||trench.transferable!==true||resident.transferable!==false)throw Error('Unsupported pair registration');
  const network=await provider.getNetwork();
  if(network.chainId!==BigInt(trench.chainId))throw Error('Wrong RPC chain');
  const snapshot=await provider.getBlock('latest');
  if(!snapshot?.hash||!Number.isSafeInteger(snapshot.number))throw Error('Missing snapshot');
  const blockTag=snapshot.number, opts={blockTag};
  const t=makeContract(trench.address);
  const [holder,residentContract,desk]=await Promise.all([t.ownerOf(1,opts),t.resident(opts),t.desk(opts)]);
  if(!same(residentContract,resident.address))throw Error('Resident identity mismatch');
  const r=makeContract(resident.address), d=makeContract(desk);
  const [custodian,parent,locked,binding,controller,...code]=await Promise.all([
    r.ownerOf(1,opts),r.trench(opts),r.locked(1,opts),d.token(opts),d.owner(opts),
    ...[trench.address,resident.address,desk].map(a=>provider.getCode(a,blockTag))
  ]);
  if(!same(custodian,desk)||!same(parent,trench.address)||locked!==true||
     binding[0]!==network.chainId||!same(binding[1],trench.address)||binding[2]!==1n||
     !same(controller,holder)||code.some(c=>c==='0x'))throw Error('Custody binding mismatch');
  const after=await provider.getBlock(blockTag);
  if(after?.hash!==snapshot.hash)throw Error('Snapshot reorganized');
  const record=(reg,owner,locked)=>({chainId:reg.chainId,contract:reg.address,tokenId:1,owner,locked,block:blockTag});
  return {pairContract:trench.address,residentContract,desk,holder,block:blockTag,blockHash:snapshot.hash,
    trench:record(trench,holder,false),resident:record(resident,custodian,true)};
}
