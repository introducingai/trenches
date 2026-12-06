import {createGenesisCache} from './genesis-cache.mjs';
import {createRpcBudget} from './rpc-budget.mjs';
import {localGenesisArchiveStore} from './genesis-archive-store.mjs';
import {genesisArchiveHttp,genesisArchivePath} from './genesis-archive-http.mjs';
import {configuredOwnership,ownershipHttp,ownershipPath} from './ownership-http.mjs';
import {localOwnershipStore} from './ownership-store.mjs';
import {genesisRecord,genesisPath} from './genesis-record.mjs';
import {canaryRecord, canaryRecordPath} from './canary-record.mjs';
import {activityPath,ecosystemActivity} from './ecosystem-activity.mjs';
import {broadcastRequest,isBroadcastRequest,maxBroadcastBody,broadcastPath} from './cutroom.mjs';
import { fileTypes, notes, pages, contentType } from './assets.mjs';
import { readingPage } from './reader.mjs';
import http from 'node:http';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { DatabaseSync } from 'node:sqlite';
import { mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { localStore } from './local-store.mjs';
import { fieldRequest } from './api.mjs';
import {localSponsors} from './sponsor.mjs';
import { themeRequest } from './theme-service.mjs';
import { pressRequest, localPress } from './press.mjs';
import { studyRequest, localStudy } from './print-study.mjs';
import { localWallStore, wallRequest } from './wall.mjs';
import { makeSurgerySource, surgeryStatus } from './surgery-source.mjs';
import { isWorldPath, worldResponse, toolDocument } from './world.mjs';

const project = fileURLToPath(new URL('../',import.meta.url));
const dataDir = process.env.TRENCHES_DATA_DIR || path.join(project,'.trenches');
await mkdir(dataDir,{recursive:true});
const database = new DatabaseSync(path.join(dataDir,'field.sqlite'));
const store = localStore(database);
const rpcBudget=createRpcBudget(database,process.env);
const cachedGenesis=createGenesisCache(req=>genesisRecord(req,process.env,rpcBudget.fetch));
const ownership= configuredOwnership(process.env,localOwnershipStore(database),rpcBudget.fetch);
const cachedHealth=createGenesisCache(req=>ownershipHttp(req,ownership),Date.now,{ttl:60000,retry:15000});
const wall = localWallStore(database);
const printStudy = localStudy(database);
const pilot = process.env.TRENCHES_LOCAL === '1';
const press=localPress(database);
if(pilot && process.env.TRENCHES_SUPPLY_STUDY==='1')press.sponsor=localSponsors(database);
const fieldApi = request => fieldRequest(request,store,Date.now,pilot ? [] : undefined);
const game = makeSurgerySource(process.env);
const argv = process.argv.slice(2);
const option = name => argv.includes(name) ? argv[argv.indexOf(name)+1] : undefined;
const port = Number(option('--port') || process.env.PORT || 3000);
const host = option('--hostname') || option('--host') || process.env.HOST || '127.0.0.1';
const server = http.createServer(async (input, output) => {
  try {
    const target = new URL(input.url,'http://' + input.headers.host);
    if (isWorldPath(target.pathname)) {
      const result = await worldResponse(new Request(target, { method: input.method, headers: input.headers }));
      output.writeHead(result.status, Object.fromEntries(result.headers));
      if (result.body) await pipeline(Readable.fromWeb(result.body), output);
      else output.end();
      return;
    }
    if (target.pathname.startsWith('/api/')) {
      const isUpload = target.pathname===broadcastPath&&target.searchParams.get('broadcast')==='1';
      if(isUpload && (!process.env.TRENCHES_COMMISSION_KEY || input.headers.authorization!=='Bearer '+process.env.TRENCHES_COMMISSION_KEY)){
        output.writeHead(403).end();return;
      }
      const bodyLimit=isUpload?maxBroadcastBody:2048;
      const chunks = [];
      let size = 0;
      for await (const piece of input) { size += piece.length; if (size > bodyLimit) {output.writeHead(413).end(); return;} chunks.push(piece); }
      const origin = input.headers.origin;
      // Browser preview proxies can end TLS before this loopback-only Node listener.
      if (origin && new URL(origin).host === target.host) target.protocol = new URL(origin).protocol;
      const req = new Request(target, {method:input.method,headers:input.headers,body:chunks.length ? Buffer.concat(chunks) : undefined});
      let result;
      if (target.pathname === ownershipPath+'/rpc-budget') {
        result = Response.json(rpcBudget.status(),{headers:{'cache-control':'no-store'}});
      } else if (target.pathname === ownershipPath || target.pathname === ownershipPath+'/health' || target.pathname === ownershipPath+'/stats') {
        result = target.pathname===ownershipPath+'/health'?await cachedHealth(req):await ownershipHttp(req,ownership);
      } else if (target.pathname === genesisArchivePath) {
        result=await genesisArchiveHttp(req,process.env,async pins=>{
          const {readGenesisRpc}=await import('../../nft/scripts/genesis-archive-rpc.mjs');
          const profile=await readGenesisRpc(pins);
          if(process.env.GENESIS_ARCHIVE_CACHE_ENABLED==='true'){
            try{localGenesisArchiveStore(database).save(profile);}
            catch{console.error('Genesis archive observation cache unavailable');}
          }
          return profile;
        });
      } else if (target.pathname === genesisPath) {
        result = await cachedGenesis(req);
      } else if (target.pathname.startsWith(canaryRecordPath)) {
        result = await canaryRecord(req);
      } else if (target.pathname === activityPath) {
        result = await ecosystemActivity(req,press);
      } else if (isBroadcastRequest(target)) {
        result = await broadcastRequest(req,press,wall,process.env.TRENCHES_COMMISSION_KEY);
      } else if (target.pathname === '/api/themes' || target.pathname.startsWith('/api/themes/')) {
        result = await themeRequest(req,press);
      } else if (target.pathname === '/api/press' || target.pathname.startsWith('/api/press/')) {
        result = await pressRequest(req,press);
      } else if (target.pathname === '/api/print-study' || target.pathname.startsWith('/api/print-study/')) {
        result = await studyRequest(req,printStudy);
      } else if (target.pathname === '/api/wall' || target.pathname.startsWith('/api/wall/')) {
        const refreshField = at => fieldRequest(new Request(new URL('/api/state',req.url)),store,() => at);
        result = await wallRequest(req,wall,game,Date.now,refreshField,process.env.TRENCHES_COMMISSION_KEY);
      } else if (target.pathname === '/api/surgery/room') {
        result = await surgeryStatus(req,game);
      } else {
        result = await fieldApi(req);
      }
      output.writeHead(result.status,Object.fromEntries(result.headers));
      output.end(Buffer.from(await result.arrayBuffer()));
    } else {
      if (!['GET','HEAD'].includes(input.method)) {output.writeHead(405).end();return;}
      const publicPath = Object.hasOwn(pages,target.pathname) ? pages[target.pathname] : target.pathname;
      const filename = publicPath.slice(1);
      const type = fileTypes[path.extname(filename).slice(1)];
      const note = Object.hasOwn(notes,publicPath) && notes[publicPath];
      if (!note && (!/^[a-z0-9-]+\.[a-z]+$/.test(filename) || !type)) {
        output.writeHead(404).end();return;
      }
      let body;
      try {
        body = await readFile(note ? path.join(project,note) : path.join(project,'web',filename));
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        output.writeHead(404).end();return;
      }
      if (pilot && ['surgery.html','surgery.mjs','wall-view.mjs'].includes(filename)) {
        body = body.toString().replaceAll('https://meme-surgery-workflow.z3c4.chatgpt.site','http://127.0.0.1:8787');
      }
      if (note) body = readingPage(body.toString('utf8'));
      const isDocument = type === 'text/html' || note;
      if (isDocument) body = toolDocument(body.toString(), target, input.headers['sec-fetch-dest']);
      output.writeHead(200,{'Content-Type':contentType(note ? 'text/html' : type),'Cache-Control':'no-cache',...(isDocument && { Vary: 'Sec-Fetch-Dest' })});
      output.end(input.method === 'HEAD' ? undefined : body);
    }
  } catch (error) {
    // Navigating away can close a model or texture stream during the fetch.
    if (output.destroyed) return;
    console.error(error.message);
    if (output.headersSent) output.destroy();
    else output.writeHead(500).end('Field unavailable.');
  }
});
let ticking = false;
async function tick() {
  if (ticking) return;
  ticking = true;
  try { await fieldApi(new Request('http://localhost/api/state')); }
  catch (error) { console.error('Field clock:',error.message); }
  finally { ticking = false; }
}
await tick();
const timer = setInterval(tick,10000);
let indexing=false,nextIndexAt=0;
async function indexTick(){
 if(indexing||process.env.STRATA_INDEX_ENABLED!=='true'||Date.now()<nextIndexAt)return;
 indexing=true;
 try{
 const result=await ownership.refresh('genesis',{maxBlocks:20000,chunkSize:2000,maxLogs:1000});
 nextIndexAt=Date.now()+(result.state==='unchanged'?300000:60000);
 }
 catch{nextIndexAt=Date.now()+300000;console.error('Strata index refresh unavailable');}
 finally{indexing=false;}
}
const indexTimer=setInterval(indexTick,60000);
server.listen(port,host,() => console.log('Field rehearsal listening on ' + host + ':' + port));
for (const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>{clearInterval(timer);clearInterval(indexTimer);server.close(()=>database.close());});
