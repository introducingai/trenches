// Discovery is only a candidate list. Every displayed pair must pass custody readback at its indexed block.
const collectionId='trenches-public-mint';
const address=value=>typeof value==='string'&&/^0x[\da-f]{40}$/i.test(value)&&!/^0x0{40}$/i.test(value);
const bytes32=value=>typeof value==='string'&&/^0x[\da-f]{64}$/i.test(value);
const digest=value=>bytes32(value)&&!/^0x0{64}$/i.test(value);
const same=(left,right)=>address(left)&&address(right)&&left.toLowerCase()===right.toLowerCase();
const decimal=value=>typeof value==='string'&&/^(0|[1-9]\d{0,77})$/.test(value)&&BigInt(value)<2n**256n;
const nonzero=value=>decimal(value)&&value!=='0';
const check=condition=>{if(!condition)throw Error('Invalid public mint evidence')};
const route=(base,fields)=>base+'?'+new URLSearchParams(fields);

export function validateMintRegistration(registration){
  if(registration===null)return null;
  check(registration?.id===collectionId&&registration.chainId===46630);
  check(nonzero(registration.deploymentBlock)&&address(registration.address)&&address(registration.resident)&&address(registration.catalogue));
  check(new Set([registration.address,registration.resident,registration.catalogue].map(value=>value.toLowerCase())).size===3);
  for(const name of ['deploymentTx','blockHash','codeHash','residentCodeHash','catalogueHash','creationDataSha256']){
    check(digest(registration[name]));
  }
  return registration;
}

export async function discoverMintPairs(registration,holder,fieldOrigin,read){
  if(validateMintRegistration(registration)===null)return null;
  check(address(holder));
  const base=new URL('/api/ecosystem/ownership',fieldOrigin).href;
  const snapshot=await read(route(base,{collection:collectionId,holder}));
  check(snapshot.state==='candidate-only'&&snapshot.chainId===registration.chainId&&same(snapshot.contract,registration.address));
  check(decimal(snapshot.block)&&BigInt(snapshot.block)>=BigInt(registration.deploymentBlock)&&digest(snapshot.blockHash));
  if(snapshot.block===registration.deploymentBlock)check(snapshot.blockHash.toLowerCase()===registration.blockHash.toLowerCase());
  check(Array.isArray(snapshot.assets)&&snapshot.assets.length<=4000);
  const ids=snapshot.assets.map(asset=>{
    check(asset.state==='candidate'&&asset.chainId===registration.chainId&&same(asset.contract,registration.address));
    check(same(asset.owner,holder)&&asset.block===snapshot.block&&nonzero(asset.tokenId));
    return asset.tokenId;
  });
  check(new Set(ids).size===ids.length);
  ids.sort((a,b)=>BigInt(a)<BigInt(b)?-1:BigInt(a)>BigInt(b)?1:0);
  return {registration,holder,base,block:snapshot.block,blockHash:snapshot.blockHash,ids};
}

export async function readMintPair(snapshot,tokenId,read){
  const {registration,holder,base,block,blockHash,ids}=snapshot;
  check(ids.includes(tokenId));
  const pair=await read(route(base+'/pair',{collection:collectionId,tokenId,block}));
  check(pair.state==='verified-pair'&&pair.chainId===registration.chainId&&pair.block===block);
  check(digest(pair.blockHash)&&pair.blockHash.toLowerCase()===blockHash.toLowerCase());
  check(same(pair.contract,registration.address)&&same(pair.residentContract,registration.resident));
  check(pair.tokenId===tokenId&&pair.residentId===tokenId&&pair.locked===true);
  check(same(pair.owner,holder)&&same(pair.deskController,holder)&&same(pair.residentOwner,pair.desk));
  check(![holder,registration.address,registration.resident,registration.catalogue].some(value=>same(pair.desk,value)));
  check(bytes32(pair.mintKeyCommitment)&&bytes32(pair.currentKeyCommitment));
  return {id:tokenId,block,desk:pair.desk,owner:pair.owner,
    birthKey:pair.mintKeyCommitment,currentKey:pair.currentKeyCommitment};
}
