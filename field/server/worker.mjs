import {remoteIndex} from './remote-index.mjs';
import {refreshPublicMint} from './public-mint-refresh.mjs';
import {configuredOwnership,ownershipHttp,ownershipPath} from './ownership-http.mjs';
import {d1OwnershipStore} from './ownership-store.mjs';
import {genesisRecord,genesisPath} from './genesis-record.mjs';
import {canaryRecord, canaryRecordPath} from './canary-record.mjs';
import {activityPath,ecosystemActivity} from './ecosystem-activity.mjs';
import {broadcastRequest,isBroadcastRequest} from './cutroom.mjs';
import { contentType } from './assets.mjs';
import { fieldRequest, json } from './api.mjs';
import { themeRequest } from './theme-service.mjs';
import { pressRequest, d1Press } from './press.mjs';
import { studyRequest, d1Study } from './print-study.mjs';
import { d1Store } from './store.mjs';
import { d1WallStore, wallRequest } from './wall.mjs';
import { makeSurgerySource, surgeryStatus } from './surgery-source.mjs';
import { isWorldPath, worldResponse, toolDocument } from './world.mjs';

// The build provides a static asset map. A fresh D1 session starts on the primary.
export function createWorker(assets) {
  return {
    async scheduled(event,env){
      if(env.STRATA_INDEX_ENABLED!=='true')return;
      await configuredOwnership(env,d1OwnershipStore(env.DB)).refresh('genesis',{maxBlocks:1000,chunkSize:500,maxLogs:1000});
    },
    async fetch(request, env) {
      const url = new URL(request.url);
      const path = url.pathname;
      if(path===ownershipPath+'/refresh'&&url.searchParams.has('collection'))return refreshPublicMint(request,env,d1OwnershipStore(env.DB));
      if(path===ownershipPath+'/refresh')return remoteIndex(request,env);
      if (isWorldPath(path)) return worldResponse(request);
      if (path === ownershipPath || path === ownershipPath+'/health' || path === ownershipPath+'/stats' || path === ownershipPath+'/pair') return ownershipHttp(request,configuredOwnership(env,d1OwnershipStore(env.DB)));
      if (path === genesisPath) {
        if(request.method==='GET' && env.STRATA_INDEX_ENABLED==='true'){
          const row=await d1OwnershipStore(env.DB).load(46630,env.STRATA_GENESIS_TRENCH);
          if(row?.index.state==='projected' && row.index.proof && Date.now()-row.index.observedAt < 900000)
            return Response.json({...row.index.proof,source:'scheduled-chain-read',observedAt:row.index.observedAt},{headers:{'access-control-allow-origin':'*','cache-control':'no-store'}});
        }
        return genesisRecord(request,env);
      }
      if (path.startsWith(canaryRecordPath)) return canaryRecord(request);
      if (path.startsWith('/api/')) {
        try {
          if (path === activityPath) return await ecosystemActivity(request,d1Press(env.DB));
          if (isBroadcastRequest(url)) return await broadcastRequest(request,d1Press(env.DB),d1WallStore(env.DB),env.TRENCHES_COMMISSION_KEY);
          if (path === '/api/themes' || path.startsWith('/api/themes/')) return await themeRequest(request,d1Press(env.DB));
          if (path === '/api/press' || path.startsWith('/api/press/')) return await pressRequest(request,d1Press(env.DB));
          if (path === '/api/print-study' || path.startsWith('/api/print-study/')) return await studyRequest(request,d1Study(env.DB));
          if (path === '/api/wall' || path.startsWith('/api/wall/')) {
            const refreshField = at => fieldRequest(new Request(new URL('/api/state',request.url)),d1Store(env.DB),() => at);
            return await wallRequest(request,d1WallStore(env.DB),makeSurgerySource(env),Date.now,refreshField,env.TRENCHES_COMMISSION_KEY);
          }
          if (path === '/api/surgery/room') return await surgeryStatus(request,makeSurgerySource(env));
          return await fieldRequest(request,d1Store(env.DB));
        }
        catch (error) { console.error('Field store:',error.message); return json({error:'Field records are temporarily unavailable.'},503,{'Retry-After':'5'}); }
      }
      if (!['GET','HEAD'].includes(request.method) || !Object.hasOwn(assets,path)) return new Response('Page not found.',{status:404});
      const [type, content, encoding] = assets[path];
      let body = null;
      if (request.method !== 'HEAD') {
        body = encoding === 'base64' ? Uint8Array.from(atob(content), ch => ch.charCodeAt(0)) : content;
        if (type === 'text/html') body = toolDocument(body, url, request.headers.get('sec-fetch-dest'));
      }
      return new Response(body, {headers:{'content-type':contentType(type),'cache-control':'no-cache','x-content-type-options':'nosniff',...(type === 'text/html' && { vary: 'Sec-Fetch-Dest' })}});
    }
  };
}
