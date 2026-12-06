import { themeRegistry } from '../web/theme-catalogue.mjs';
import { fingerprint, canonicalJSON } from '../web/theme-registry.mjs';
import { themeRef, themeRuleOptions, describeThemeRecord, restoreThemeBundle, themeRecord, sealThemeRecord, verifyThemeReceipt } from '../archive/theme-v1/theme-replay-v1.mjs';
import { buildThemeRound } from '../web/theme-game.mjs';

const root = '/api/themes';
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const day = 86400000;
const uuidRoute = /^\/(results|replay)\/([0-9a-f-]{36})$/;
const respond = (body,status=200) => Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
const problem = (error,status=400) => respond({error},status);
const publicStages = ['trial','live'];
const tableBundles = 'CREATE TABLE IF NOT EXISTS theme_bundles (hash TEXT PRIMARY KEY, snapshot TEXT NOT NULL)';
const tableRounds = `CREATE TABLE IF NOT EXISTS theme_commissions (
  seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE, capability TEXT NOT NULL UNIQUE,
  requestSpec TEXT NOT NULL, opened INTEGER NOT NULL, bundleHash TEXT NOT NULL, stage TEXT NOT NULL,
  inputs TEXT NOT NULL, opening TEXT NOT NULL, revised TEXT, result TEXT, hanging TEXT)`;

function activeThemes(registry){
  return registry.list('theme',publicStages).filter(t=>{
    const stages=registry.stage(t)==='live'?['live']:publicStages;
    const components=registry.bundle(t.id,t.version).pins;
    return components.every(p=>stages.includes(registry.stage(registry.resolve(p))));
  });
}
function lookupRef(objects,reference){
  if(typeof reference!=='string')return undefined;
  return objects.find(o=>reference===o.id+'@'+o.version||reference===themeRef(o));
}
function catalogue(registry) {
  const themes=activeThemes(registry).map(theme=>{
    const bundle=registry.bundle(theme.id,theme.version);
    return {...describeThemeRecord(theme),stage:registry.stage(theme),briefs:theme.briefs.map(b=>({id:b.id,title:b.text})),
      ...(theme.interaction?{interaction:theme.interaction}:{}),
      templates:bundle.templates.map(describeThemeRecord),loadouts:bundle.loadouts.map(describeThemeRecord)};
  });
  return {themes,templates:registry.list('template',publicStages).map(describeThemeRecord),
    loadouts:registry.list('loadout',publicStages).map(describeThemeRecord)};
}
const openingPapers=entries=>entries.map(({seat,draft})=>({seat,draft}));
function publicRound(row,bundle) {
  const revised=row.revised?JSON.parse(row.revised):null, opening=JSON.parse(row.opening);
  return {id:row.id,phase:revised?'revised':'draft',theme:{...describeThemeRecord(bundle.theme),stage:row.stage},
    brief:opening.brief,...(revised?{rule:revised.rule,ruleId:revised.ruleId}:opening.ruleOptions?{ruleOptions:opening.ruleOptions}:{}),entries:revised?
      revised.entries.map(({seat,draft,recipe})=>({seat,draft,recipe})):opening.entries};
}
async function readBody(request) {
  if(Number(request.headers.get('content-length'))>2048)return {error:problem('Request too large.',413)};
  const raw=await request.text();
  if(new TextEncoder().encode(raw).length>2048)return {error:problem('Request too large.',413)};
  try {
    const body=JSON.parse(raw);
    if(body&&typeof body==='object'&&!Array.isArray(body))return {body};
  } catch {}
  return {error:problem('Provide a JSON object.')};
}
function pinnedSnapshot(registry,bundle) {
  return {schema:'trenches/theme-bundle/1',pins:bundle.pins,objects:registry.records(bundle.pins)};
}
async function storedBundle(db,row) {
  const stored=await db.first('SELECT snapshot FROM theme_bundles WHERE hash=?',row.bundleHash);
  if(!stored)throw Error('Archived component bundle is missing.');
  const snapshot=JSON.parse(stored.snapshot);
  return restoreThemeBundle(snapshot,row.bundleHash);
}
const allowedKeys=(obj,keys)=>Object.keys(obj).every(k=>keys.includes(k));
function chooseTheme(body,registry) {
  if(!allowedKeys(body,['themeId','version','briefId','templateId','loadoutIds','requestKey']))
    return {error:problem('Unknown commission field.')};
  const themes=activeThemes(registry).filter(t=>t.id===body.themeId||t.id+'@'+t.version===body.themeId);
  const theme=body.version===undefined?themes.sort((a,b)=>b.version-a.version)[0]:themes.find(t=>t.version===body.version);
  if(!theme)return {error:problem('Choose a current trial or live theme revision.')};
  if(!theme.briefs.some(b=>b.id===body.briefId))return {error:problem('Choose a brief from this theme.')};
  const bundle=registry.bundle(theme.id,theme.version);
  const template=lookupRef(bundle.templates,body.templateId);
  if(body.templateId!==undefined&&!template)return {error:problem('Choose an unambiguous template revision supported by this theme.')};
  const loadouts=Array.isArray(body.loadoutIds)?body.loadoutIds.map(id=>lookupRef(bundle.loadouts,id)):null;
  if(body.loadoutIds!==undefined&&(!loadouts||loadouts.length!==4||loadouts.includes(undefined)||
    new Set(loadouts.map(o=>o.id)).size!==4))
    return {error:problem('Choose four different resident loadouts supported by this theme.')};
  return {bundle,stage:registry.stage(theme),templateId:template?themeRef(template):undefined,loadoutIds:loadouts?.map(themeRef)};
}
const findByKey=(db,capability)=>db.first('SELECT * FROM theme_commissions WHERE capability=?',capability);
async function start(db,registry,body,now,entropy) {
  if(body.requestKey!==undefined&&(typeof body.requestKey!=='string'||!uuid.test(body.requestKey)))
    return problem('The request key must be a random UUID.');
  const key=body.requestKey??entropy.randomUUID(),capability=fingerprint(key);
  const {requestKey,...spec}=body;
  let requestSpec;
  try { requestSpec=canonicalJSON(spec); } catch { return problem('Invalid commission parameters.'); }
  const existing=await findByKey(db,capability);
  async function resume(row,code) {
    if(row.requestSpec!==requestSpec)return problem('This key already opened a different commission.',409);
    if(!row.result&&now-row.opened>day)return problem('This commission expired.',410);
    const bundle=await storedBundle(db,row);
    return respond({...publicRound(row,bundle),key},code);
  }
  if(existing)return resume(existing,200);
  const {bundle,stage,templateId,loadoutIds,error}=chooseTheme(body,registry);
  if(error)return error;
  const random=entropy.getRandomValues(new Uint32Array(5));
  const inputs={seed:random[0]*1048576+(random[1]>>>12),briefId:body.briefId,
    editionIds:[1+4*(random[2]%1000),2+4*(random[3]%1000),3,4+4*(random[4]%1000)],
    ...(templateId?{templateId}:{}),...(loadoutIds?{loadoutIds}:{})};
  const opening=buildThemeRound(bundle,inputs,'draft'), bundleHash=fingerprint(bundle.pins);
  const id=entropy.randomUUID();
  await db.run('INSERT OR IGNORE INTO theme_bundles(hash,snapshot) VALUES(?,?)',
    bundleHash,JSON.stringify(pinnedSnapshot(registry,bundle)));
  await db.run('DELETE FROM theme_commissions WHERE result IS NULL AND opened<?',now-day);
  await db.run(`INSERT INTO theme_commissions(id,capability,requestSpec,opened,bundleHash,stage,inputs,opening)
    VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(capability) DO NOTHING`,id,capability,requestSpec,now,bundleHash,stage,
    JSON.stringify(inputs),JSON.stringify({brief:opening.brief,entries:openingPapers(opening.entries),ruleOptions:themeRuleOptions(bundle,inputs.seed)}));
  const row=await findByKey(db,capability);
  return resume(row,row.id===id?201:200);
}

