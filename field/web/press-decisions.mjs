import {decodeRecipe} from './original-press-v2.mjs';
import {originalResult,renderRecipe} from './press-versions.mjs';

const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const upper=name=>name[0].toUpperCase()+name.slice(1);
const quote=words=>'“'+words+'”';
const lettering=recipe=>decodeRecipe(recipe).layers.filter(l=>l.kind==='text');

function unmatched(lines,other){
  const rest=[...other];
  return lines.filter(line=>{
    const i=rest.indexOf(line);
    if(i<0)return true;
    rest.splice(i,1);return false;
  });
}
export function compareLettering(draft,final){
  const before=lettering(draft).map(l=>l.text),after=lettering(final).map(l=>l.text);
  return {removed:unmatched(before,after),added:unmatched(after,before)};
}
function proof(recipe,label){
  const f=node('figure',''),img=new Image();
  img.alt=label+'. '+lettering(recipe).map(line=>line.text).join(' / ');
  img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(recipe));
  f.append(img,node('figcaption',label));
  return f;
}
function strength(candidate){
  const score=node('p','Resident score '+candidate.score);score.className='decision-score';
  const reason=node('p',candidate.reason);reason.className='decision-reason';
  const detail=node('details','');detail.append(node('summary','Score breakdown'));
  const parts=node('dl','');
  for(const [name,value] of [['Change from the opening draft',candidate.grade],['Resident preference',candidate.preference]]){
    parts.append(node('dt',name),node('dd',String(value)));
  }
  detail.append(parts);
  return [score,reason,detail];
}
export function replayEnding(record,seat,recipe){
  const guest=record.votes.find(v=>v.seat==='guest');
  const entries=record.entries.map(e=>e.seat===seat?{...e,recipe}:e);
  return originalResult({...record,entries},guest?.picks??[]);
}
function replayPanel(record,entry,alternative,demonstration){
  const details=node('details','');details.className='ending-replay';
  const control=node('summary','Replay this ending');control.setAttribute('aria-label','Replay this ending · '+alternative.label);details.append(control);
  let rendered=false;
  details.ontoggle=()=>{
    if(!details.open||rendered)return;
    const replay=replayEnding(record,entry.seat,alternative.recipe);
    const hasGuest=record.votes.some(v=>v.seat==='guest');
    const note=hasGuest?(demonstration?'Replayed with the demonstration ranking held fixed.':'Replayed with the visitor’s ranking held fixed.'):'Replayed with the four resident ballots.';
    details.append(node('p',note+' Only Paper '+entry.seat+' uses a different revision.'));
    const winners=seats=>seats.map(s=>'Paper '+s).join(' and ');
    details.append(node('p','Recorded '+(record.winners.length>1?'winners':'winner')+' · '+winners(record.winners)),
      node('p','Replay '+(replay.winners.length>1?'winners':'winner')+' · '+winners(replay.winners)));
    const table=node('table','');table.append(node('caption','Points, in replay order'));
    const head=node('thead',''),header=node('tr','');
    for(const title of ['Paper','Recorded','Replay']){const th=node('th',title);th.scope='col';header.append(th);}
    head.append(header);table.append(head);
    const body=node('tbody','');
    for(const row of replay.ranking){
      const actual=record.ranking.find(r=>r.seat===row.seat);
      const tr=node('tr',''),th=node('th',row.seat);th.scope='row';
      tr.append(th,node('td',String(actual.points)),node('td',String(row.points)));body.append(tr);
    }
    table.append(body);details.append(table);rendered=true;
  };
  return details;
}
export function showDecision(panel,entry,record,demonstration,focus=false){
  const {selected,alternatives}=entry.halfway,chosen=alternatives[selected];
  const name=upper(entry.role);
  panel.replaceChildren();panel.hidden=false;
  const heading=node('h2',name+'’s revision');heading.tabIndex=-1;
  const source=node('p','Paper '+entry.seat+' · Trench '+String(entry.editionId).padStart(4,'0'));
  source.className='decision-source';panel.append(source,heading);
  const picked=node('h3',chosen.label);picked.className='decision-action';
  panel.append(picked);
  const pair=node('div','');pair.className='decision-comparison';
  pair.append(proof(entry.draft,'Opening draft'),proof(entry.recipe,'Chosen revision'));
  panel.append(pair);
  const changes=compareLettering(entry.draft,entry.recipe);
  const notes=node('div','');notes.className='decision-notes';
  for(const [label,lines] of [['Removed lettering',changes.removed],['Added lettering',changes.added.filter(t=>t!==chosen.closing)]]){
    if(lines.length){const line=node('p','');line.append(node('strong',label+' '),lines.map(quote).join(' · '));notes.append(line);}
  }
  const closing=node('p','');closing.append(node('strong','Chosen punchline '),quote(chosen.closing));notes.append(closing);
  notes.append(...strength(chosen));panel.append(notes);
  const rejected=alternatives.filter((_,i)=>i!==selected);
  panel.append(node('h3','Other revisions '+name+' considered'));
  const options=node('div','');options.className='decision-options';
  for(const alt of rejected){
    const card=node('article','');card.append(node('h4',alt.label),proof(alt.recipe,'Rejected revision'));
    const line=node('p','');line.append(node('strong','Punchline '),quote(alt.closing));card.append(line,...strength(alt),replayPanel(record,entry,alt,demonstration));options.append(card);
  }
  panel.append(options);
  const guidance=node('p','The resident scored these alternatives before the room voted. Compare scores within this paper.');
  guidance.className='decision-footnote';panel.append(guidance);
  if(focus){heading.focus({preventScroll:true});panel.scrollIntoView({block:'start'});}
}
