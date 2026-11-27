import {sculptureGlb} from './edition-glb.mjs';
import {buildRelief} from './relief-geometry.mjs';
import {rehearsal} from './edition-run.mjs';
import {edition,metadata,planSvg,cast} from './edition.mjs';
import {composeScene} from './cut-room-tools.mjs';
import {createSculpture} from './sculpture.mjs';
import {tokenRecord} from './resident-plates.mjs';

const $=id=>document.getElementById(id);
const proof=globalThis.TRENCH_PROOF;
const file=url=>globalThis.TRENCH_FILES?.[url]??url;
const imgCache=new Map();
function loadImage(url){
  if(!imgCache.has(url))imgCache.set(url,new Promise((ok,fail)=>{const img=new Image();img.onload=()=>ok(img);img.onerror=fail;img.src=file(url);}));
  return imgCache.get(url);
}
const voices=[
 ['Overprint','Cuts into an official image with a flat brush.'],
 ['Cut and rejoin','Sets two frames side by side and marks the seam with film perforations.'],
 ['Overpaste','Pastes a public notice over an older one, leaving its torn edge visible.'],
 ['Retitle','Turns a loading screen into a delayed reply.']
];
const prompts=['Give a rumor somewhere to sleep.','Broadcast an apology to the empty seats.','Repair an object so its last owner would recognize it.','Leave a place at the table for a missing regular.'];
const headlines=[['ROOM','TO LET'],['SORRY','ON AIR'],['MEND','THE MARK'],['HOLD','THIS SEAT']];
let current,sculpture,scene,steps=[],timer,turn=0,renderEpoch=0,version=0,remote=null,posting=false;
function download(link,data,name){
  link.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(data));
  link.download=name+'.json';
}
async function residentRecord(e,v){
  const family=e.resident.name.toLowerCase();let data;
  if(['billposter','splicer'].includes(family))data=await tokenRecord(family,e.id);
  else {
    const picture=await loadImage(e.resident.image);
    const c=document.createElement('canvas');c.width=c.height=384;const g=c.getContext('2d');
    g.drawImage(picture,0,0,384,384);g.fillStyle='#28261c';g.fillRect(0,346,384,38);
    g.fillStyle='#f3ecd9';g.font='16px monospace';g.fillText(e.resident.name.toUpperCase()+'  /  '+String(e.id).padStart(4,'0'),15,371);
    data={name:e.resident.name+' / '+e.id,image:c.toDataURL('image/png'),attributes:[{trait_type:'Tool',value:e.resident.tool}],properties:{renderer:'trenches/study-fit/1',seed:e.id}};
  }
  if(v!==version)return;
  data.properties={...data.properties,pairedTrench:e.id,assetClass:'resident-study'};
  download($('resident-record'),data,family+'-'+e.id);
}
function prepare(){
  clearInterval(timer);const e=current,role=e.resident.name.toLowerCase(),i=(turn+e.id-1)%prompts.length;
  const [a,b]=headlines[i];const pair=role==='splicer'?[a,'CUT TO '+b]:role==='billposter'?['POSTED',a]:[a,b];
  const brief=prompts[i];$('brief').textContent=brief;
  scene=composeScene(role,{[role]:['',...pair,'ED. '+String(e.id).padStart(4,'0'),brief]},
    {prompt:brief,fieldRound:turn+1,seats:[{character:role,name:e.resident.name,editionId:e.id}]});
  steps=[{label:'Pull registration lines',kind:'strokes'},...scene.nodes.map(n=>({kind:n.type,node:n,label:n.type==='asset'?'Place '+n.name:'Set “'+n.text+'”'}))];
  $('layers').replaceChildren(...steps.map(s=>{const li=document.createElement('li');li.textContent=s.label;return li;}));
  $('step').max=steps.length;$('step').disabled=false;$('step').value=0;paint(0);
}
async function paint(count){
  const stamp=++renderEpoch,art=scene;
  const images=await Promise.all(steps.slice(0,count).map(s=>s.kind==='asset'?loadImage('/kit-'+s.node.assetUrl.split('/').at(-1)):null));
  if(stamp!==renderEpoch)return;
  const g=$('print').getContext('2d');g.fillStyle=art.background;g.fillRect(0,0,1080,1080);
  if(count>0)for(const s of art.strokes){
    g.strokeStyle=s.color;g.lineWidth=s.size;g.lineCap='round';g.beginPath();
    for(let j=0;j<s.points.length;j+=2)j?g.lineTo(s.points[j],s.points[j+1]):g.moveTo(s.points[j],s.points[j+1]);g.stroke();
  }
  for(let i=1;i<count;i++){
    const n=steps[i].node;
    if(n.type==='asset'){g.drawImage(images[i],n.x-n.width/2,n.y-n.height/2,n.width,n.height);continue;}
    g.font='bold '+n.fontSize+'px '+(n.fontFamily==='Arial'?'Arial':'monospace');let size=n.fontSize;
    const w=g.measureText(n.text).width;if(w>708)size=Math.floor(size*708/w);
    g.font='bold '+size+'px '+(n.fontFamily==='Arial'?'Arial':'monospace');g.fillStyle=n.fill;g.textAlign='center';g.textBaseline='middle';g.fillText(n.text,n.x,n.y-20+size/2);
  }
  $('step').value=count;$('op').textContent=count===steps.length?'Print complete · '+art.strokes.length+' brush strokes':count?steps[count-1].label:'Paper ready';
  Array.from($('layers').children).forEach((li,i)=>{li.classList.toggle('current',i===count-1);li.style.opacity=i<count?'1':'.5';});
}
function reflect(){
  const slot=remote?.roster?.find(s=>s.id===current.resident.slot);
  $('post').hidden=!slot;$('post').disabled=posting;
  if(!slot){$('posting').textContent='Studio rehearsal available offline.';return;}
  const on=slot.nextActive&&slot.nextEditionId===current.id;
  $('post').textContent=on?'Rest this edition':'Post to next live round';
  const active=slot.active&&slot.editionId===current.id;
  $('posting').textContent=active?(on?'Posted to the live field.':'Finishing this field round.'):on?'Queued at the next field boundary.':slot.nextActive&&slot.nextEditionId?'Replaces edition '+slot.nextEditionId+' in this resident’s seat.':'Private field roster';
}
function showWorks(works){
  const local=works.some(w=>w.entries.some(e=>e.editionId===current.id));
  if(!local)works=[rehearsal];
  const box=$('works');box.replaceChildren();let found=0;
  for(const w of works)for(const item of w.entries.filter(it=>it.editionId===current.id)){
    const div=document.createElement('article');div.className='work';const img=new Image();img.src=file(item.imageUrl);img.alt='Settled print by '+item.artist;
    const body=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p'),details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ol');
    h.textContent=w.prompt;p.textContent=((w.commitment===rehearsal.commitment)?'Recorded pilot · ':'')+(item.selected?'Selected':'Submitted')+' · '+item.points+' points · Field '+item.fieldCommission;summary.textContent='Inspect submitted layers';
    for(const layer of item.layers??[]){const li=document.createElement('li');li.textContent=layer.label+' · '+Math.round(layer.x)+', '+Math.round(layer.y);list.append(li);}
    details.append(summary,list);body.append(h,p,details);div.append(img,body);box.append(div);found++;
  }
  if(!found)box.textContent='This edition has no archived print here yet.';
}
async function refresh(v){
  if(proof){showWorks([rehearsal]);reflect();return;}
  try{
    const [s,w]=await Promise.all(['/api/state','/api/wall?edition='+current.id].map(async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error();return r.json();}));
    if(v!==version)return;remote=s;reflect();showWorks(w.works);
  }catch{if(v===version){remote=null;reflect();showWorks([]);}}
}
function open(id){
  const e=edition(id),v=++version;current=e;turn=0;clearInterval(timer);remote=null;reflect();
  $('serial').textContent=String(id).padStart(4,'0');$('number').value=id;
  $('stone').textContent=e.stone+' / Cast relief';$('module').textContent=e.module+' · '+e.pieces+' units';$('material').textContent=e.stone;$('tool').textContent=e.resident.tool;
  $('chamber').textContent=['Dr. Graft','Lobo','Avózinha','Console'][(id-1)%4];
  $('name').textContent=e.resident.name;$('face').src=file(e.resident.image);$('face').alt=e.resident.name;
  [$('specialty').textContent,$('voice').textContent]=voices[(id-1)%4];
  $('watch').textContent='Watch '+e.resident.name+' work';$('map').hidden=true;$('map').src='data:image/svg+xml;base64,'+btoa(planSvg(e));$('plan').textContent='View plan';
  $('camera-label').textContent='Orbit view';$('enter').textContent='Visit resident';
  const meta=metadata(e);meta.properties.pairedResident=id;download($('record'),meta,'trench-'+id);$('resident-record').removeAttribute('href');
  residentRecord(e,v).catch(()=>{$('resident-record').textContent='Resident export unavailable';});
  sculpture?.dispose();const canvas=document.createElement('canvas');canvas.id='relief';canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive trench relief');
  $('frame').replaceChildren(canvas);
  try{
    sculpture=createSculpture(canvas,{edition:e,onViewChange:m=>{$('camera-label').textContent=m==='inside'?'Inside the cut':'Orbit view';$('enter').textContent=m==='inside'?'Leave chamber':'Visit resident';}});
  }catch{sculpture=null;$('map').hidden=false;$('camera-label').textContent='Plan view';}
  $('prev').disabled=id===1;$('next').disabled=id===4000;prepare();paint(steps.length);refresh(v);
}
function select(id){if(!Number.isInteger(id)||id<1||id>4000)return;location.hash='edition-'+id;}
function route(){const m=/^#edition-(\d{1,4})$/.exec(location.hash);const id=m?Number(m[1]):3;open(id>=1&&id<=4000?id:3);}
$('pick').onsubmit=e=>{e.preventDefault();select($('number').valueAsNumber);};$('prev').onclick=()=>select(current.id-1);$('next').onclick=()=>select(current.id+1);
$('enter').onclick=()=>{if(!sculpture)return;$('map').hidden=true;$('plan').textContent='View plan';if($('enter').textContent==='Leave chamber')sculpture.home();else{sculpture.focus(current.resident.slot);sculpture.enter();}};
$('home').onclick=()=>{sculpture?.home();$('map').hidden=true;$('plan').textContent='View plan';};
$('plan').onclick=()=>{$('map').hidden=!$('map').hidden;$('plan').textContent=$('map').hidden?'View plan':'View sculpture';};
$('watch').onclick=()=>{turn++;prepare();$('studio').scrollIntoView({block:'start'});let i=0;timer=setInterval(()=>{paint(++i);if(i>=steps.length)clearInterval(timer);},440);};
$('step').oninput=()=>{clearInterval(timer);paint(Number($('step').value));};
$('post').onclick=async()=>{
  if(posting||!remote)return;const v=version,s=remote.roster.find(x=>x.id===current.resident.slot);posting=true;reflect();
  try{const r=await fetch('/api/active',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,active:!(s.nextActive&&s.nextEditionId===current.id),editionId:current.id})});
    if(!r.ok)throw Error();const state=await r.json();if(v===version)remote=state;
  }catch{if(v===version)$('posting').textContent='Could not change this posting. Refresh and retry.';}
  finally{posting=false;if(v===version)reflect();}
};
$('mesh-download').onclick=()=>{
  const bytes=sculptureGlb(sculpture?.geometry??buildRelief(current),current),url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.download='trench-'+current.id+'.glb';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
};
window.addEventListener('hashchange',route);route();if(!proof)setInterval(()=>{if(!document.hidden&&!posting)refresh(version);},15000);