function hanging(result,publishedAt) {
  const {record:r,receiptSha256}=result;
  const winners=r.winners.map(seat=>{
    const e=r.entries.find(x=>x.seat===seat);
    return {seat,recipe:e.recipe,editionId:e.editionId,sceneId:e.sceneId,loadoutId:e.loadoutId,
      templateId:e.templateId,credits:e.credits};
  });
  return {id:r.id,trialRound:r.trialRound,theme:r.theme,brief:r.brief,winners,publishedAt:new Date(publishedAt).toISOString(),
    bundleSha256:r.bundleSha256,receiptSha256};
}
export async function themeRequest(request,db,registry=themeRegistry,clock=Date.now,entropy=crypto) {
  const url=new URL(request.url),path=url.pathname.slice(root.length),method=request.method;
  if(method==='GET'&&(path===''||path==='/'))return respond(catalogue(registry));
  if(method==='POST'&&request.headers.has('Origin')&&url.origin!==request.headers.get('Origin'))
    return problem('Origin mismatch.',403);
  const resultPath=uuidRoute.exec(path);
  const bundlePath=/^\/bundles\/([a-f0-9]{64})$/.exec(path);
  if(!(method==='GET'&&(path==='/archive'||bundlePath||resultPath&&uuid.test(resultPath[2])))&&
     !(method==='POST'&&['/start','/revise','/vote'].includes(path)))return problem('Unknown theme action.',404);
  await db.run(tableBundles);await db.run(tableRounds);
  if(bundlePath){
    const row=await db.first('SELECT snapshot FROM theme_bundles WHERE hash=?',bundlePath[1]);
    return row?respond(JSON.parse(row.snapshot)):problem('Unknown component bundle.',404);
  }
  if(resultPath) {
    const row=await db.first('SELECT result,bundleHash FROM theme_commissions WHERE id=?',resultPath[2]);
    if(!row?.result)return problem('There is no settled theme round at this address.',404);
    const result=JSON.parse(row.result);
    if(resultPath[1]==='results')return respond(result);
    const data=await db.first('SELECT snapshot FROM theme_bundles WHERE hash=?',row.bundleHash);
    if(!data)throw Error('Archived component bundle is missing.');
    await verifyThemeReceipt(result,JSON.parse(data.snapshot));
    return respond({verified:true,id:result.record.id,receiptSha256:result.receiptSha256,
      bundleSha256:row.bundleHash,winners:result.record.winners});
  }
  if(path==='/archive') {
    const before=url.searchParams.get('before');
    if(before!==null&&(!/^[1-9]\d*$/.test(before)||!Number.isSafeInteger(Number(before))))
      return problem('Invalid archive cursor.');
    const row=await db.first(`SELECT json_group_array(json(hanging)) AS items FROM
      (SELECT hanging FROM theme_commissions WHERE hanging IS NOT NULL AND seq<? ORDER BY seq DESC LIMIT 21)`,
      before===null?Number.MAX_SAFE_INTEGER:Number(before));
    const items=JSON.parse(row.items),more=items.length>20;
    if(more)items.pop();
    return respond({items,nextBefore:more?items.at(-1).trialRound:null});
  }
  const {body,error}=await readBody(request);
  if(error)return error;
  const now=clock();
  if(path==='/start')return start(db,registry,body,now,entropy);
  const keys=path==='/vote'?['id','key','picks']:['id','key','ruleId'];
  if(!allowedKeys(body,keys)||typeof body.id!=='string'||!uuid.test(body.id)||typeof body.key!=='string'||!uuid.test(body.key))
    return problem('Valid commission credentials are required.');
  const row=await db.first('SELECT * FROM theme_commissions WHERE id=? AND capability=?',body.id,fingerprint(body.key));
  if(!row)return problem('Unknown commission.',403);
  if(!row.result&&now-row.opened>day)return problem('This commission expired.',410);
  const bundle=await storedBundle(db,row);
  if(path==='/revise') {
    const initial=JSON.parse(row.opening),inputs=JSON.parse(row.inputs),choice=body.ruleId;
    if(initial.ruleOptions){
      if(choice===undefined&&!row.revised)return problem('Choose one of the two offered halfway rules.');
      if(choice!==undefined&&!initial.ruleOptions.some(r=>r.id===choice))return problem('Unknown halfway rule for this commission.');
      if(row.revised&&choice!==undefined&&choice!==inputs.ruleId)return problem('A different halfway rule was already selected.',409);
    }else if(choice!==undefined)return problem('This theme uses a seeded halfway rule.');
    if(row.revised)return respond(publicRound(row,bundle));
    if(choice!==undefined)inputs.ruleId=choice;
    const revised=buildThemeRound(bundle,inputs,'revised');
    if(revised.brief!==initial.brief||canonicalJSON(openingPapers(revised.entries))!==canonicalJSON(initial.entries))
      throw Error('The committed opening changed.');
    await db.run('UPDATE theme_commissions SET revised=?,inputs=? WHERE id=? AND revised IS NULL AND result IS NULL',
      JSON.stringify(revised),JSON.stringify(inputs),row.id);
    const saved=await findByKey(db,row.capability);
    if(!saved)return problem('This commission expired.',410);
    if(choice!==undefined&&JSON.parse(saved.inputs).ruleId!==choice)return problem('A different halfway rule was already selected.',409);
    return respond(publicRound(saved,bundle));
  }
  if(!row.revised)return problem('Reveal the halfway work before voting.',409);
  if(!Array.isArray(body.picks)||body.picks.length!==3||new Set(body.picks).size!==3||
    !body.picks.every(s=>['A','B','C','D'].includes(s)))return problem('Rank three different papers.');
  if(!row.result) {
    const result=await sealThemeRecord(themeRecord(row,bundle,JSON.parse(row.revised),body.picks));
    await db.run('UPDATE theme_commissions SET result=?,hanging=? WHERE id=? AND result IS NULL',
      JSON.stringify(result),JSON.stringify(hanging(result,now)),row.id);
  }
  const saved=await db.first('SELECT result FROM theme_commissions WHERE id=?',row.id);
  if(!saved?.result)return problem('This commission expired.',410);
  const result=JSON.parse(saved.result);
  const savedPicks=result.record.votes.find(v=>v.seat==='guest')?.picks;
  if(canonicalJSON(savedPicks)!==canonicalJSON(body.picks))return problem('A different ranking already settled this round.',409);
  return respond(result);
}
