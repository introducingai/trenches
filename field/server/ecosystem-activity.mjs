import pilot from '../fixtures/cutroom-replay.json' with {type:'json'};

export const activityPath = '/api/ecosystem/activity';
const fieldOrigin = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const explorer = 'https://robinhoodchain.blockscout.com/tx/';
const chainEvents = [
  {
    id:'robinhood:124699488:mark', kind:'chain', title:'The first mark was recorded',
    detail:'The canary contract recorded a mark for Trench #1 in block 124,699,488.',
    occurredAt:'2026-11-28T02:04:14.000Z', source:'Robinhood Chain',
    url:explorer+'0xaf808f62be0168c969e6b1e3a86fbddb1edad61dfe3956a0f750e98a048320c5'
  },
  {
    id:'robinhood:124695266:issue', kind:'chain', title:'The canary pair was issued',
    detail:'Trench #1 and Resident #1 were issued together in block 124,695,266.',
    occurredAt:'2026-11-28T01:56:06.000Z', source:'Robinhood Chain',
    url:explorer+'0x5159e18a5ea2040da356a25db59ea6d894bd20a50b0be15605f7b14555d06bc5'
  }
];
// Project only public display fields. A ballot, wallet, room code, commission key
// or unsettled submission never enters this response. Limit before aggregating.
const queries = {
  field:`SELECT json_group_array(json_object('round',round,'headline',json_extract(record,'$.headline'),
      'detail',json_extract(record,'$.detail'),'time',json_extract(record,'$.closesAt'))) AS items
    FROM (SELECT round,record FROM field_round ORDER BY round DESC LIMIT 12)`,
  wall:`SELECT json_group_array(json_object('id',id,'prompt',json_extract(record,'$.prompt'),
      'commitment',json_extract(record,'$.commitment'),'publishedAt',json_extract(record,'$.publishedAt'))) AS items
    FROM (SELECT id,record FROM chamber_wall_work ORDER BY id DESC LIMIT 12)`,
  broadcast:`SELECT json_group_array(json_object('id',id,'time',started,'brief',json_extract(opening,'$.brief'),
      'phase',CASE WHEN vote IS NOT NULL THEN 'ballot' WHEN revision IS NOT NULL THEN 'revision' ELSE 'opening' END)) AS items
    FROM (SELECT id,started,opening,vote,revision FROM cutroom_sheet WHERE reveal IS NULL AND started<=?1
      AND COALESCE(json_extract(vote,'$.voteEndsAt'),json_extract(opening,'$.endsAt'))>=?1 ORDER BY started DESC,id LIMIT 1)`,
  themes:`SELECT json_group_array(json_object('id',id,'round',json_extract(hanging,'$.trialRound'),
      'theme',json_extract(hanging,'$.theme.title'),'brief',json_extract(hanging,'$.brief'),
      'publishedAt',json_extract(hanging,'$.publishedAt'))) AS items FROM
    (SELECT id,hanging FROM theme_commissions WHERE hanging IS NOT NULL ORDER BY seq DESC LIMIT 12)`
};
function iso(time) {
  if (typeof time !== 'number' && typeof time !== 'string') return null;
  const date = new Date(time);
  return Number.isFinite(date.getTime()) ? date.toISOString() : null;
}
function label(value, max=240) {
  return typeof value==='string' ? value.replace(/\s+/g,' ').trim().slice(0,max) : '';
}
function fieldEvent(row) {
  if (!Number.isSafeInteger(row.round) || row.round < 1 || !label(row.headline)) return null;
  return {id:'field:'+row.round,kind:'round',source:'Field round '+row.round,title:label(row.headline),
    detail:label(row.detail),occurredAt:iso(row.time),url:fieldOrigin+'/field?round='+row.round+'#archive'};
}
function wallEvent(row, recorded=false) {
  if (!recorded && (!Number.isSafeInteger(row.id) || row.id<1)) return null;
  return {id:'wall:'+row.id,kind:'wall',source:recorded?'Cut Room · recorded pilot':'Chamber wall',
    title:label(row.prompt)||'A print joined the chamber wall',
    detail:recorded?'The winning print and its commission are preserved together in the pilot replay.':'The winning work and its settled round are on the chamber wall.',
    occurredAt:iso(row.publishedAt),url:fieldOrigin+'/field#chamber-wall/'+row.id};
}
function broadcastEvent(row) {
  if (!/^[a-f0-9]{64}$/.test(row.id)) return null;
  const stage={opening:'Opening drafts',revision:'Halfway revisions',ballot:'Blind ballot'}[row.phase];
  return {id:'broadcast:'+row.id,kind:'round',source:'Cut Room broadcast',title:label(row.brief)||'Cut Room commission',
    detail:stage+' on air. Time shown is the start of the round.',occurredAt:iso(row.time),url:fieldOrigin+'/?shore=cut-room'};
}
function themeEvent(row) {
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(row.id)) return null;
  return {id:'theme:'+row.id,kind:'wall',source:'Theme press',title:label(row.brief)||'A themed print joined the wall',
    detail:[label(row.theme),Number.isSafeInteger(row.round)?'Commission '+row.round:''].filter(Boolean).join(' · '),
    occurredAt:iso(row.publishedAt),url:fieldOrigin+'/theme-press?round='+row.id};
}
export async function ecosystemActivity(request,db,now=Date.now()) {
  const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, HEAD, OPTIONS',
    'x-content-type-options':'nosniff','cache-control':'no-store'};
  if (request.method==='OPTIONS') return new Response(null,{status:204,headers});
  if (!['GET','HEAD'].includes(request.method)) {
    return Response.json({error:'This feed is read-only.'},{status:405,headers:{...headers,allow:'GET, HEAD, OPTIONS'}});
  }
  const status={chain:'recorded'};
  const groups=await Promise.all(Object.entries(queries).map(async ([source,query])=>{
    try {
      const {items}=source==='broadcast' ? await db.first(query,now) : await db.first(query);
      const rows=JSON.parse(items);
      status[source]='ok';
      return rows;
    } catch (error) {
      // Theme commissions create their table lazily when the first round starts.
      if ((source==='themes'||source==='broadcast') && /no such table: (?:main\.)?(?:theme_commissions|cutroom_sheet)\b/i.test(String(error.message))) status[source]='ok';
      else status[source]='unavailable';
      return [];
    }
  }));
  const [rounds,works,broadcasts,commissions]=groups;
  const events=[...rounds.map(fieldEvent),...works.map(row=>wallEvent(row)),...broadcasts.map(broadcastEvent),...commissions.map(themeEvent),...chainEvents];
  if (pilot.work && !works.some(row=>row.commitment===pilot.work.commitment)) events.push(wallEvent(pilot.work,true));
  const ordered=events.filter(Boolean).sort((a,b)=>(b.occurredAt||'').localeCompare(a.occurredAt||'') || a.id.localeCompare(b.id));
  headers['cache-control']=Object.values(status).includes('unavailable') ? 'no-store' : 'public, max-age=15';
  const result=Response.json({version:1,generatedAt:iso(now),events:ordered,status},{headers});
  return request.method==='HEAD' ? new Response(null,{headers:result.headers}) : result;
}
