const $=id=>document.getElementById(id);
const legacy=location.pathname==='/print-study/v1';
const endpoint=legacy?'/api/print-study':'/api/print-study/courts';
const storageKey=legacy?'trenches/room-and-maker-1':'trenches/same-court-and-maker-2';
if(!legacy)$('room-task').textContent='One resident worked in two courts from the same source family. Both prints share the brief, materials and starting seed. Which print belongs to Plan A? The other belongs to Plan B.';
let token='';
try{token=localStorage.getItem(storageKey)??'';}catch{}
let busy=false;
function el(tag,text){
  const node=document.createElement(tag);node.textContent=text;return node;
}
function figure(src,label){
  const image=document.createElement('img');image.src=src;image.alt=label;
  const card=document.createElement('figure'),cap=el('figcaption',label);
  card.append(image,cap);return {card,cap};
}
async function api(action='',body=null){
  const res=await fetch(endpoint+action,{method:body?'POST':'GET',cache:'no-store',
    headers:{...(token?{authorization:'Bearer '+token}:{}),...(body?{'content-type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})});
  const result=await res.json();
  if(!res.ok){
    if(res.status===401){token='';try{localStorage.removeItem(storageKey);}catch{}}
    throw Error(result.error??'Unable to read the study.');
  }
  return result;
}
function report(r){
  const box=$('results');box.hidden=false;box.replaceChildren(el('h2','What the five readers saw'));
  if(r.conditions){
    const comparisons=el('ul','');
    for(const c of r.conditions)comparisons.append(el('li','Room guides '+c.guides+' — '+c.matches+' of '+c.readers+' readers matched the courts.'));
    box.append(comparisons,el('p','Each reader saw one version of the same pair. Groups of two and three can suggest what to examine in a larger study. Read the explanations for evidence that the arrangement of subjects and captions carried the match.'));
  }
  box.append(el('p',r.roomMatches+' of 5 matched both prints to their rooms. Review the physical cue in each explanation before counting a cue-supported match.'),
    el('p',r.makerMatches+' of '+r.makerTrials+' maker guesses were correct. Random independent guesses among four names would average 5 of 20. This small study describes these prints and readers.'));
  const scores=el('ul','');
  for(const row of r.residents)scores.append(el('li',row.role+' identified by '+row.correct+' of 5 readers.'));
  const details=el('details',''),answers=el('ol','');details.append(el('summary','Read anonymous answers'));
  for(const entry of r.answers){
    const li=el('li',entry.roomMatch?'Matched both rooms. ':'Reversed the rooms. ');li.append(el('q',entry.cue),el('br',''),el('small',(entry.guides?'Room guides '+entry.guides+'. ':'')+'Plan A: '+entry.planShown+'. Selected print: '+entry.printChosen+'. Maker guesses: '+entry.guesses.map(g=>g.maker+' → '+g.guess).join(', ')+'.'));answers.append(li);
  }
  details.append(answers);box.append(scores,details);
}
function display(state){
  $('progress').textContent=state.completed+' of '+state.target+' completed. '+(state.closed?'The study is closed.':'');
  $('intro').hidden=state.closed||state.submitted||!$('form').hidden;
  if(state.closed||state.submitted){
    $('form').hidden=true;$('message').textContent=state.submitted?'Your answers have been recorded.':'';
    $('retry').hidden=state.closed;
    if(state.closed)report(state.report);
  }
}
function build(q){
  $('room-brief').textContent='Brief — '+q.roomBrief;
  $('maker-brief').textContent='Brief — '+q.makerBrief+' Halfway — '+q.midpoint;
  $('plans').replaceChildren(...q.plans.map((src,i)=>figure(src,'Plan '+['A','B'][i]).card));
  $('room-prints').replaceChildren(...q.prints.map((src,i)=>{
    const name='Print '+(i+1), {card,cap}=figure(src,name);
    const radio=document.createElement('input');radio.type='radio';radio.name='room';radio.value=String(i);radio.required=true;
    const label=el('label','');label.append(radio,' '+name);cap.replaceChildren(label);return card;
  }));
  $('maker-prints').replaceChildren(...q.makerPrints.map((src,i)=>{
    const name='Print '+String(i+1),{card,cap}=figure(src,name),label=el('label',name+' · maker');
    const select=document.createElement('select');select.name='maker';select.required=true;
    select.add(new Option('Choose a resident',''));for(const maker of q.names)select.add(new Option(maker,maker));
    label.append(select);cap.replaceChildren(label);return card;
  }));
  $('intro').hidden=true;$('form').hidden=false;$('room').hidden=false;$('makers').hidden=true;
}
async function guard(fn){
  if(busy)return;busy=true;$('start').disabled=$('submit').disabled=true;$('message').textContent='';
  try{await fn();}catch(err){$('message').textContent=err.message;$('retry').hidden=false;}
  finally{busy=false;$('start').disabled=$('submit').disabled=false;}
}
$('start').onclick=()=>guard(async()=>{
  const s=await api('/start',{});display(s);
  if(s.questions){
    token=s.token;try{localStorage.setItem(storageKey,token);}catch{}
    build(s.questions);
  }
});
$('to-makers').onclick=()=>{
  const answer=document.querySelector('input[name="room"]');
  if(!answer.reportValidity()||!$('cue').reportValidity())return;
  if(!$('cue').value.trim()){ $('message').textContent='Please describe your cue, or say you guessed.';return; }
  $('message').textContent='';$('room').hidden=true;$('makers').hidden=false;$('makers').scrollIntoView();
};
$('form').onsubmit=event=>{
  event.preventDefault();const data=new FormData(event.currentTarget);
  guard(async()=>{
    const state=await api('/submit',{printChoice:Number(data.get('room')),cue:$('cue').value,guesses:data.getAll('maker')});
    display(state);
    if(state.closed&&!state.submitted)$('message').textContent='The fifth response arrived before yours. The study is closed.';
  });
};
async function progress(){const s=await api();display(s);}
$('retry').onclick=()=>guard(progress);
guard(progress);
