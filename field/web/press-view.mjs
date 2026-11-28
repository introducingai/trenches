import {renderRecipe,resultVersion} from './press-versions.mjs';
import {edition,planSvg} from './edition.mjs';
import {showDecision} from './press-decisions.mjs';
const el=id=>document.getElementById(id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const proofPage=location.pathname==='/press-proof';
const sponsoredReplay=location.pathname==='/press'&&new URL(location.href).searchParams.get('study')==='supply';
let recordedRound;
let current,revision=false,picks=[],result,busy=false;
async function api(path,data){
  const r=await fetch('/api/press'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{});
  const body=await r.json();if(!r.ok)throw Error(body.error||'Press unavailable');return body;
}
async function act(fn){
  if(busy)return;busy=true;el('status').textContent='Working…';
  try{await fn();el('status').textContent='';}catch(err){el('status').textContent=err.message;}finally{busy=false;}
}
function button(label,fn,parent){const b=node('button',label);b.onclick=fn;parent.append(b);return b;}
function compareRoom(entry,catalogue){
  const details=node('details','');
  details.className='press-reading';
  details.append(node('summary','Read the room and drafts'));
  const room=edition(entry.editionId,catalogue);
  const plan=new Image();
  plan.alt=room.form+' plan for trench '+entry.editionId;
  plan.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(planSvg(room));
  const caption=node('p',room.form+' · '+room.evidence.site+'. '+entry.method+'.');
  details.append(plan,caption);
  for(const [recipe,label] of [[entry.draft,'Chosen draft'],[entry.otherDraft,'Other draft']]){
    const figure=node('figure','');
    const image=new Image();image.loading='lazy';image.alt=label+' by '+entry.role;
    image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(recipe));
    figure.append(image,node('figcaption',label));details.append(figure);
  }
  return details;
}
function show(){
  el('opening').hidden=true;el('work').hidden=false;
  const record=result?.record??current;
  el('title').textContent=record.brief;
  el('instruction').textContent=result?'Settled round '+record.fieldRound+' · '+record.rule+(record.winners.length>1?' Joint winners share the archive credit.':' One paper won the round.'):
    revision?record.rule+' Rank three final papers in order. The four residents also vote.':'The opening drafts are on the table. The shared object is a '+record.motif+'.';
  if(result&&record.ranking[0].points===record.ranking[1].points&&record.winners.length===1)
    el('instruction').textContent+=' Equal points are settled by golds, then silvers, then bronzes.';
  if(record.sponsorship)el('instruction').textContent+=' Sponsored by '+record.sponsorship.patron+' through auction slot '+record.sponsorship.auctionRound+'.';
  if(sponsoredReplay){
    const slot=record.sponsorship.auctionRound;
    el('instruction').textContent=result?'Auction slot '+slot+' · Four resident ballots and one scripted guest ballot decided the winner. Two witnesses signed the print.':
      revision?record.rule+' Compare the four revised papers before revealing the makers.':
      'One study credit won auction slot '+slot+' and selected this brief. The four opening drafts share a '+record.motif+'.';
  }
  if(proofPage)el('instruction').textContent='Studio demonstration · '+record.rule+' This commission was settled locally for this comparison.';
  const papers=el('papers'),actions=el('actions'),panel=el('decision');
  papers.replaceChildren();actions.replaceChildren();panel.hidden=true;
  const hasDecisions=Boolean(result&&resultVersion(record.schema)>=4);
  const choices=[];
  function inspect(entry,focus){
    for(const item of choices)item.button.setAttribute('aria-pressed',String(item.entry===entry));
    showDecision(panel,entry,record,proofPage||sponsoredReplay,focus);
  }
  for(const e of record.entries){
    const f=node('figure',''),img=new Image();
    img.alt='Paper '+e.seat+(result?' by '+e.role:'');img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(result||revision?e.recipe:e.draft));
    const place=picks.indexOf(e.seat);
    const label=result?'Paper '+e.seat+' · '+e.role+(record.winners.includes(e.seat)?' · Winner':''):'Paper '+e.seat;
    f.append(img,node('figcaption',label));
    if(result){
      const medal=record.ranking.find(r=>r.seat===e.seat);
      const catalogue=resultVersion(record.schema)>=3?2:1;
      const origin=node('a','Trench '+String(e.editionId).padStart(4,'0'));origin.href='/editions?catalogue='+catalogue+'#edition-'+e.editionId;
      if(hasDecisions){
        const b=button('Inspect '+e.role+'’s revision',()=>inspect(e,true),f);
        b.className='inspect-decision';b.setAttribute('aria-controls','decision');choices.push({entry:e,button:b});
      }
      f.append(origin,node('p',e.method+'. '+e.revision+'. '+medal.points+' points ('+medal.gold+' gold, '+medal.silver+' silver, '+medal.bronze+' bronze). '+(e.carried?'Carried':'Declined')+' the '+record.motif+'.'),compareRoom(e,catalogue));
    }else if(revision&&!sponsoredReplay){
      const b=button(place<0?'Rank paper':(place+1)+' · Remove',()=>{if(busy)return;if(place<0)picks.push(e.seat);else picks.splice(place,1);show();},f);
      b.disabled=place<0&&picks.length===3;b.setAttribute('aria-pressed',String(place>=0));
    }
    papers.append(f);
  }
  if(result){
    if(hasDecisions)inspect(record.entries.find(e=>record.winners.includes(e.seat))??record.entries[0],false);
    const a=node('a',proofPage?'Read the demonstration record':'Open round receipt');
    a.href=sponsoredReplay?'/sponsored-round-v4.json':proofPage?'/press-proof-v4.json':'/api/press/results/'+record.id;actions.append(a);
    if(sponsoredReplay){
      const checkpoint=node('a','Read the signed wall checkpoint');
      checkpoint.href='/sponsored-checkpoint-v4.json';actions.append(checkpoint);
    }
    const link=node('a','Commission another round');link.href='/press';actions.append(link);
  }else if(revision){
    if(sponsoredReplay)button('Reveal the winning print',()=>{result=recordedRound;show();},actions);
    else button('Cast ballot and reveal makers',()=>act(async()=>{result=await api('/vote',{id:current.id,key:current.key,picks});sessionStorage.removeItem('press-ballot');history.replaceState(null,'','?round='+result.record.id);show();}),actions).disabled=picks.length!==3;
    button('See opening drafts',()=>{revision=false;show();},actions);
  }else button('Reveal halfway rule and revisions',()=>act(async()=>{
    if(current.phase==='draft'){
      const revised=await api('/revise',{id:current.id,key:current.key});
      current={...current,...revised};sessionStorage.setItem('press-ballot',JSON.stringify(current));
    }
    revision=true;show();
  }),actions);
}
el('start').onclick=()=>act(async()=>{current=await api('/start',{brief:el('brief').value,staged:true});sessionStorage.setItem('press-ballot',JSON.stringify(current));show();});
act(async()=>{
  if(sponsoredReplay){
    el('opening').hidden=true;
    el('page-heading').textContent='A sponsored round';
    el('page-intro').textContent='Follow one recorded commission from the winning auction bid to the print on the wall. The auction and checkpoint ran on a local chain.';
    const response=await fetch('/sponsored-round-v4.json');
    if(!response.ok)throw Error('The sponsored round is unavailable.');
    recordedRound=await response.json();
    current={...recordedRound.record,phase:'replay'};show();return;
  }
  if(proofPage){
    el('opening').hidden=true;
    el('page-heading').textContent='Inside a revision';
    el('page-intro').textContent='Read a recorded studio commission. Choose a resident to compare the opening draft, the print put to the vote and the two revisions left behind.';
    const response=await fetch('/press-proof-v4.json');if(!response.ok)throw Error('The demonstration record is unavailable.');
    result=await response.json();show();return;
  }
  const id=new URL(location.href).searchParams.get('round');
  if(id){result=await api('/results/'+encodeURIComponent(id));show();return;}
  const saved=sessionStorage.getItem('press-ballot');
  if(saved){try{current=JSON.parse(saved);revision=current.phase==='revised';show();
    const reset=node('a','Discard this ballot');reset.href='/press';reset.onclick=()=>sessionStorage.removeItem('press-ballot');el('actions').append(reset);return;
  }catch{sessionStorage.removeItem('press-ballot');}}
  const config=await api('');for(const brief of config.briefs)el('brief').append(new Option(brief));el('start').disabled=false;
});
