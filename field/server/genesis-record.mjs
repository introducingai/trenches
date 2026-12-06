export const genesisPath='/api/ecosystem/genesis';
const address=v=>typeof v==='string'&&/^0x[0-9a-f]{40}$/i.test(v)&&!/^0x0{40}$/i.test(v);
const same=(a,b)=>address(a)&&address(b)&&a.toLowerCase()===b.toLowerCase();
const word=v=>{if(typeof v!=='string'||!/^0x[0-9a-f]{64}$/i.test(v))throw Error('ABI word');return v.slice(2);};
const decode=v=>{const w=word(v);if(!/^0{24}/.test(w)||!address('0x'+w.slice(24)))throw Error('ABI address');return '0x'+w.slice(24).toLowerCase();};

export async function genesisRecord(request,env,fetcher=fetch,observations=null){
 const headers={'access-control-allow-origin':'*','cache-control':'no-store'};
 const reply=(body,status=200)=>Response.json(body,{status,headers});
 if(request.method!=='GET')return reply({state:'invalid',error:'Read only'},405);
 const {STRATA_GENESIS_RPC_URL:rpcUrl,STRATA_GENESIS_TRENCH:trench,STRATA_GENESIS_RESIDENT:resident}=env;
 if(!rpcUrl||!trench||!resident)return reply({state:'not-configured'},503);
 const tokenId=new URL(request.url).searchParams.get('tokenId')??'1';
 if(!/^[1-9]\d{0,77}$/.test(tokenId)||BigInt(tokenId)>=2n**256n)return reply({state:'invalid'},400);
 const mode=env.STRATA_GENESIS_CUSTODY_PROFILE??'reference';
 if(!['reference','collection'].includes(mode)||(mode==='reference'&&tokenId!=='1'))return reply({state:'unsupported'},422);
 const token=BigInt(tokenId).toString(16).padStart(64,'0');
 try{
  if(!address(trench)||!address(resident)||same(trench,resident)||new URL(rpcUrl).protocol!=='https:')throw Error('Configuration');
  const contract=trench.toLowerCase();
  const cached=observations?.cached(contract,resident.toLowerCase(),tokenId);
  if(cached)return reply(cached);
  const revision=observations?.revision(contract);
  const signal=AbortSignal.timeout(12000);
  async function readRpc(endpoint,method,params){
   const response=await fetcher(endpoint,{method:'POST',redirect:'error',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal});
   if(!response.ok)throw Error('RPC HTTP');
   const data=await response.json();
   if(data.id!==1||data.error||data.result==null)throw Error('RPC response');
   return data.result;
  }
  async function rpc(method,params=[]){
   try{return await readRpc(rpcUrl,method,params);}
   catch(error){
    if(fetcher!==fetch)throw error;
    const fallback='https://rpc.testnet.chain.robinhood.com';
    if(BigInt(await readRpc(fallback,'eth_chainId',[]))!==46630n)throw Error('Wrong fallback chain');
    return readRpc(fallback,method,params);
   }
  }
  if(BigInt(await rpc('eth_chainId'))!==46630n)throw Error('Wrong chain');
  const snapshot=await rpc('eth_getBlockByNumber',['latest',false]);
  const block=snapshot.number;
  if(!/^0x[0-9a-f]+$/i.test(block)||!/^0x[0-9a-f]{64}$/i.test(snapshot.hash))throw Error('Snapshot');
  const call=(to,data)=>rpc('eth_call',[{to,data},block]);
  const [holder,partner,desk]=await Promise.all([call(trench,'0x6352211e'+token),call(trench,'0x6e82e1bd'),call(trench,mode==='reference'?'0xc12b293c':'0x94847323'+token)].map(p=>p.then(decode)));
  if(mode==='collection' && BigInt('0x'+word(await call(trench,'0x4bf138e5'+token)))!==BigInt(tokenId))throw Error('Resident mapping');
  if(same(desk,holder)||same(desk,trench)||same(desk,resident))throw Error('Invalid desk');
  if(!same(partner,resident))throw Error('Partner');
  const [custodian,parent,locked,binding,controller,...code]=await Promise.all([call(resident,'0x6352211e'+token).then(decode),call(resident,'0x31fe680d').then(decode),call(resident,'0xb45a3c0e'+token),call(desk,'0xfc0c546a'),call(desk,'0x8da5cb5b').then(decode),...[trench,resident,desk].map(a=>rpc('eth_getCode',[a,block]))]);
  if(!same(custodian,desk)||!same(parent,trench)||BigInt('0x'+word(locked))!==1n||!same(controller,holder)||!/^0x[0-9a-f]{192}$/i.test(binding)||BigInt('0x'+binding.slice(2,66))!==46630n||!same(decode('0x'+binding.slice(66,130)),trench)||BigInt('0x'+binding.slice(130))!==BigInt(tokenId)||code.some(c=>typeof c!=='string'||!/^0x(?:[0-9a-f]{2})+$/i.test(c)))throw Error('Custody');
  const after=await rpc('eth_getBlockByNumber',[block,false]);
  if(after.number!==block||after.hash!==snapshot.hash)throw Error('Reorganization');
  const height=BigInt(block).toString();
  const record=(contract,owner,locked)=>({chainId:46630,contract,owner,locked,tokenId,block:height});
  const proof={pairContract:trench,residentContract:resident,desk,holder,block:height,blockHash:snapshot.hash,trench:record(trench,holder,false),resident:record(resident,custodian,true)};
  if(observations&&!observations.save(proof,revision))throw Error('Concurrent checkpoint');
  return reply(proof);
 }catch{return reply({state:'unavailable',error:'Genesis chain evidence unavailable or inconsistent'},503);}
}
