import {originalBriefs,originalRoles,originalRound,openingRound,originalGameRound,originalRules,originalResult,renderRecipe} from '../web/press-versions.mjs';

const hostEdition=3;
const response=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
const hex=bytes=>'0x'+Array.from(new Uint8Array(bytes),n=>n.toString(16).padStart(2,'0')).join('');
const hash=async text=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)));
const schema='CREATE TABLE IF NOT EXISTS press_games (seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT UNIQUE NOT NULL, capability TEXT NOT NULL, opened INTEGER NOT NULL, round TEXT NOT NULL, result TEXT)';
const lifetime=24*60*60*1000;
export function localPress(db){
  return {run:(s,...p)=>db.prepare(s).run(...p),first:(s,...p)=>db.prepare(s).get(...p)};
}
export function d1Press(binding){
  const db=binding.withSession?.('first-primary')??binding;
  const query=(s,p)=>p.length?db.prepare(s).bind(...p):db.prepare(s);
  return {run:(s,...p)=>query(s,p).run(),first:(s,...p)=>query(s,p).first()};
}
const openingPapers=round=>round.entries.map(({seat,draft})=>({seat,draft}));
function publicRound(round){
  const opening=round.phase==='draft';
  return {hostEdition,...(round.phase?{phase:round.phase}:{}),...(round.sponsorship?{sponsorship:round.sponsorship}:{}),
    brief:round.brief,...(opening?{}:{rule:round.rule}),motif:round.motif,
    entries:opening?openingPapers(round):round.entries.map(({seat,draft,recipe})=>({seat,draft,recipe}))};
}
async function revealRevision(db,row,round){
  if(round.phase!=='draft')return response(publicRound(round));
  const revised=originalGameRound(round.version,round);
  if(JSON.stringify(openingPapers(revised))!==JSON.stringify(openingPapers(round)))
    throw Error('Halfway revision changed a committed opening draft.');
  revised.phase='revised';
  if(round.sponsorship)revised.sponsorship=round.sponsorship;
  // Retried or concurrent reveals use the same saved papers. Never overwrite a settlement.
  await db.run('UPDATE press_games SET round=? WHERE id=? AND round=? AND result IS NULL',
    JSON.stringify(revised),row.id,row.round);
  const saved=await db.first('SELECT round FROM press_games WHERE id=?',row.id);
  return saved?response(publicRound(JSON.parse(saved.round))):response({error:'This ballot has expired.'},410);
}
async function settle(row,picks){
  const round=JSON.parse(row.round), ballot=originalResult(round,picks);
  const entries=await Promise.all(round.entries.map(async e=>({...e,roleIndex:originalRoles.indexOf(e.role),
    svgSha256:await hash(renderRecipe(e.recipe))})));
  const schemaVersion=round.version??1;
  const record={schema:'trenches/press-result/'+schemaVersion,id:row.id,fieldRound:row.seq,hostEdition,seed:round.seed,editionIds:round.editionIds,
    brief:round.brief,rule:round.rule,motif:round.motif,...(round.sponsorship?{sponsorship:round.sponsorship}:{}),entries,...ballot};
  return {record,receiptSha256:await hash(JSON.stringify(record))};
}
export async function pressRequest(request,db){
  const url=new URL(request.url),path=url.pathname.slice('/api/press'.length),method=request.method;
  if(method==='GET'&&path==='')return response({briefs:originalBriefs,hostEdition});
  if(method==='POST'&&request.headers.has('Origin')&&request.headers.get('Origin')!==url.origin)return response({error:'Origin mismatch'},403);
  await db.run(schema);
  if(method==='GET'&&/^\/results\/[0-9a-f-]{36}$/.test(path)){
    const row=await db.first('SELECT result FROM press_games WHERE id=?',path.slice(9));
    return row?.result?response(JSON.parse(row.result)):response({error:'No settled round at this address.'},404);
  }
  if(method!=='POST'||!['/start','/revise','/vote'].includes(path))return response({error:'Unknown press action'},404);
  if(Number(request.headers.get('content-length'))>2048)return response({error:'Request too large'},413);
  let data;
  try{const raw=await request.text();if(raw.length>2048)return response({error:'Request too large'},413);data=JSON.parse(raw);}catch{return response({error:'Invalid JSON'},400);}
  if(!data||typeof data!=='object')return response({error:'Invalid request'},400);
  if(path==='/start'){
    if(!originalBriefs.includes(data.brief))return response({error:'Choose a listed brief.'},400);
    const witness=db.sponsor?.next();
    const brief=witness?.brief??data.brief;
    const [a,b,c,d,vandal,splicer,captionist]=crypto.getRandomValues(new Uint32Array(7));
    const editionIds=[1+4*(vandal%1000),2+4*(splicer%1000),hostEdition,4+4*(captionist%1000)];
    const generator=data.staged===true?openingRound:originalRound;
    const round=generator({seed:a*1048576+(b>>>12),editionIds,brief,rule:originalRules[c%originalRules.length],
      motif:['bowl','chair','radio','banner'][d%4]});
    if(data.staged===true)round.phase='draft';
    const id=crypto.randomUUID(),key=crypto.randomUUID(),now=Date.now();
    await db.run('DELETE FROM press_games WHERE result IS NULL AND opened<?',now-lifetime);
    const capability=await hash(key);
    if(witness){
      round.sponsorship={...witness,pressRoundId:id};
      if(!db.sponsor.open(witness,{id,capability,opened:now,round:JSON.stringify(round)}))
        return response({error:'This sponsored brief was already commissioned. Open the press again.'},409);
    }else{
      await db.run('INSERT INTO press_games(id,capability,opened,round) VALUES(?,?,?,?)',id,capability,now,JSON.stringify(round));
    }
    return response({id,key,...publicRound(round)},201);
  }
  if(typeof data.id!=='string'||typeof data.key!=='string')return response({error:'Ballot credentials required.'},400);
  if(path==='/vote'&&(!Array.isArray(data.picks)||data.picks.length!==3||
     new Set(data.picks).size!==3||data.picks.some(s=>!['A','B','C','D'].includes(s))))return response({error:'Rank three different papers.'},400);
  const row=await db.first('SELECT * FROM press_games WHERE id=?',data.id);
  if(!row||row.capability!==await hash(data.key))return response({error:'Unknown ballot'},403);
  if(!row.result&&Date.now()-row.opened>lifetime)return response({error:'This ballot has expired.'},410);
  const round=JSON.parse(row.round);
  if(path==='/revise')return revealRevision(db,row,round);
  if(round.phase==='draft')return response({error:'Reveal the halfway revision before voting.'},409);
  if(!row.result){
    const result=await settle(row,data.picks);
    await db.run('UPDATE press_games SET result=? WHERE id=? AND result IS NULL',JSON.stringify(result),row.id);
  }
  const stored=JSON.parse((await db.first('SELECT result FROM press_games WHERE id=?',row.id)).result);
  if(stored.record.votes.at(-1).picks.join()!==data.picks.join())return response({error:'A different ballot already settled this round.'},409);
  return response(stored);
}
