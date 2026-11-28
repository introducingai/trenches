import {renderRecipe,decodeRecipe} from './original-press-v2.mjs';
import {makeThemeRegistry,fingerprint} from './theme-registry.mjs';
import {themeRegistry,resolveThemeBundle} from './theme-catalogue.mjs';
import {buildThemeRound,judgeThemeRound} from './theme-game.mjs';
import {edition} from './edition.mjs';

const $=id=>document.getElementById(id);
const el=(tag,text='',cls='')=>{const n=document.createElement(tag);n.textContent=text;if(cls)n.className=cls;return n;};
const sessionKey='trenches-theme-commission-1';
const receiptPage=new URL(location.href).searchParams.get('round');
let config,theme,active,result,resultBundle,picks=[],halfwayId,busy=false,requestKey;
function readSession(){try{return JSON.parse(sessionStorage.getItem(sessionKey)||'null');}catch{return null;}}
function remember(){try{sessionStorage.setItem(sessionKey,JSON.stringify({active,picks,halfwayId}));}catch{}}
function forget(){try{sessionStorage.removeItem(sessionKey);}catch{}}
function button(text,action,cls){const b=el('button',text,cls);b.type='button';b.onclick=action;return b;}
function link(text,url){const a=el('a',text);a.href=url;return a;}
const rankNames=['Gold','Silver','Bronze'];
const ids=[697,3106,3,852];
const names={trial:'Trial',live:'Live',retired:'Retired',draft:'Draft'};
const refFor=record=>record.version>1?record.id+'@'+record.version:record.id;
const findRef=(records,ref)=>records.find(item=>refFor(item)===ref||item.id+'@'+item.version===ref);
function label(record){return typeof record==='string'?record:record?.title??record?.name??'';}
function paperImage(recipe,labelText){
  const i=new Image();
  const lines=decodeRecipe(recipe).layers.filter(l=>l.kind==='text').map(l=>l.text);
  i.alt=[labelText,...lines].join('. ');
  i.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(recipe));
  return i;
}
function printed(recipe,title){
  const f=el('figure','','option-art');
  f.append(paperImage(recipe,title),el('figcaption',title));
  return f;
}
async function api(path,body){
  const res=await fetch('/api/themes'+path,body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  const data=await res.json();if(!res.ok)throw Error(data.error||'The theme press could not complete this request.');
  return data;
}
async function act(work){
  if(busy)return;busy=true;$('message').textContent='Working…';
  try{await work();$('message').textContent='';}catch(error){$('message').textContent=error.message;}finally{busy=false;}
}
function fill(select,options){
  select.replaceChildren(...options.map(([value,text])=>new Option(text,value)));
}
function creditLine(t){
  const author=label(t.author),editor=label(t.editor);
  return [names[t.stage],author&&(t.origin==='ai'?'AI author · ':'Written by ')+author,editor&&'Edited by '+editor].filter(Boolean).join(' · ');
}
function roster(bundle){
  const seats=bundle.loadouts.slice(0,4).map(refFor);
  if(bundle.loadouts.length>4&&$('chair').value)seats[3]=$('chair').value;
  return seats;
}
function example(){
  if(!theme)return;
  const briefId=$('brief').value,templateId=$('format').value;
  const bundle=resolveThemeBundle(theme.id,theme.version);
  const template=findRef(bundle.templates,templateId);
  $('format-note').textContent=template?(template.description||'All four residents will work in this format.'):'Each resident chooses an available print format.';
  const loadoutIds=roster(bundle);
  const chair=findRef(bundle.loadouts,loadoutIds[3]);
  $('chair-note').textContent=chair.voice;
  const options={seed:418,briefId,editionIds:ids,loadoutIds};
  if(templateId)options.templateId=templateId;
  const {entries}=buildThemeRound(bundle,options,'revised');
  const e=bundle.loadouts.length>4?entries.find(row=>row.loadoutId===loadoutIds[3]):entries[0];
  $('specimen').replaceChildren(paperImage(e.recipe,'Sample impression'));
  $('sample-format').textContent=[findRef(bundle.loadouts,e.loadoutId)?.title,findRef(bundle.templates,e.templateId)?.title].filter(Boolean).join(' · ');
}
function displayThemes(){
  const choices=$('theme-options');choices.replaceChildren();
  for(const [i,t] of config.themes.entries()){
    const input=el('input');input.type='radio';input.name='pack';input.checked=i===0;
    const visible=el('span',t.title,'theme-name');
    if(config.themes.some(o=>o!==t&&o.id===t.id))visible.append(' · v'+t.version);
    const card=el('label','','theme-choice');card.append(input,visible);
    input.onchange=()=>{if(input.checked)act(()=>selectTheme(t));};choices.append(card);
  }
}
function selectTheme(selected){
  theme=selected;
  if(!theme)return;
  $('description').textContent=theme.description||'';
  $('credit').textContent=creditLine(theme);
  fill($('brief'),theme.briefs.map(b=>[b.id,b.title||b.text]));
  const formats=theme.templates?.map(t=>typeof t==='string'?config.templates.find(x=>x.id===t):t)??config.templates;
  fill($('format'),[['','Resident’s choice'],...formats.map(t=>[refFor(t),t.title])]);
  const rosterOptions=resolveThemeBundle(theme.id,theme.version).loadouts;
  $('chair-field').hidden=rosterOptions.length<=4;
  fill($('chair'),rosterOptions.slice(3).map(l=>[refFor(l),l.title]));
  requestKey=undefined;example();
}
function auth(){return {id:active.id,key:active.key};}
async function start(){
  if(!requestKey)requestKey=crypto.randomUUID();
  const payload={themeId:theme.id,version:theme.version,briefId:$('brief').value,requestKey};
  if($('format').value)payload.templateId=$('format').value;
  const bundle=resolveThemeBundle(theme.id,theme.version);
  if(bundle.loadouts.length>4)payload.loadoutIds=roster(bundle);
  active=await api('/start',payload);requestKey=undefined;halfwayId=undefined;picks=[];remember();show(true);
}
async function revise(){
  const payload=auth();
  if(active.ruleOptions?.length)payload.ruleId=halfwayId;
  const updated=await api('/revise',payload);active={...active,...updated};remember();show(true);
}
async function vote(){
  result=await api('/vote',{...auth(),picks});active=undefined;forget();
  const u=new URL(location.href);u.searchParams.set('round',result.record.id);history.replaceState(null,'',u);
  await displayResult(true);await showArchive();
}
function rankPaper(seat){
  if(busy)return;
  const i=picks.indexOf(seat);
  if(i>=0)picks.splice(i,1);
  else if(picks.length<3)picks.push(seat);
  remember();show();document.getElementById('rank-'+seat)?.focus();
}
function editionLink(e){
  return link('#'+String(e.editionId).padStart(4,'0'),'/editions?catalogue=2#edition-'+e.editionId);
}
function creditFor(entry,record){
  const authors=entry.credits||entry.credit||{};
  return [label(authors.scene)||label(authors.theme)||label(record.theme?.author),label(authors.editor)||label(record.theme?.editor)].filter(Boolean);
}
async function loadDecisionBundle(){
  const r=result.record;
  try{resultBundle=themeRegistry.replay(r.pins);return;}catch{}
  // Earlier packs can outlive the site's current catalogue. Recover the exact stored objects.
  const archive=await api('/bundles/'+encodeURIComponent(r.bundleSha256));
  if(fingerprint(archive.pins)!==r.bundleSha256)throw Error('This archived component bundle differs from the receipt.');
  resultBundle=makeThemeRegistry({objects:archive.objects}).replay(r.pins);
}
async function displayResult(focus=false){
  try{await loadDecisionBundle();}
  catch(error){resultBundle=undefined;show(focus);throw error;}
  show(focus);
}
function trialReplay(record,e,option,bundle){
  const details=el('details','','replay');details.append(el('summary','Replay this edit'));
  let built=false;
  details.ontoggle=()=>{
    if(!details.open||built)return;
    const modified={...record,entries:record.entries.map(row=>row.seat===e.seat?{...row,recipe:option.recipe}:row)};
    const guest=record.votes.find(v=>v.seat==='guest')?.picks??[];
    const {ranking,winners}=judgeThemeRound(bundle,modified,guest);
    const tally=(rs,ws)=>ws.map(seat=>'Paper '+seat+' ('+rs.find(row=>row.seat===seat).points+')').join(' and ');
    details.append(el('p','Recorded winner · '+tally(record.ranking,record.winners)),
      el('p','Substitute winner · '+tally(ranking,winners)),
      el('p','Resident ballots are recalculated here. The visitor ranking stays fixed.'));
    built=true;
  };return details;
}
function inspect(record,e,panel,focus){
  panel.replaceChildren();panel.hidden=false;
  const bundle=resultBundle,title=el('h3',e.role+'’s revision');title.tabIndex=-1;
  const mark=findRef(bundle.loadouts,e.loadoutId),template=findRef(bundle.templates,e.templateId);
  title.textContent=(mark?.title||e.role)+'’s revision';
  const select=e.halfway.selected,alts=e.halfway.alternatives,chosen=alts[select];
  const authors=creditFor(e,record);
  const geography=edition(e.editionId,2).form;
  panel.append(el('p','Paper '+e.seat+' · '+(template?.title||e.templateId),'eyebrow'),title);
  const byline=el('p','','byline');
  byline.append('Trench ',editionLink(e),' · '+geography);
  if(authors[0])byline.append(' · Scene by '+authors[0]);
  if(authors[1])byline.append(' · Edited by '+authors[1]);
  panel.append(byline);
  const pair=el('div','','proof-pair');
  pair.append(printed(e.draft,'Opening draft'),printed(e.recipe,'Chosen revision · '+chosen.label));
  panel.append(pair);
  const summary=el('p',mark?.voice||chosen.reason||'','byline');panel.append(summary);
  const rationale=el('details','','more');rationale.append(el('summary','How the resident chose'));
  const table=el('table','','score-table'),h=el('tr');
  for(const title of ['Edit','Revision grade','Preference','Total']){
    const th=el('th',title);th.scope='col';h.append(th);
  }
  const header=el('thead');header.append(h);table.append(header);const body=el('tbody');
  for(const [i,a] of alts.entries()){
    const row=el('tr'),name=el('th',a.label+(i===select?' · chosen':''));name.scope='row';
    row.append(name,...[a.grade,a.preference,a.score].map(n=>el('td',String(n))));body.append(row);
  }
  table.append(body);rationale.append(table);panel.append(rationale);
  const other=el('details','','more'),alternatives=el('div','','alternatives');
  other.append(el('summary','Inspect the other edits'));
  alts.forEach((a,i)=>{
    if(i===select)return;
    const article=el('article');article.append(el('h4',a.label),printed(a.recipe,a.closing||'Rejected revision'));
    if(a.reason)article.append(el('p',a.reason,'hint'));
    article.append(trialReplay(record,e,a,bundle));alternatives.append(article);
  });
  other.append(alternatives);panel.append(other);
  if(focus){title.focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
}
function show(focus=false){
  $('lobby').hidden=true;$('game').hidden=false;
  const r=result?.record??active,phase=result?'settled':r.phase,settled=phase==='settled',voting=phase==='revised';
  const panel=$('decision'),papers=$('papers'),actions=$('actions');
  panel.hidden=true;papers.replaceChildren();actions.replaceChildren();
  $('phase').textContent=[r.theme.title||r.theme.id,settled?'Settled round':voting?'Halfway revision':'Opening drafts'].join(' / ');
  $('commission-title').textContent=r.brief;
  $('instruction').textContent=settled?r.rule:voting?r.rule+' Rank three papers. Casting the ballot hangs the winners on the public trial wall.':(r.ruleOptions?.length?'Read the four anonymous proposals, then choose the instruction all four residents must follow.':'Read the four anonymous proposals before opening the halfway instruction.');
  const buttons=[];
  const chooseEntry=(entry,move)=>{
    for(const [seat,b] of buttons)b.setAttribute('aria-pressed',String(seat===entry.seat));
    inspect(r,entry,panel,move);
  };
  for(const e of r.entries){
    const f=el('figure','','paper');
    f.append(paperImage(settled||voting?e.recipe:e.draft,'Paper '+e.seat));
    const caption=el('figcaption','Paper '+e.seat);
    if(settled){
      const medal=r.ranking.find(row=>row.seat===e.seat);
      caption.append(' · '+medal.points+' points');
      if(r.winners.includes(e.seat))caption.append(' ',el('span','Winner','stamp'));
      f.append(caption);
      if(resultBundle){
        const b=button('Inspect '+(findRef(resultBundle.loadouts,e.loadoutId)?.title||e.role),()=>chooseEntry(e,true));
        b.setAttribute('aria-controls','decision');buttons.push([e.seat,b]);f.append(b);
      }
    }else{
      f.append(caption);
      if(voting){
        const i=picks.indexOf(e.seat),b=button(i<0?'Rank paper '+e.seat:rankNames[i]+' · Remove '+e.seat,()=>rankPaper(e.seat));
        b.id='rank-'+e.seat;b.disabled=i<0&&picks.length===3;b.setAttribute('aria-pressed',String(i>=0));f.append(b);
      }
    }
    papers.append(f);
  }
  if(settled){
    actions.append(link('Round receipt','/api/themes/results/'+r.id),link('Verify replay','/api/themes/replay/'+r.id),link('Commission another round','/theme-press'));
    if(resultBundle)chooseEntry(r.entries.find(e=>r.winners.includes(e.seat))??r.entries[0],false);
    else actions.append(button('Reload decision materials',()=>act(()=>displayResult())));
  }else if(voting){
    const b=button('Cast ballot and hang winners',()=>act(vote),'primary');b.disabled=picks.length!==3;
    actions.append(b,el('p',picks.length?picks.map((s,i)=>rankNames[i]+' '+s).join(' · '):'Choose gold first.','hint'));
  }else if(r.ruleOptions?.length){
    const set=el('fieldset','','rule-picker');set.append(el('legend','Choose the halfway instruction'));
    const submit=button('Give this instruction to all four',()=>act(revise),'primary');
    submit.disabled=!r.ruleOptions.some(o=>o.id===halfwayId);
    for(const o of r.ruleOptions){
      const option=el('label','','rule-choice'),input=el('input');input.type='radio';input.name='rule';input.value=o.id;
      input.checked=halfwayId===o.id;input.onchange=()=>{
        if(input.checked){halfwayId=o.id;submit.disabled=false;remember();}
      };
      option.append(input,el('span',o.text));set.append(option);
    }
    actions.append(set,submit);
  }else actions.append(button('Reveal the halfway instruction',()=>act(revise),'primary'));
  if(focus)$('commission-title').focus();
}
async function showArchive(before){
  const a=$('archive');
  try{
    const data=await api('/archive'+(before?'?before='+encodeURIComponent(before):''));
    if(!before)a.replaceChildren();
    a.querySelector('.archive-more')?.remove();a.className=data.items.length?'archive archive-cards':'archive';
    if(!data.items.length&&!before){a.append(el('p','The wall is waiting for its first settled commission.','hint'));return;}
    for(const item of data.items){
      const w=item.winners[0],card=el('article','','archive-card'),copy=el('div');
      card.append(paperImage(w.recipe,'Winning print'));
      copy.append(link(item.brief,'/theme-press?round='+encodeURIComponent(item.id)),el('small',label(item.theme)+' · '+item.winners.map(w=>w.loadoutId+' #'+String(w.editionId).padStart(4,'0')).join(' + ')));
      const writers=[...new Set(item.winners.map(w=>w.credits?.scene).filter(Boolean))];
      if(writers.length)copy.append(el('small','Scene by '+writers.join(' + ')));
      card.append(copy);a.append(card);
    }
    if(data.nextBefore)a.append(button('Earlier commissions',()=>showArchive(data.nextBefore),'archive-more'));
  }catch{a.replaceChildren(el('p','The trial wall could not be loaded.','hint'),button('Reload wall',()=>showArchive()));}
}
$('brief').onchange=$('format').onchange=$('chair').onchange=()=>act(()=>{requestKey=undefined;example();});
$('start').onclick=()=>act(start);
$('leave').onclick=forget;
act(async()=>{
  if(receiptPage){
    result=await api('/results/'+encodeURIComponent(receiptPage));await displayResult();
  }else{
    const saved=readSession();
    if(saved?.active?.id&&saved.active.key&&['draft','revised'].includes(saved.active.phase)){
      active=saved.active;picks=Array.isArray(saved.picks)?saved.picks:[];halfwayId=saved.halfwayId;show();
    }else{
      config=await api('');
      displayThemes();
      if(!config.themes.length)throw Error('No themes are taking commissions.');
      selectTheme(config.themes[0]);$('lobby').hidden=false;
    }
  }
});
showArchive();
