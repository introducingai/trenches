import {readFile,stat} from 'node:fs/promises';
import {join} from 'node:path';
import {gunzipSync} from 'node:zlib';
import {sha,identity,decode} from '../../nft/carrier-v1/carrier.mjs';
export const carrierPath='/api/ecosystem/carrier';
const hash=v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v);
const key=i=>[i.chainId,i.collection,i.tokenId,i.state].join(':');
const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Methods':'GET, HEAD, OPTIONS','Cache-Control':'no-store'};
const json=(body,status=200)=>Response.json(body,{status,headers});
export function carrierRegistry(directory){
 let pending;
 return async()=>{
  if(!directory)return null;
  if(!pending)pending=(async()=>{
   const file=join(directory,'index.json');if((await stat(file)).size>16*1024*1024)throw Error('Registry too large');
   const index=JSON.parse(await readFile(file,'utf8'));
   if(index.schema!=='strata/carrier-registry/1'||!Array.isArray(index.entries)||index.entries.length>16000)throw Error('Invalid registry');
   const entries=new Map();
   for(const m of index.entries){
    const id=identity(m.identity),t=m.transport;
    if(m.profile!=='strata/0x-carrier/design/2'||!hash(m.wavSha256)||!hash(m.artworkSha256)||!hash(m.descriptorSha256)||!t||t.encoding!=='gzip'||!hash(t.sha256)||!Number.isSafeInteger(t.bytes)||t.bytes<1||t.bytes>9*1024*1024||!Number.isSafeInteger(t.decodedBytes)||t.decodedBytes<44||t.decodedBytes>9*1024*1024||entries.has(key(id)))throw Error('Invalid entry');
    entries.set(key(id),m);
   }
   return entries;
  })().catch(error=>{pending=undefined;throw error;});
  return pending;
 };
}
export function carrierService(directory){
 const registry=carrierRegistry(directory);
 return async request=>{
  if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
  if(!['GET','HEAD'].includes(request.method))return json({state:'method-not-allowed'},405);
  const url=new URL(request.url),q=url.searchParams;
  const chainId=q.get('chainId'),collection=q.get('collection')?.toLowerCase(),tokenId=q.get('tokenId'),state=q.get('state')??'0';
  const decimal=v=>typeof v==='string'&&/^(0|[1-9]\d{0,77})$/.test(v)&&BigInt(v)<2n**256n;
  if(!decimal(chainId)||chainId==='0'||!decimal(tokenId)||!decimal(state)||!/^0x[0-9a-f]{40}$/.test(collection??'')||/^0x0{40}$/.test(collection)||[...q.keys()].some(k=>!['chainId','collection','tokenId','state','format','sha256'].includes(k))||[...q.keys()].some(k=>q.getAll(k).length!==1))return json({state:'invalid'},400);
  const format=q.get('format')??'json';if(!['json','wav'].includes(format))return json({state:'invalid'},400);
  try{
   const entries=await registry();if(entries===null)return json({state:'not-configured'},503);
   const m=entries.get(key({chainId,collection,tokenId,state}));if(!m)return json({state:'not-registered'},404);
   if(format==='json'){
    const audio=new URL(carrierPath,url.origin);audio.search=new URLSearchParams({chainId,collection,tokenId,state,format:'wav',sha256:m.wavSha256});
    return json({state:'registered',trust:'operator-registered',onchainBindingVerified:false,manifest:m,audioURL:audio.href});
   }
   if(q.get('sha256')!==m.wavSha256)return json({state:'binding-changed'},409);
   const path=join(directory,m.transport.sha256+'.wav.gz');if((await stat(path)).size!==m.transport.bytes)throw Error('Invalid compressed size');
   const compressed=await readFile(path);if(compressed.length!==m.transport.bytes||sha(compressed)!==m.transport.sha256)throw Error('Invalid compressed bytes');
   const wav=gunzipSync(compressed,{maxOutputLength:m.transport.decodedBytes});if(wav.length!==m.transport.decodedBytes)throw Error('Invalid decoded size');
   decode(wav,m,m.profile);
   return new Response(request.method==='HEAD'?null:wav,{headers:{...headers,'Content-Type':'audio/wav','Content-Length':String(wav.length),'X-Content-Type-Options':'nosniff','ETag':'"'+m.wavSha256+'"'}});
  }catch{return json({state:'unavailable'},503);}
 };
}
