const MAX=9*1024*1024;
const digest=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
export function carrierQuery(asset,origin){
 const url=new URL('/api/ecosystem/carrier',origin);
 url.search=new URLSearchParams({chainId:String(asset.chainId),collection:asset.address.toLowerCase(),tokenId:String(asset.tokenId),state:'0'});return url;
}
export function validateRegistration(data,asset){
 const m=data?.manifest,id=m?.identity,t=m?.transport;
 if(data?.state!=='registered'||data.trust!=='operator-registered'||data.onchainBindingVerified!==false||m?.profile!=='strata/0x-carrier/design/2'||String(id?.chainId)!==String(asset.chainId)||id?.collection!==asset.address.toLowerCase()||String(id?.tokenId)!==String(asset.tokenId)||id?.state!=='0'||!['trench','resident'].includes(id.kind)||(asset.kind&&id.kind!==asset.kind))throw Error('Carrier identity mismatch');
 if(asset.paired&&(id.pairedCollection!==asset.paired.address.toLowerCase()||id.pairedTokenId!==String(asset.paired.tokenId)))throw Error('Paired carrier mismatch');
 if(![m.wavSha256,m.artworkSha256,m.descriptorSha256].every(v=>typeof v==='string'&&/^[0-9a-f]{64}$/.test(v))||!Number.isInteger(t?.decodedBytes)||t.decodedBytes<44||t.decodedBytes>MAX)throw Error('Invalid carrier manifest');
 return m;
}
export async function boundedBytes(response,maximum){
 if(!response.ok)throw Error('Carrier unavailable');
 const length=response.headers.get('content-length');if(length!==null&&(!/^\d+$/.test(length)||Number(length)>maximum))throw Error('Carrier too large');
 if(!response.body)throw Error('Missing carrier body');
 const reader=response.body.getReader(),chunks=[];let size=0;
 try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.length;if(size>maximum)throw Error('Carrier too large');chunks.push(value);}}
 catch(error){await reader.cancel();throw error;}
 finally{reader.releaseLock();}
 const bytes=new Uint8Array(size);let offset=0;for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}return bytes;
}
export function mountCarrier(card,asset,origin){
 const panel=document.createElement('section'),label=document.createElement('p'),button=document.createElement('button');
 panel.className='carrier-panel';label.textContent='Strata 0x Carrier';button.type='button';button.textContent=asset.kind==='resident'?'Load resident audio':'Load trench audio';button.style.minHeight='44px';panel.append(label,button);card.append(panel);
 let objectURL,disposed=false,controller,audio;
 button.onclick=async()=>{
  button.disabled=true;label.textContent='Checking carrier registration…';controller=new AbortController();const timer=setTimeout(()=>controller.abort(),15000);
  try{
   const url=carrierQuery(asset,origin),response=await fetch(url,{credentials:'omit',signal:controller.signal});
   if([404,503].includes(response.status)){
    const d=JSON.parse(new TextDecoder().decode(await boundedBytes(new Response(response.body,{headers:response.headers}),65536)));
    throw Error(d.state==='not-registered'?'No carrier registered for this NFT.':d.state==='not-configured'?'Carrier service is not configured.':'Carrier service is unavailable.');
   }
   const data=JSON.parse(new TextDecoder().decode(await boundedBytes(response,65536))),manifest=validateRegistration(data,asset);
   url.searchParams.set('format','wav');url.searchParams.set('sha256',manifest.wavSha256);
   const bytes=await boundedBytes(await fetch(url,{credentials:'omit',signal:controller.signal}),manifest.transport.decodedBytes);
   if(bytes.length!==manifest.transport.decodedBytes||await digest(bytes)!==manifest.wavSha256)throw Error('Carrier hash mismatch. Playback blocked.');
   if(disposed)return;
   objectURL=URL.createObjectURL(new Blob([bytes],{type:'audio/wav'}));audio=document.createElement('audio');audio.controls=true;audio.preload='none';audio.volume=.2;audio.src=objectURL;audio.setAttribute('aria-label',asset.kind==='resident'?'Resident trait score':'Trench geometry audio');audio.style.maxWidth='100%';
   label.textContent='Carrier bytes match the registry. Operator-registered; onchain binding unverified.';
   button.hidden=true;panel.append(audio);
   const download=document.createElement('a');download.href=objectURL;download.download='strata-'+asset.tokenId+'.wav';download.textContent='Download carrier';panel.append(download);
  }catch(error){if(!disposed)label.textContent=error.name==='AbortError'?'Carrier request timed out.':error.message;}
  finally{clearTimeout(timer);if(!disposed)button.disabled=false;}
 };
 return ()=>{disposed=true;controller?.abort();audio?.pause();if(objectURL)URL.revokeObjectURL(objectURL);panel.remove();};
}
