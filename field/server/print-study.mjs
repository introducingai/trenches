import {materials} from './study-materials.mjs';

// Assignment and scores stay server-side. An unsubmitted session occupies no seat.
const target = 5;
const cohort = 'room-and-maker-1';
const players = ['Billposter','Captionist','Splicer','Vandal'];
const table = 'print_blind_study';
const create = 'CREATE TABLE IF NOT EXISTS '+table+' (cohort TEXT NOT NULL, id TEXT NOT NULL, value TEXT NOT NULL, PRIMARY KEY(cohort,id))';
const submissions = 'SELECT id,value FROM '+table+" WHERE cohort=? AND id <> 'signing-key' ORDER BY id";
const count = '(SELECT COUNT(*) FROM '+table+" WHERE cohort=? AND id <> 'signing-key')";
const encoder = new TextEncoder();
const response = (value,status=200)=>Response.json(value,{status,headers:{'cache-control':'no-store','vary':'Authorization'}});
const hex = bytes => Array.from(new Uint8Array(bytes), b=>b.toString(16).padStart(2,'0')).join('');
const bytes = value => Uint8Array.from(value.match(/../g),pair=>parseInt(pair,16));

function studyStore(db) {
  return {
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
      await db.run('INSERT OR IGNORE INTO '+table+' (cohort,id,value) SELECT ?,?,? WHERE '+count+' < ?',
        [cohort,id,JSON.stringify(record),cohort,target]);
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

async function resolveSession(key,token){
  if(!/^[0-9a-f]{32}\.[0-9a-f]{64}$/.test(token))return null;
  const [id,tag]=token.split('.');
  const valid=await crypto.subtle.verify('HMAC',key,bytes(tag),encoder.encode(cohort+'/'+id));
  return valid?id:null;
}
async function startSession(key){
  const id=hex(crypto.getRandomValues(new Uint8Array(16)));
  return id+'.'+hex(await crypto.subtle.sign('HMAC',key,encoder.encode(cohort+'/'+id)));
}

async function assignment(key,id){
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
    plans:await shuffle(materials.rooms),prints:await shuffle(materials.rooms),
    makers:await shuffle(materials.makers),names:await shuffle(players)
  };
}
function questions(order){
  return {
    plans:order.plans.map(r=>r.plan),prints:order.prints.map(r=>r.print),
    makerPrints:order.makers.map(r=>r.print),names:order.names,
    roomBrief:materials.roomBrief,makerBrief:materials.makerBrief,midpoint:materials.rule
  };
}
function report(rows){
  const scored=rows.map(row=>JSON.parse(row.value));
  return {
    roomMatches:scored.filter(r=>r.roomMatch).length,
    makerMatches:scored.reduce((sum,r)=>sum+r.makerScore,0),
    makerTrials:scored.reduce((sum,r)=>sum+r.guesses.length,0),
    residents:players.map(role=>({role,correct:scored.filter(r=>r.guesses.find(g=>g.maker===role)?.guess===role).length})),
    // Printable anonymous records for independent cue coding after closure only.
    answers:scored.map(r=>({planShown:r.plan,printChosen:r.chosen,roomMatch:r.roomMatch,cue:r.cue,guesses:r.guesses}))
  };
}
function snapshot(rows,id){
  const closed=rows.length>=target;
  return {completed:rows.length,target,closed,submitted:Boolean(id&&rows.some(r=>r.id===id)),...(closed?{report:report(rows)}:{})};
}
export async function studyRequest(request,store){
  const url=new URL(request.url),path=url.pathname;
  const read=path==='/api/print-study',start=path==='/api/print-study/start',finish=path==='/api/print-study/submit';
  if(!read&&!start&&!finish)return response({error:'Unknown study route.'},404);
  if(request.method!==(read?'GET':'POST'))return response({error:'Unsupported study method.'},405);
  if(!read){
    if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.has('origin')&&request.headers.get('origin')!==url.origin))return response({error:'Open the study to participate.'},403);
    if(request.headers.get('content-type')?.split(';')[0]!=='application/json')return response({error:'Send JSON from the study form.'},415);
  }
  let rows=await store.entries();
  const bearer=request.headers.get('authorization')?.replace(/^Bearer /,'')??'';
  const key=(bearer||start)?await store.key():null;
  let id=bearer&&key?await resolveSession(key,bearer):null;
  if(bearer&&!id)return response({error:'This session is invalid.'},401);
  const state=snapshot(rows,id);
  if(read)return response(state);
  if(state.closed||state.submitted)return response(state);
  if(start){
    const token=id?bearer:await startSession(key);
    id=token.split('.')[0];
    return response({...state,token,questions:questions(await assignment(key,id))});
  }
  if(!id)return response({error:'Start a study session first.'},401);
  const raw=await request.text();
  if(encoder.encode(raw).length>2048)return response({error:'Response is too long.'},413);
  let input;
  try{input=JSON.parse(raw);}catch{return response({error:'Unreadable answers.'},400);}
  const cue=typeof input?.cue==='string'?input.cue.trim():'';
  if(![0,1].includes(input?.printChoice)||!cue||cue.length>180||!Array.isArray(input?.guesses)||input.guesses.length!==4||
     !input.guesses.every(role=>players.includes(role)))return response({error:'Choose a print, describe one cue and identify all four makers.'},422);
  const order=await assignment(key,id);
  const plan=order.plans[0],chosen=order.prints[input.printChoice];
  const guesses=order.makers.map((print,i)=>({maker:print.role,guess:input.guesses[i]}));
  await store.finish(id,{plan:plan.form,chosen:chosen.form,roomMatch:chosen.form===plan.form,cue,guesses,makerScore:guesses.filter(g=>g.guess===g.maker).length});
  rows=await store.entries();
  return response(snapshot(rows,id));
}
