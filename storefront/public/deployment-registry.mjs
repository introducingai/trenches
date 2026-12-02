// Only independently reviewed deployment identities belong in this manifest.
// The Genesis reference is not registered until its public deployment is verified.
export const genesisDeployments=Object.freeze([]);
const address=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v)&&!/^0x0{40}$/i.test(v);
export function genesisProfiles(fieldOrigin, deployments=genesisDeployments){
 if(!deployments.length)return [{id:'genesis',name:'Genesis trench-bound profile'}];
 // The current Field endpoint supports exactly one reference pair.
 if(deployments.length!==1)throw Error('Multiple Genesis deployments require separate endpoints');
 return deployments.map(d=>{
  if(d.chainId!==46630||!address(d.trench)||!address(d.resident)||d.trench.toLowerCase()===d.resident.toLowerCase()||!/^0x[0-9a-f]{64}$/i.test(d.deploymentTx||''))throw Error('Invalid deployment manifest');
  const base={chainId:d.chainId,tokenId:1};
  return {id:'genesis',name:'Genesis trench-bound profile',readUrl:new URL('/api/ecosystem/genesis',fieldOrigin).href,
    deploymentTx:d.deploymentTx,trench:Object.freeze({...base,address:d.trench,transferable:true}),resident:Object.freeze({...base,address:d.resident,transferable:false})};
 });
}
