import {summarizeKyunStatus} from './kyun-status.mjs';
export function withMatchDesk(base,assets,fleet,pq,kyunFactory,kyunPublisher,pq03) {
  const kyun=kyunFactory(pq,kyunPublisher,fleet);
  return {async fetch(request,env,ctx){
    const pathname=new URL(request.url).pathname;
    if(pathname==='/api/proof/pq03'||pathname.startsWith('/api/proof/pq03/')) return pq03(request,env);
    if(pathname==='/api/proof/pq01/kyun'||pathname.startsWith('/api/proof/pq01/kyun/')) {
      const response=await kyun(request,env);
      const isStatus=pathname==='/api/proof/pq01/kyun'||pathname==='/api/proof/pq01/kyun/ml-dsa-65';
      return request.method==='GET'&&isStatus?summarizeKyunStatus(response):response;
    }
    if(pathname==='/api/proof/pq01'||pathname.startsWith('/api/proof/pq01/')) return pq(request,env);
    if(pathname==='/api/proof/fleet'||pathname.startsWith('/api/proof/fleet/')) return fleet(request,env);
    const route=pathname==='/proof/matches/'||pathname==='/proof/pq-03/'?pathname.slice(0,-1):pathname;
    if(!Object.hasOwn(assets,route)) {
      const response=await base.fetch(request,env,ctx);
      if(request.method!=='GET' || !response.ok || !['/','/index.html','/proof','/proof/','/proof/round-0','/proof/round-1','/proof/round-2'].includes(pathname)) return response;
      let html=(await response.text()).replace(/(<nav aria-label="(?:Main navigation|Proof navigation|Research navigation|Research rounds)">)/,
        '$1<a href="/proof/matches">Fleet matches</a>');
      if(pathname==='/' || pathname==='/index.html') html=html.replace('StrataProof — Press rights research','Strata Proof — Protocol research fleet')
        .replace('Post-quantum<br><em>press rights.</em>','Who signs<br><em>the next action?</em>')
        .replace('An edition opens with eight print rights. Its holders can pass them on or spend them. Follow the agents checking who can sign, how many prints can exist and what each action costs.',
        'The Trenches supplies the works. The research fleet tests post-quantum authorization for print rights, ownership transfers and signed releases.')
        .replace('<a class="button" href="#rounds">Inspect the rounds</a><a href="#work">Enter the challenge</a>',
        '<a class="button" href="/proof/matches">Open fleet matches</a><a href="/proof/matches/charter">Read the working charter</a>')
        .replace('<h2 id="rounds-title">Round ledger</h2>','<h2 id="rounds-title">Press research ledger</h2>');
      const headers=new Headers(response.headers);headers.delete('etag');headers.delete('content-length');
      return new Response(html,{status:response.status,headers});
    }
    const asset=assets[route];
    if(request.method!=='GET' && request.method!=='HEAD')return new Response('Use GET or HEAD.',{status:405,headers:{Allow:'GET, HEAD'}});
    const headers=new Headers({'Content-Type':asset.type,'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin'});
    if(asset.filename)headers.set('Content-Disposition','attachment; filename="'+asset.filename+'"');
    if(asset.type.startsWith('text/html'))headers.set('Content-Security-Policy',"default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'self' https://strata-market.z3c4.chatgpt.site");
    return new Response(request.method==='HEAD'?null:asset.binary?Uint8Array.from(atob(asset.body),ch=>ch.charCodeAt(0)):asset.body,{headers});
  }};
}
