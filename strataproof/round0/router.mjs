const market = 'https://strata-market.z3c4.chatgpt.site';
const contentPolicy = [
  "default-src 'none'", "script-src 'self'", "style-src 'self'", "connect-src 'self'",
  "img-src 'self' data:", "font-src 'self'", "base-uri 'none'", "form-action 'self'",
  "frame-ancestors 'self' " + market
].join('; ');

function resource(asset, method) {
  const headers = new Headers({
    'Content-Type': asset.type, 'Cache-Control': 'no-cache',
    'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin'
  });
  if (asset.name) headers.set('Content-Disposition','attachment; filename="' + asset.name + '"');
  if (asset.type.startsWith('text/html')) headers.set('Content-Security-Policy',contentPolicy);
  const body = method === 'HEAD' ? null : asset.binary
    ? Uint8Array.from(atob(asset.data), character => character.charCodeAt(0)) : asset.data;
  return new Response(body,{headers});
}

export function withRoundZero({legacy, files, round, proposals}) {
  return { async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;
    if (path === '/api/proof/problems') return proposals(request,env);
    if (path === '/api/proof/round-0' || path.startsWith('/api/proof/round-0/')) {
      return await round(request,env,ctx) || new Response('Unknown round endpoint',{status:404});
    }
    const isWatch = ['/proof','/proof/','/proof/round-0','/proof/round-0/'].includes(path);
    const asset = files[isWatch ? '/proof-watch.html' : path];
    if (asset) {
      if (request.method !== 'GET' && request.method !== 'HEAD') {
        return new Response('Method not allowed',{status:405,headers:{Allow:'GET, HEAD'}});
      }
      return resource(asset,request.method);
    }
    const res = await legacy.fetch(request,env,ctx);
    if ((path === '/' || path === '/index.html') && request.method === 'GET' && res.ok) {
      const html = (await res.text()).replace('<a href="#rounds">Rounds</a>',
        '<a href="/proof/round-0">Watch Round 0</a><a href="#rounds">Rounds</a>');
      return new Response(html,{headers:res.headers,status:res.status});
    }
    return res;
  }};
}
