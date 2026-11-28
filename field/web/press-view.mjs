import {renderRecipe,resultVersion} from './press-versions.mjs';
import {edition,planSvg} from './edition.mjs';
const el=id=>document.getElementById(id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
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
  const papers=el('papers'),actions=el('actions');papers.replaceChildren();actions.replaceChildren();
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
      f.append(origin,node('p',e.method+'. '+e.revision+'. '+medal.points+' points ('+medal.gold+' gold, '+medal.silver+' silver, '+medal.bronze+' bronze). '+(e.carried?'Carried':'Declined')+' the '+record.motif+'.'),compareRoom(e,catalogue));
    }else if(revision){
      const b=button(place<0?'Rank paper':(place+1)+' · Remove',()=>{if(busy)return;if(place<0)picks.push(e.seat);else picks.splice(place,1);show();},f);
      b.disabled=place<0&&picks.length===3;b.setAttribute('aria-pressed',String(place>=0));
    }
    papers.append(f);
  }
  if(result){
    const a=node('a','Open round receipt');a.href='/api/press/results/'+record.id;actions.append(a);
    const link=node('a','Commission another round');link.href='/press';actions.append(link);
  }else if(revision){
    button('Cast ballot and reveal makers',()=>act(async()=>{result=await api('/vote',{id:current.id,key:current.key,picks});sessionStorage.removeItem('press-ballot');history.replaceState(null,'','?round='+result.record.id);show();}),actions).disabled=picks.length!==3;
    button('See opening drafts',()=>{revision=false;show();},actions);
  }else button('Reveal halfway rule and revisions',()=>{revision=true;show();},actions);
}
el('start').onclick=()=>act(async()=>{current=await api('/start',{brief:el('brief').value});sessionStorage.setItem('press-ballot',JSON.stringify(current));show();});
act(async()=>{
  const id=new URL(location.href).searchParams.get('round');
  if(id){result=await api('/results/'+encodeURIComponent(id));show();return;}
  const saved=sessionStorage.getItem('press-ballot');
  if(saved){try{current=JSON.parse(saved);show();
    const reset=node('a','Discard this ballot');reset.href='/press';reset.onclick=()=>sessionStorage.removeItem('press-ballot');el('actions').append(reset);return;
  }catch{sessionStorage.removeItem('press-ballot');}}
  const config=await api('');for(const brief of config.briefs)el('brief').append(new Option(brief));el('start').disabled=false;
});
