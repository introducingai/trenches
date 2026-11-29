import {studySets,studyCard} from './trait-study-plates.mjs';

const controls=document.getElementById('controls'), cards=document.getElementById('cards');
function node(tag, value, cls){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(value!==undefined)el.textContent=value;
  return el;
}
const names={base:'Founding plate',proof:'Proposed proof'};
const pairOptions=[...controls.elements.set.options].map(option=>option.text);
function artFrame(input, type, title){
  const figure=node('figure'), frame=node('div',undefined,'frame'), image=node('img');
  image.alt=names[type]+' · '+title;
  image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(input[type]);
  frame.append(image);figure.append(frame,node('figcaption',names[type],'caption'));
  return figure;
}
function traitList(rows){
  const details=node('details'),list=node('dl');
  details.append(node('summary','Trait sheet'));
  for(const r of rows){
    const row=node('div',undefined,'row'), dd=node('dd');
    dd.append(node('strong',r.value),node('span',r.frequency,'count'),node('span',r.meaning,'meaning'));
    row.append(node('dt',r.key),dd);list.append(row);
  }
  details.append(list);return details;
}
function readUrl(){
  const params=new URLSearchParams(location.search);
  for(const [key,allowed] of Object.entries({kind:['trench','resident'],set:Object.keys(studySets),view:Object.keys(names).concat('both')}))
    if(allowed.includes(params.get(key)))controls.elements[key].value=params.get(key);
  controls.elements.blind.checked=params.get('blind')==='1';
}
function draw(){
  const {kind,set,view,blind}=controls.elements;
  for(const [index,option] of Array.from(set.options).entries()){
    option.text=blind.checked?'Comparison '+(index+1):pairOptions[index];
  }
  cards.classList.toggle('blind-mode',blind.checked);
  cards.replaceChildren();
  for(const [i,id] of studySets[set.value].entries()){
    const entry=studyCard(id,kind.value), serial=String(id).padStart(4,'0');
    const article=node('article'),anonymous='Plate '+(i?'B':'A');
    if(blind.checked){article.append(node('h2',anonymous));}
    else{
      article.append(node('p',(kind.value==='trench'?'Trench':'Resident')+' / '+serial,'edition-label'),node('h2',entry.title),node('p',entry.subtitle,'sub'));
    }
    const frames=node('div',undefined,view.value==='both'?'frames double':'frames');
    for(const type of view.value==='both'?['base','proof']:[view.value])frames.append(artFrame(entry,type,blind.checked?anonymous:entry.title+' '+serial));
    article.append(frames);
    if(!blind.checked){
      article.append(node('p',entry.read,'read'),traitList(entry.traits));
      const bench=node('a',kind.value==='trench'?'Stage the same Billposter and brief here ↗':'Inspect the founding pair ↗','bench');
      bench.href=kind.value==='trench'?'/editions?resident=3&brief=0&bench=1#edition-'+id:'/pairs?trench='+id+'&resident='+id;
      article.append(bench);
    }
    cards.append(article);
  }
}
controls.addEventListener('change',()=>{
  const data=new FormData(controls), params=new URLSearchParams();
  for(const [key,value] of data)params.set(key,key==='blind'?'1':value);
  history.replaceState(null,'','?'+params);draw();
});
readUrl();draw();
