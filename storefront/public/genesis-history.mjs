// No deployment is configured here. Callers must supply a reviewed profile
// and a reader result from that deployment; never infer ownership from artwork.
export function genesisHistoryViews(profile,expected){
 if(!profile||profile.schema!=='strata/genesis-archive-prototype/1')throw Error('Unsupported archive profile');
 const identity=profile.identity;
 if(!identity||String(identity.chainId)!==String(expected.chainId)||String(identity.tokenId)!==String(expected.tokenId)||identity.contract?.toLowerCase()!==expected.contract?.toLowerCase())throw Error('Archive identity mismatch');
 if(!/^0x[0-9a-f]{40}$/i.test(identity.contract)||!/^0x[0-9a-f]{64}$/i.test(profile.observation?.blockHash||'')||profile.verification!=='commitment-and-render-consistency-only'||!Array.isArray(profile.layers))throw Error('Unverified archive profile');
 let previous;
 return profile.layers.map((layer,index)=>{
  if(layer.version!==index+1||!/^0x[0-9a-f]{64}$/i.test(layer.commitment)|| (index&&layer.previous!==previous)||typeof layer.svg!=='string'||!layer.svg.startsWith('<svg'))throw Error('Invalid history layer');
  previous=layer.commitment;
  if(index===profile.layers.length-1&&previous!==profile.head)throw Error('Archive head mismatch');
  return {key:'genesis-'+layer.version,label:'Genesis stratum '+layer.version,src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(layer.svg),ext:'svg',caption:'Prototype archive / block '+profile.observation.block+' / consistency checked, finality unconfirmed',creator:layer.creator,instructions:layer.instructions,commitment:layer.commitment};
 });
}
