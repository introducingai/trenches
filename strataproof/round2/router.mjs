export function withPhotography({base,desk,files}) {
  const origin='https://strata-market.z3c4.chatgpt.site';
  const page='/proof/round-2';
  const homepages=new Set(['/','/index.html','/proof','/proof/','/proof/round-0','/proof/round-0/','/proof/round-1','/proof/round-1/']);
  return {async fetch(request,env,ctx){
    const pathname=new URL(request.url).pathname;
    if (pathname==='/api/proof/round-2' || pathname.startsWith('/api/proof/round-2/')) return desk(request,env);
    const canonical=pathname===page || pathname===page+'/' ? page+'/web/index.html' : pathname;
    const entry=Object.hasOwn(files,canonical) && files[canonical];
    if (entry) {
      if (!['GET','HEAD'].includes(request.method)) return new Response('Use GET or HEAD.',{status:405,headers:{allow:'GET, HEAD'}});
      const headers=new Headers({'content-type':entry.type,'x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin','cache-control':'no-cache'});
      if(entry.name) headers.set('content-disposition','attachment; filename="'+entry.name+'"');
      if(entry.type.startsWith('text/html')) headers.set('content-security-policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' "+origin);
      return new Response(request.method==='HEAD' ? null : entry.binary ? Uint8Array.from(atob(entry.data),s=>s.charCodeAt(0)) : entry.data,{headers});
    }
    if (pathname.startsWith(page+'/')) return new Response('Unknown photographic research asset.',{status:404});
    const previous=await base.fetch(request,env,ctx);
    if (request.method!=='GET'||!homepages.has(pathname)||!previous.ok) return previous;
    const body=(await previous.text()).replace(/(<nav aria-label="(?:Main navigation|Proof navigation|Research navigation)">)/,
      '$1<a href="/proof/round-2">Round 2 · Photography</a>');
    const headers=new Headers(previous.headers); headers.delete('content-length');headers.delete('etag');
    return new Response(body,{status:previous.status,headers});
  }};
}
