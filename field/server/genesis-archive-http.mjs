export const genesisArchivePath='/api/ecosystem/genesis-archive';
const address=x=>typeof x==='string'&&/^0x[0-9a-f]{40}$/i.test(x)&&!/^0x0{40}$/i.test(x);
const hash=x=>typeof x==='string'&&/^0x[0-9a-f]{64}$/i.test(x);
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS'}});
export async function genesisArchiveHttp(request,env,read){
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, OPTIONS'}});
 if(request.method!=='GET')return json({state:'method-not-allowed'},405);
 const tokenId=new URL(request.url).searchParams.get('tokenId');
 if(!/^[1-9][0-9]{0,3}$/.test(tokenId||'')||Number(tokenId)>4000)return json({state:'invalid-token'},400);
 if(env.GENESIS_ARCHIVE_ENABLED!=='true')return json({state:'not-configured'},503);
 const contract=env.GENESIS_ARCHIVE_CONTRACT,codeHash=env.GENESIS_ARCHIVE_CODE_HASH;
 if(!address(contract)||!hash(codeHash)||!env.GENESIS_ARCHIVE_RPC_URL)return json({state:'not-configured'},503);
 try{
  const profile=await read({chainId:46630,contract,codeHash,tokenId,rpcUrl:env.GENESIS_ARCHIVE_RPC_URL});
  if(profile?.schema!=='strata/genesis-archive-prototype/1'||String(profile.identity?.chainId)!=='46630'||profile.identity?.contract?.toLowerCase()!==contract.toLowerCase()||String(profile.identity?.tokenId)!==tokenId||!hash(profile.observation?.blockHash))throw Error('identity');
  return json(profile);
 }catch{return json({state:'unavailable'},503);}
}
