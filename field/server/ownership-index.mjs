// Pure projection: input must be authenticated by a chain reader before publication.
const addr=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v);
const zero='0x'+'0'.repeat(40);
const uint=v=>{if(!/^(0|[1-9][0-9]*)$/.test(String(v)))throw Error('Invalid integer');return BigInt(v);};
export function projectOwnership(registration, snapshot, events, previous=null){
 if(!Number.isSafeInteger(registration.chainId)||!addr(registration.address)||registration.address.toLowerCase()===zero)throw Error('Invalid registration');
 const deployment=uint(registration.deploymentBlock),end=uint(snapshot.block);
 const start=previous?uint(previous.block)+1n:deployment;
 if(previous&&(previous.state!=='projected'||previous.chainId!==registration.chainId||previous.contract!==registration.address.toLowerCase()||uint(previous.block)<deployment||!/^0x[0-9a-f]{64}$/i.test(previous.blockHash)))throw Error('Invalid checkpoint');
 if(snapshot.chainId!==registration.chainId||end<start||!/^0x[0-9a-f]{64}$/i.test(snapshot.blockHash)||snapshot.complete!==true)throw Error('Incomplete snapshot');
 const owners=new Map(),seen=new Set();
 for(const asset of previous?.assets??[]){const id=uint(asset.tokenId).toString();if(owners.has(id)||!addr(asset.owner)||asset.owner.toLowerCase()===zero)throw Error('Invalid checkpoint asset');owners.set(id,asset.owner.toLowerCase());}
 const ordered=events.map(e=>({...e,height:uint(e.block),position:uint(e.logIndex)})).sort((a,b)=>a.height<b.height?-1:a.height>b.height?1:a.position<b.position?-1:a.position>b.position?1:0);
 for(const e of ordered){
  if(e.chainId!==registration.chainId||!addr(e.contract)||e.contract.toLowerCase()!==registration.address.toLowerCase()||e.height<start||e.height>end||e.removed!==false||!addr(e.from)||!addr(e.to)||!/^0x[0-9a-f]{64}$/i.test(e.transactionHash)||!/^0x[0-9a-f]{64}$/i.test(e.blockHash))throw Error('Invalid event');
  if(e.height===end&&e.blockHash.toLowerCase()!==snapshot.blockHash.toLowerCase())throw Error('Snapshot mismatch');
  const key=e.height+':'+e.position;if(seen.has(key))throw Error('Duplicate log');seen.add(key);
  const id=uint(e.tokenId).toString(),from=e.from.toLowerCase(),to=e.to.toLowerCase();
  if(from===zero&&to===zero|| (owners.get(id)||zero)!==from)throw Error('Broken transfer history');
  if(to===zero)owners.delete(id);else owners.set(id,to);
 }
 return Object.freeze({state:'projected',chainId:registration.chainId,contract:registration.address.toLowerCase(),block:end.toString(),blockHash:snapshot.blockHash,assets:Object.freeze([...owners].map(([tokenId,owner])=>Object.freeze({tokenId,owner})))});
}
export function discoverCandidates(index,holder){
 if(index.state!=='projected'||!addr(holder)||holder.toLowerCase()===zero)throw Error('Invalid discovery');
 return index.assets.filter(a=>a.owner===holder.toLowerCase()).map(a=>({...a,state:'candidate',chainId:index.chainId,contract:index.contract,block:index.block}));
}
