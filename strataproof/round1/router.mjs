// Route the motion research without changing the previously published fleet installer or receipts.
export function withMotionResearch({base, exchange, predictors, files}) {
  const routes = ['/proof/round-1','/proof/round-1/'];
  const frameOrigin = 'https://strata-market.z3c4.chatgpt.site';
  function serve(asset, method) {
    const headers = new Headers({'Content-Type':asset.type,'Cache-Control':'no-cache',
      'Referrer-Policy':'strict-origin-when-cross-origin','X-Content-Type-Options':'nosniff'});
    if (asset.name) headers.set('Content-Disposition','attachment; filename="'+asset.name+'"');
    if (asset.type.startsWith('text/html')) {
      headers.set('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'self' "+frameOrigin);
    }
    const data = method === 'HEAD' ? null : asset.binary ?
      Uint8Array.from(atob(asset.data), c=>c.charCodeAt(0)) : asset.data;
    return new Response(data,{headers});
  }
  return {async fetch(request,env,ctx) {
    const p = new URL(request.url).pathname;
    if (p==='/api/proof/round-1/predictors' || p.startsWith('/api/proof/round-1/predictors/')) {
      return await predictors(request,env) || new Response('Unknown predictor endpoint',{status:404});
    }
    if (p==='/api/proof/round-1'||p.startsWith('/api/proof/round-1/')) {
      return await exchange(request,env) || new Response('Unknown motion research endpoint',{status:404});
    }
    const asset = files[routes.includes(p) ? '/proof/round-one.html' : p];
    if (asset) {
      if (!['GET','HEAD'].includes(request.method)) return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
      return serve(asset,request.method);
    }
    const prior = await base.fetch(request,env,ctx);
    if (request.method!=='GET'||!prior.ok||!['/','/index.html','/proof','/proof/','/proof/round-0','/proof/round-0/'].includes(p)) return prior;
    const content = (await prior.text()).replace(/(<nav aria-label="(?:Main navigation|Proof navigation)">)/,
      '$1<a href="/proof/round-1">Round 1 · Onchain motion</a>');
    return new Response(content,{headers:prior.headers,status:prior.status});
  }};
}
