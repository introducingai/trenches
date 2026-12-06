const publicUrl='https://rpc.testnet.chain.robinhood.com';
export function createRpcBudget(db,env,fetcher=fetch,clock=Date.now){
 db.exec('CREATE TABLE IF NOT EXISTS strata_rpc_usage (period TEXT PRIMARY KEY, calls INTEGER NOT NULL)');
 const limit=(key,fallback)=>{const v=env[key]??String(fallback);if(!/^\d+$/.test(v)||!Number.isSafeInteger(Number(v)))throw Error('Invalid RPC budget');return Number(v);};
 const daily=limit('STRATA_RPC_DAILY_LIMIT',10000),monthly=limit('STRATA_RPC_MONTHLY_LIMIT',200000);
 const read=db.prepare('SELECT calls FROM strata_rpc_usage WHERE period=?');
 const add=db.prepare('INSERT INTO strata_rpc_usage(period,calls) VALUES (?,1) ON CONFLICT(period) DO UPDATE SET calls=calls+1');
 let blockedUntil=0;
 function periods(){const date=new Date(clock()).toISOString();return [date.slice(0,10),date.slice(0,7)];}
 function status(){const [day,month]=periods();return {dailyUsed:read.get(day)?.calls??0,monthlyUsed:read.get(month)?.calls??0,dailyLimit:daily,monthlyLimit:monthly,customRpcAllowed:env.STRATA_RPC_ALLOW_CUSTOM==='true',blockedUntil};}
 async function guardedFetch(endpoint,options){
  const url=new URL(endpoint);
  if(url.href!==publicUrl+'/'&&env.STRATA_RPC_ALLOW_CUSTOM!=='true')throw Error('Custom RPC disabled');
  if(url.protocol!=='https:'||clock()<blockedUntil)throw Error('RPC circuit open');
  db.exec('BEGIN IMMEDIATE');
  try{
   const s=status();if(s.dailyUsed>=daily||s.monthlyUsed>=monthly)throw Error('RPC budget exhausted');
   for(const p of periods())add.run(p);
   db.exec('COMMIT');
  }catch(e){db.exec('ROLLBACK');throw e;}
  const response=await fetcher(url.href,{...options,redirect:'error'});
  if(response.status===429)blockedUntil=clock()+60000;
  return response;
 }
 return {fetch:guardedFetch,status};
}
