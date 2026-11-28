const $=id=>document.getElementById(id);
const key='trenches/production-rooms-3',draftKey=key+'/draft',base='/api/print-study/rooms';
const archives=[['trenches/same-court-and-maker-2','/print-study/v2','/api/print-study/courts'],['trenches/room-and-maker-1','/print-study/v1','/api/print-study']];
function stored(storage,name){try{return window[storage].getItem(name);}catch{return null;}}
function put(storage,name,value){try{if(value===null)window[storage].removeItem(name);else window[storage].setItem(name,value);}catch{}}
let token=stored('localStorage',key)||'',questions,answers=[],pastReader=false;
function node(tag,text){const n=document.createElement(tag);n.textContent=text;return n;}
function picture(src,title){
  const img=document.createElement('img');img.src=src;img.alt=title;
  const zoom=document.createElement('a');zoom.href=src;zoom.target='_blank';zoom.rel='noopener';zoom.setAttribute('aria-label','Open full-size '+title);zoom.append(img);
  const card=node('figure',''),caption=node('figcaption',title);card.append(zoom,caption);return {card,caption};
}
async function fetchStudy(path='',body,endpoint=base,bearer=token){
  const res=await fetch(endpoint+path,{method:body?'POST':'GET',cache:'no-store',
    headers:{...(bearer?{authorization:'Bearer '+bearer}:{}),...(body?{'content-type':'application/json'}:{})},
    ...(body?{body:JSON.stringify(body)}:{})});
  const value=await res.json();
  if(!res.ok)throw Object.assign(new Error(value.error??'Unable to load the study.'),{status:res.status});
  return value;
}
function closed(report){
  const box=$('results');box.hidden=false;box.replaceChildren(node('h2','Five readers finished'));
  const raw=node('ul','');for(const x of report.families)raw.append(node('li',x.family+' — '+x.rawMatches+' of '+x.trials+' raw choices matched.'));
  box.append(raw,node('p','The cue-qualified result comes from two independent reviewers coding the physical explanations. A correct choice alone gives no cue credit. The registered threshold requires at least two supported matches per reader and four qualifying readers out of five.'),
    node('p','Maker guesses — '+report.makerMatches+' of '+report.makerTrials+' correct. Equal independent guessing would average five correct.'));
  const roles=node('ul','');for(const r of report.residents)roles.append(node('li',r.role+' — '+r.correct+' of 5.'));box.append(roles);
  const link=node('a','Download the anonymous response record');link.href=base;link.download='production-rooms-3.json';box.append(link);
  const details=node('details','');details.append(node('summary','Read anonymous explanations'));
  const list=node('ol','');for(const r of report.cueReview)list.append(node('li',r.item+' · '+r.family+' — '+(r.guessed?'Guessed.':r.cue)));
  details.append(list);box.append(details);
}
function showState(s){
  $('progress').textContent=s.completed+' of '+s.target+' completed.'+(s.closed?' The study is closed.':'');
  if(s.closed||s.submitted){
    $('trial').hidden=$('maker').hidden=$('intro').hidden=true;
    $('retry').hidden=s.closed;
    if(s.submitted){$('message').textContent='Your answers have been recorded.';put('sessionStorage',draftKey,null);}
    if(s.closed)closed(s.report);
  }else $('intro').hidden=Boolean(questions)||pastReader;
}
function saveDraft(){put('sessionStorage',draftKey,JSON.stringify({token,answers}));}
function showTrial(){
  const i=answers.length,q=questions.trials[i];$('trial').hidden=false;$('maker').hidden=true;
  $('trial-title').textContent='Room match '+(i+1)+' of '+questions.trials.length;$('brief').textContent=q.brief;
  $('plans').replaceChildren(...q.plans.map((src,j)=>picture(src,'Plan '+['A','B'][j]).card));
  $('prints').replaceChildren(...q.prints.map((src,j)=>{
    const title='Print '+(j+1),{card,caption}=picture(src,title),label=node('label','');
    const radio=document.createElement('input');radio.type='radio';radio.name='choice';radio.value=j;radio.required=true;
    label.append(radio,' '+title);caption.replaceChildren(label);return card;
  }));
  $('guessed').checked=false;$('cue').value='';$('cue').disabled=false;$('cue').required=true;$('trial-title').focus();
}
function showMakers(){
  $('trial').hidden=true;$('maker').hidden=false;
  $('maker-brief').textContent=questions.makerBrief+' Halfway — '+questions.midpoint;
  $('maker-prints').replaceChildren(...questions.makerPrints.map((src,j)=>{
    const title='Maker print '+(j+1),{card,caption}=picture(src,title),label=node('label',title);
    const select=document.createElement('select');select.name='maker';select.required=true;select.add(new Option('Choose a resident',''));
    for(const name of questions.names)select.add(new Option(name,name));
    label.append(select);caption.replaceChildren(label);return card;
  }));$('maker-title').focus();
}
async function guarded(action){
  if($('start').disabled)return;
  $('start').disabled=$('submit').disabled=true;$('message').textContent='';
  try{await action();}catch(e){$('message').textContent=e.message;$('retry').hidden=false;}
  finally{$('start').disabled=$('submit').disabled=false;}
}
async function progress(){
  // An open default-page v2 session can finish on its original images and endpoint after an upgrade.
  if(!token){
    for(const [oldKey,path,api] of archives){
      const old=stored('localStorage',oldKey);if(!old)continue;
      const link=node('a','Open your earlier study');link.href=path;$('archive').replaceChildren(link);$('archive').hidden=false;
      let previous;
      try{previous=await fetchStudy('',undefined,api,old);}catch(e){if(e.status===401)continue;throw e;}
      if(!previous.submitted&&!previous.closed){location.replace(path);return;}
      pastReader=true;$('archive').prepend('This browser took part in an earlier cohort. ');break;
    }
  }
  let state;
  try{state=await fetchStudy();}catch(e){
    if(e.status!==401||!token)throw e;
    token='';put('localStorage',key,null);put('sessionStorage',draftKey,null);
    return progress();
  }
  if(token&&!state.closed&&!state.submitted&&!questions)$('start').textContent='Resume blind study';
  showState(state);
}
$('start').onclick=()=>guarded(async()=>{
  const s=await fetchStudy('/start',{});showState(s);if(!s.questions)return;
  token=s.token;put('localStorage',key,token);questions=s.questions;
  let previous;try{previous=JSON.parse(stored('sessionStorage',draftKey));}catch{}
  answers=previous?.token===token&&Array.isArray(previous.answers)?previous.answers:[];
  $('intro').hidden=true;answers.length===questions.trials.length?showMakers():showTrial();
});
$('guessed').onchange=()=>{const guess=$('guessed').checked;$('cue').disabled=guess;$('cue').required=!guess;};
$('match').onsubmit=e=>{
  e.preventDefault();const guessed=$('guessed').checked,cue=guessed?'':$('cue').value.trim();
  if(!guessed&&!cue){$('message').textContent='Describe the physical cue, or mark that you guessed.';return;}
  answers.push({choice:Number(new FormData(e.currentTarget).get('choice')),cue,guessed});saveDraft();
  $('message').textContent='';answers.length===questions.trials.length?showMakers():showTrial();
};
$('makers').onsubmit=e=>{
  e.preventDefault();const guesses=new FormData(e.currentTarget).getAll('maker');
  guarded(async()=>showState(await fetchStudy('/submit',{trials:answers,guesses})));
};
$('retry').onclick=()=>guarded(progress);
guarded(progress);
