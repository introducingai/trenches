import {record,trenchPlate,residentPlate,supply} from './pair-profile.mjs';
import {prompts} from './commission-briefs.mjs';
import {census} from './pair-census.mjs';
const el=id=>document.getElementById(id);
const percent=n=>Number((n*100/supply).toFixed(3))+'%';
function cell(tag,value){const c=document.createElement(tag);c.textContent=value;return c;}
function randomId(){
  const slot=new Uint32Array(1),limit=2**32-(2**32%supply);
  do{crypto.getRandomValues(slot);}while(slot[0]>=limit);
  return 1+slot[0]%supply;
}
const downloads=new Map();
function drawPlate(kind,plate,partner){
  const meta=record(plate),id=plate.properties.edition;
  const image=el(kind+'-art');
  image.src=meta.image;image.alt=kind==='trench'?plate.name+', overhead plan':plate.name+', resident print';
  el(kind+'-title').textContent=plate.name;
  el(kind+'-caption').textContent=kind==='trench'?plate.properties.evidence.form+' · '+plate.properties.evidence.site:plate.properties.recipe.family+' workshop · '+plate.attributes.find(a=>a.trait_type==='Working habit').value;
  const list=el(kind+'-traits');list.replaceChildren();
  for(const a of plate.attributes){
    const row=document.createElement('div'),count=cell('dd',percent(census[kind][a.trait_type][a.value]));
    count.className='count';count.title=census[kind][a.trait_type][a.value]+' of '+supply;
    row.append(cell('dt',a.trait_type),cell('dd',a.value),count);list.append(row);
  }
  meta.properties={...meta.properties,studyPair:{trench:kind==='trench'?id:partner,resident:kind==='resident'?id:partner},evidenceClass:'browser preview'};
  if(downloads.has(kind))URL.revokeObjectURL(downloads.get(kind));
  const url=URL.createObjectURL(new Blob([JSON.stringify(meta,null,2)],{type:'application/json'}));
  downloads.set(kind,url);const link=el(kind+'-json');link.href=url;link.download=kind+'-'+id+'.json';
}
for(const [i,prompt] of prompts.slice(0,3).entries())el('brief').add(new Option(prompt,String(i)));
function show(){
  const p=new URLSearchParams(location.search);
  const parse=(key,fallback)=>{const n=Number(p.get(key));return Number.isInteger(n)&&n>=1&&n<=supply?n:fallback;};
  const a=parse('trench',3),b=parse('resident',2);
  drawPlate('trench',trenchPlate(a),b);drawPlate('resident',residentPlate(b),a);
  const setBrief=()=>{el('bench').href='/editions?resident='+b+'&brief='+el('brief').value+'&bench=1#edition-'+a;};
  el('brief').onchange=setBrief;setBrief();
}
el('draw').onclick=()=>{
  history.pushState(null,'','?trench='+randomId()+'&resident='+randomId());show();
};
for(const [kind,groups] of Object.entries(census)){
  const t=document.createElement('table');t.append(cell('caption',kind==='trench'?'Trench traits':'Resident traits'));
  for(const [trait,counts] of Object.entries(groups)){
    const header=t.insertRow(),head=cell('th',trait);head.colSpan=3;head.className='group';header.append(head);
    for(const [label,n] of Object.entries(counts).sort((a,b)=>b[1]-a[1])){
      const row=t.insertRow();row.append(cell('td',label),cell('td',n+' / '+supply),cell('td',percent(n)));
    }
  }
  el('tables').append(t);
}
window.addEventListener('popstate',show);show();
