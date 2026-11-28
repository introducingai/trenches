import {materials} from './study-materials.mjs';
import {courtMaterials} from './court-study-materials.mjs';
import {recognitionOrder,recognitionQuestions,scoreRecognition,recognitionReport} from './recognition-study.mjs';

// Assignment, treatment and scoring stay server-side.
const target = 5;
const legacy = 'room-and-maker-1';
const courts = 'same-court-and-maker-2';
const current = 'production-rooms-3';
const players = ['Billposter','Captionist','Splicer','Vandal'];
const table = 'print_blind_study';
const create = 'CREATE TABLE IF NOT EXISTS '+table+' (cohort TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(cohort,id))';
const submissions = 'SELECT id,value FROM '+table+" WHERE cohort=? AND id <> 'signing-key' ORDER BY id";
const count = '(SELECT COUNT(*) FROM '+table+" WHERE cohort=? AND id <> 'signing-key')";
const encoder = new TextEncoder();
const response = (value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store','vary':'Authorization'}});
const hex = bytes => Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
const bytes = value => Uint8Array.from(value.match(/../g),pair=>parseInt(pair,16));

function studyStore(db,cohort=legacy) {
  const slots='print_study_slots';
  const owned='SELECT slot FROM '+slots+' WHERE cohort=? AND session_id=?';
  return {
    forCohort:name=>studyStore(db,name),
    async reserve(id,now){
      // An anonymous reservation fixes the treatment on resume. If abandoned, its slot
      // reopens in 30 minutes. Completions keep their slot permanently.
      await db.run('CREATE TABLE IF NOT EXISTS '+slots+' (cohort TEXT NOT NULL, slot INTEGER NOT NULL, session_id TEXT NOT NULL, expires INTEGER NOT NULL, PRIMARY KEY(cohort,slot), UNIQUE(cohort,session_id))',[]);
      await db.run('INSERT INTO '+slots+' (cohort,slot,session_id,expires) SELECT ?,c.slot,?,? '+
        'FROM (SELECT 0 slot UNION ALL SELECT 1 UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) c '+
        'LEFT JOIN '+slots+' s ON s.slot=c.slot AND s.cohort=? '+
        'WHERE s.session_id IS NULL OR (s.expires<=? AND NOT EXISTS (SELECT 1 FROM '+table+' a WHERE a.cohort=s.cohort AND a.id=s.session_id)) '+
        'ORDER BY c.slot LIMIT 1 ON CONFLICT(cohort,slot) DO UPDATE SET session_id=excluded.session_id,expires=excluded.expires',
        [cohort,id,now+30*60*1000,cohort,now]);
      return db.first(owned,[cohort,id]);
    },
    async slot(id){return db.first(owned,[cohort,id]);},
    async entries(){
      try{return await db.all(submissions,[cohort]);}
      catch(error){
        if(!/no such table: (?:main\.)?print_blind_study/i.test(error.message))throw error;
        await db.run(create,[]);
        return db.all(submissions,[cohort]);
      }
    },
    async key(){
      const sql='SELECT value FROM '+table+" WHERE cohort=? AND id='signing-key'";
      let row=await db.first(sql,[cohort]);
      if(!row){
        const secret=hex(crypto.getRandomValues(new Uint8Array(32)));
        await db.run('INSERT OR IGNORE INTO '+table+" VALUES(?,'signing-key',?)",[cohort,secret]);
        row=await db.first(sql,[cohort]);
      }
      return crypto.subtle.importKey('raw',bytes(row.value),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
    },
    async finish(id,record){
      const args=[cohort,id,JSON.stringify(record),cohort,target];
      const stillOwned=cohort!==legacy?' AND EXISTS ('+owned+')':'';
      if(stillOwned)args.push(cohort,id);
      await db.run('INSERT OR IGNORE INTO '+table+' (cohort,id,value) SELECT ?,?,? WHERE '+count+' < ?'+stillOwned,args);
    }
  };
}

export function localStudy(db){
  return studyStore({
    first:(sql,args)=>db.prepare(sql).get(...args),
    all:(sql,args)=>db.prepare(sql).all(...args),
    run:(sql,args)=>db.prepare(sql).run(...args)
  });
}
export function d1Study(binding){
  const db=binding.withSession?.('first-primary')??binding;
  const stmt=(sql,args)=>args.length?db.prepare(sql).bind(...args):db.prepare(sql);
  return studyStore({
    first:(sql,args)=>stmt(sql,args).first(),
    all:async(sql,args)=>(await stmt(sql,args).all()).results,
    run:(sql,args)=>stmt(sql,args).run()
  });
}

async function resolveSession(key,token,cohort){
  if(!/^[0-9a-f]{32}\.[0-9a-f]{64}$/.test(token))return null;
  const [id,tag]=token.split('.');
  const valid=await crypto.subtle.verify('HMAC',key,bytes(tag),encoder.encode(cohort+'/'+id));
  return valid?id:null;
}
async function startSession(key,cohort){
  const id=hex(crypto.getRandomValues(new Uint8Array(16)));
  return id+'.'+hex(await crypto.subtle.sign('HMAC',key,encoder.encode(cohort+'/'+id)));
}

async function assignment(key,id,rooms){
  let entropy=new Uint8Array(),pos=0,block=0;
  async function nextByte(){
    if(pos===entropy.length){
      entropy=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('order/'+id+'/'+block++)));
      pos=0;
    }
    return entropy[pos++];
  }
  async function shuffle(items){
    const out=[...items];
    for(let i=out.length-1;i>0;i--){
      // Each deck is at most four cards; rejection avoids bias for the three-way draw.
      const bound=i+1,limit=256-256%bound;
      let n=await nextByte();
      while(n>=limit)n=await nextByte();
      const j=n%bound;
      [out[i],out[j]]=[out[j],out[i]];
    }
    return out;
  }
  return {
    plans:await shuffle(rooms),prints:await shuffle(rooms),
    makers:await shuffle(materials.makers),names:await shuffle(players)
  };
}
async function condition(key,slot){
  // Alternate slots, using a secret cohort coin to decide which condition receives the fifth.
  const coin=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode(courts+'/first-condition')))[0];
  return (slot+coin)%2?'visible':'hidden';
}
function questions(order,arm){
  return {
    plans:order.plans.map(r=>r.plan),prints:order.prints.map(r=>arm?r[arm]:r.print),
    makerPrints:order.makers.map(r=>r.print),names:order.names,
    roomBrief:arm?courtMaterials.brief:materials.roomBrief,makerBrief:materials.makerBrief,midpoint:materials.rule
  };
}
function report(rows,cohort){
  const scored=rows.map(row=>JSON.parse(row.value));
  return {
    roomMatches:scored.filter(r=>r.roomMatch).length,
    ...(cohort===courts?{conditions:['visible','hidden'].map(guides=>{
      const readers=scored.filter(r=>r.guides===guides);
      return {guides,readers:readers.length,matches:readers.filter(r=>r.roomMatch).length};
    })}:{}),
    makerMatches:scored.reduce((sum,r)=>sum+r.makerScore,0),
    makerTrials:scored.reduce((sum,r)=>sum+r.guesses.length,0),
    residents:players.map(role=>({role,correct:scored.filter(r=>r.guesses.find(g=>g.maker===role)?.guess===role).length})),
    // Printable anonymous records for independent cue coding after closure only.
    answers:scored.map(r=>({planShown:r.plan,printChosen:r.chosen,roomMatch:r.roomMatch,cue:r.cue,guesses:r.guesses,...(r.guides?{guides:r.guides}:{})}))
  };
}
function snapshot(rows,id,cohort){
  const closed=rows.length>=target;
  return {completed:rows.length,target,closed,submitted:Boolean(id&&rows.some(r=>r.id===id)),...(closed?{report:cohort===current?recognitionReport(rows):report(rows,cohort)}:{})};
}
export async function studyRequest(request,store,now=Date.now){
  const url=new URL(request.url),path=url.pathname;
  const modern=path==='/api/print-study/courts'||path.startsWith('/api/print-study/courts/');
  const production=path==='/api/print-study/rooms'||path.startsWith('/api/print-study/rooms/');
  const cohort=production?current:modern?courts:legacy,base='/api/print-study'+(production?'/rooms':modern?'/courts':'');
  const read=path===base,start=path===base+'/start',finish=path===base+'/submit';
  if(cohort!==legacy)store=store.forCohort(cohort);
  if(!read&&!start&&!finish)return response({error:'Unknown study route.'},404);
  if(request.method!==(read?'GET':'POST'))return response({error:'Unsupported study method.'},405);
  if(!read){
    if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.has('origin')&&request.headers.get('origin')!==url.origin))return response({error:'Open the study to participate.'},403);
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return response({error:'Send JSON from the study form.'},415);
  }
  let rows=await store.entries();
  const bearer=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
  const key=(bearer||start)?await store.key():null;
  let id=bearer&&key?await resolveSession(key,bearer,cohort):null;
  if(bearer&&!id)return response({error:'This session is invalid.'},401);
  const state=snapshot(rows,id,cohort);
  if(read)return response(state);
  if(state.closed||state.submitted)return response(state);
  if(start){
    const returning=Boolean(id);
    const token=returning?bearer:await startSession(key,cohort);
    id=token.split('.')[0];
    let arm;
    if(cohort!==legacy){
      const seat=returning?await store.slot(id):await store.reserve(id,now());
      if(!seat)return response({error:returning?'Your reservation expired.':'Five readers currently hold the places. Check back in 30 minutes.'},409);
      if(production)return response({...state,token,questions:recognitionQuestions(await recognitionOrder(key,seat.slot))});
      arm=await condition(key,seat.slot);
    }
    const order=await assignment(key,id,modern?courtMaterials.rooms:materials.rooms);
    return response({...state,token,questions:questions(order,arm)});
  }
  if(!id)return response({error:'Start a study session first.'},401);
  const raw=await request.text();
  if(encoder.encode(raw).length>2048)return response({error:'Response is too long.'},413);
  let input;
  try{input=JSON.parse(raw);}catch{return response({error:'Unreadable answers.'},400);}
  if(production){
    const seat=await store.slot(id);
    if(!seat)return response({error:'Your reservation expired.'},409);
    const record=scoreRecognition(await recognitionOrder(key,seat.slot),input);
    if(!record)return response({error:'Complete all three room matches, their cues or guess declarations, and all four maker guesses.'},422);
    await store.finish(id,record);
    const state=snapshot(await store.entries(),id,cohort);
    return state.submitted||state.closed?response(state):response({error:'Your reservation expired.'},409);
  }
  const cue=typeof input?.cue==='string'?input.cue.trim():'';
  if(![0,1].includes(input?.printChoice)||!cue||cue.length>180||!Array.isArray(input?.guesses)||input.guesses.length!==4||
     !input.guesses.every(role=>players.includes(role)))return response({error:'Choose a print, describe one cue and identify all four makers.'},422);
  let arm;
  if(modern){
    const seat=await store.slot(id);
    if(!seat)return response({error:'Your reservation expired.'},409);
    arm=await condition(key,seat.slot);
  }
  const order=await assignment(key,id,modern?courtMaterials.rooms:materials.rooms);
  const plan=order.plans[0],chosen=order.prints[input.printChoice];
  const guesses=order.makers.map((print,i)=>({maker:print.role,guess:input.guesses[i]}));
  await store.finish(id,{...(arm?{guides:arm}:{}),plan:plan.form,chosen:chosen.form,roomMatch:chosen.form===plan.form,cue,guesses,makerScore:guesses.filter(g=>g.guess===g.maker).length});
  rows=await store.entries();
  const finalState=snapshot(rows,id,cohort);
  if(modern&&!finalState.submitted&&!finalState.closed)return response({error:'Your reservation expired.'},409);
  return response(finalState);
}
