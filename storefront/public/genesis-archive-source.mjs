import {genesisHistoryViews} from './genesis-history.mjs';
// No collection archive has been deployed or reviewed yet.
export const archiveSources=Object.freeze([]);
export function archiveSourceForEdition(id,sources=archiveSources){
 const matches=sources.filter(s=>String(s.editionId)===String(id));
 if(matches.length>1)throw Error('Ambiguous archive source');
 return matches[0]??null;
}
export async function loadGenesisHistory(source,fetcher=fetch){
 if(!source)return {state:'not-configured',views:[]};
 try{
  const url=new URL(source.readUrl);
  if(url.protocol!=='https:'||url.username||url.password)throw Error('Invalid source');
  const response=await fetcher(url.href,{credentials:'omit',signal:AbortSignal.timeout(12000)});
  if(!response.ok)throw Error('Archive unavailable');
  const profile=await response.json();
  return {state:'observed',views:genesisHistoryViews(profile,source),profile};
 }catch{return {state:'unavailable',views:[]};}
}
