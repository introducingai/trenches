// Only independently reviewed deployment identities belong in this manifest.
export const genesisDeployments=Object.freeze([Object.freeze({
  chainId:46630,
  trench:'0x972B71B5A59053062C95E9219ED1E9DA0b97Efbc',
  resident:'0x6929cE7795E35Ac50141288F24599C597FA25518',
  deploymentTx:'0xbb5dd0bf22d2ed0b48d30a3c10f70433047c559f8a8a90e4446c2027f7566c07',
  deploymentBlock:160006337,
  openingTx:'0x629afad33d6e1a8283102aa35b42f510c896eeb5b39be16a089fe430998f4809'
})]);
const address=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v)&&!/^0x0{40}$/i.test(v);
export function genesisProfiles(fieldOrigin, deployments=genesisDeployments){
 if(!deployments.length)return [{id:'genesis',name:'Genesis trench-bound profile'}];
 // Each endpoint is pinned to one reviewed deployment.
 if(deployments.length!==1)throw Error('Multiple Genesis deployments require separate endpoints');
 return deployments.map(d=>{
  if(d.chainId!==46630||!address(d.trench)||!address(d.resident)||d.trench.toLowerCase()===d.resident.toLowerCase()||!/^0x[0-9a-f]{64}$/i.test(d.deploymentTx||''))throw Error('Invalid deployment manifest');
  const base={chainId:d.chainId,tokenId:1};
  return {id:'genesis',name:'Genesis trench-bound profile',readUrl:new URL('/api/ecosystem/genesis',fieldOrigin).href,
    custodyProfile:d.custodyProfile??'reference',deploymentTx:d.deploymentTx,trench:Object.freeze({...base,address:d.trench,transferable:true}),resident:Object.freeze({...base,address:d.resident,transferable:false})};
 });
}

export function discoveredGenesisProfile(base,id){
 if(String(base.trench.tokenId)===id)return base;
 if(base.custodyProfile!=='collection'||!(/^[1-9]\d{0,77}$/).test(id)||BigInt(id)>=2n**256n)return null;
 const url=new URL(base.readUrl);
 url.searchParams.set('tokenId',id);
 return {...base,id:base.id+'-'+id,name:'Genesis pair #'+id,readUrl:url.href,
  trench:{...base.trench,tokenId:id},resident:{...base.resident,tokenId:id}};
}
