export function createGenesisCache(read,clock=Date.now,{ttl=30000,retry=10000}={}){
 let cached=null,pending=null;
 return async function handle(request){
  if(request.method!=='GET')return read(request);
  if(!pending&&(!cached||clock()>=cached.expires)){
   pending=(async()=>{
    try{
     const response=await read(request);
     const body=await response.json();
     const observedAt=clock();
     cached={body,status:response.status,observedAt,expires:observedAt+(response.ok?ttl:retry)};
    }catch{const observedAt=clock();cached={body:{state:'unavailable'},status:503,observedAt,expires:observedAt+retry};}
   })().finally(()=>{pending=null;});
  }
  if(pending)await pending;
  return Response.json({...cached.body,observedAt:cached.observedAt},{status:cached.status,headers:{'access-control-allow-origin':'*','cache-control':'no-store'}});
 };
}
