import {sculptureGlb} from './edition-glb.mjs';
import {buildRelief} from './relief-geometry.mjs';
import {rehearsal} from './edition-run.mjs';
import {siteRound} from './site-round.mjs';
import {studioRound} from './studio-round.mjs';
import {currentCatalogueVersion,edition,metadata,planSvg,cast} from './edition.mjs';
import {composeScene,operationLabel,remember,chooseRevision,kitForBrief} from './cut-room-tools.mjs';
import {printSite} from './print-room.mjs';
import {materials,tile,columns} from './studio-kit.mjs';
import {materials as officeMaterials} from './office-kit.mjs';
const studioMaterial=new Map([...materials,...officeMaterials].map(m=>[m.id,m]));
const carryMaterials=new Map(materials.filter(m=>m.url.startsWith('/assets/memes/') && officeMaterials.some(o=>o.url===m.url)).map(m=>[m.url.split('/').at(-1),m]));
import {createSculpture} from './sculpture.mjs';
import {residentBirth,residentPlate,record} from './pair-profile.mjs';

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
 ['Paste brush','Favors torn notices and overpasting. The brief can call for a different move.'],
 ['Retitle','Turns a loading screen into a delayed reply.']
];
import {prompts} from './commission-briefs.mjs';
const headlines=[['ROOM','TO LET'],['SORRY','ON AIR'],['MEND','THE MARK'],['HOLD','THIS SEAT'],['ERRATA','ENCLOSED'],['NOTICE','REISSUED']];
for (const [index,prompt] of prompts.entries()) {
  const option=document.createElement('option');
  option.value=String(index);
  option.textContent=prompt;
  $('brief-choice').append(option);
}
let rehearsalHistory=[];
let carryOptions=new Map(),comparison=null,lastBench=null;
let current,sculpture,scene,steps=[],timer,turn=0,renderEpoch=0,version=0,remote=null,posting=false;
function download(link,data,name){
  link.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(data));
  link.download=name+'.json';
}
function residentRecord(e){
  const plate=residentPlate(e.id),data=record(plate);
  data.properties={...data.properties,rehearsalTrench:e.id,evidenceClass:'field rehearsal'};
  download($('resident-record'),data,'resident-'+e.id);
}
const params=new URLSearchParams(location.search);
const catalogueVersion=params.get('catalogue')==='1'?1:params.get('catalogue')==='2'?2:currentCatalogueVersion;
if(/^[0-2]$/.test(params.get('brief')??''))$('brief-choice').value=params.get('brief');
const guestId=Number(params.get('resident'));
const guest=Number.isInteger(guestId)&&guestId>=1&&guestId<=4000?residentBirth(guestId):null;
function carryMenu(works,liveReceipts){
  const select=$('carry-choice'),previous=select.value;
  carryOptions=new Map();
  const used=new Set();
  for(const w of works)for(const e of w.entries){
    const key=w.commitment+'|'+e.id;
    if(used.has(key))continue;
    used.add(key);
    const layer=(e.layers??[]).find(n=>n.kind==='asset'&&carryMaterials.has(n.asset));
    if(!layer)continue;
    const material=carryMaterials.get(layer.asset);
    carryOptions.set(key,{entry:e.id,receipt:w.commitment,assetUrl:material.url,label:layer.label+' · '+e.artist,source:liveReceipts.has(w.commitment)?{work:w.id,entry:e.id,asset:layer.asset}:null});
  }
  select.replaceChildren(new Option(remote?.inherited?.inscription?'Field object · '+remote.inherited.inscription:'Field object · founding bowl','field'));
  for(const [key,p] of carryOptions)select.add(new Option(p.label+(p.source?' · wall':' · rehearsal'),key));
  if(carryOptions.has(previous))select.value=previous;
}
function prepare(control=null){
  clearInterval(timer);
  const e=current,maker=control?.maker??guest??residentBirth(e.id),role=maker.craft.name.toLowerCase(),index=control?.index??($('brief-choice').value===''?(turn+e.id-1)%prompts.length:Number($('brief-choice').value));
  const brief=prompts[index],kit=kitForBrief(brief),site=printSite(e);
  const [a,b]=headlines[index];
  const parent=control?control.parent:carryOptions.get($('carry-choice').value)??null;
  const inherited=control?.inherited??remote?.inherited??{motif:'bowl'};
  const round=control?.round??turn+1,decisionSeed=control?.decisionSeed??maker.id;
  const history=control?.history??rehearsalHistory;
  lastBench={index,round,parent,inherited,decisionSeed,history,maker};
  $('bench-cast').textContent=maker.craft.name+' #'+maker.id+' · '+maker.habit+' · working in trench #'+e.id;
  const stageRumor=index===0 && role==='billposter';
  const folded=stageRumor && site.kind==='return';
  const cover=$('fold-paper'),button=$('turn-corner');
  cover.hidden=button.hidden=!folded;
  cover.style.width=(100*(1-site.split))+'%';
  cover.style.left=site.reverse?'0':'auto';cover.style.right=site.reverse?'auto':'0';
  button.textContent='Turn the corner';button.setAttribute('aria-expanded','false');
  button.onclick=()=>{
    cover.hidden=!cover.hidden;
    button.setAttribute('aria-expanded',String(cover.hidden));
    button.textContent=cover.hidden?'Fold the print':'Turn the corner';
  };
  const plan={catalogueVersion,stageRumor,prompt:brief,fieldRound:round,decisionSeed,inherited,history:{[role]:history},seats:[{character:role,editionId:e.id,parent,preferredMethod:maker.preferredMethod}]};
  $('brief').textContent=brief;
  const recipe={[role]:[a,b]};
  scene=composeScene(role,recipe,plan);
  const reply=composeScene(role,recipe,{...plan,candidate:'reply'});
  const rules=kit==='office'?['Add one error popup.','Make the image look older.','Add a red censor bar.']:['Flip one face horizontally.','Add one caption graft.','Make the image look like a medical warning.','Make the chart the villain.'];
  const rule=rules[(round-1)%rules.length];
  const decision=chooseRevision(role,scene,reply,rule,kit),revised=decision.scene;
  const memory=remember(revised),methods={graft:'Graft',exchange:'Dialogue',sequence:'Sequence',overprint:'Overprint'};
  $('procedure').textContent=site.label+' · '+methods[memory.method]+' · '+(kit==='office'?'Dead Internet Office':'Chain Goblin');
  rehearsalHistory=[memory,...history].slice(0,2);
  steps=[{label:'Lay out the room on paper',kind:'strokes'},...scene.nodes.map(n=>({kind:n.type,node:n,label:folded && n.text==='MY OWN ECHO.'?'Paste the reply behind the fold':operationLabel(n)})),
    {label:'Second layout · move the reply',art:reply},{label:'Halfway · '+rule+' Revise layout '+(decision.index?'B':'A')+' · '+decision.action+'.',art:revised}];
  $('layers').replaceChildren(...steps.map(s=>{const li=document.createElement('li');li.textContent=s.label;return li;}));
  $('step').max=steps.length;$('step').disabled=false;$('step').value=0;paint(0);
}
async function paint(count){
  const stamp=++renderEpoch,active=steps[count-1],art=active?.art??scene;
  const visible=active?.art?art.nodes:steps.slice(0,count).filter(s=>s.node).map(s=>s.node);
  let sheet;
  const material=visible.find(n=>n.type==='asset');
  try{if(material)sheet=await loadImage(material.materialAssetId.startsWith('10000000-')?'/office-kit.webp':'/studio-kit.webp');}
  catch{if(stamp===renderEpoch)$('op').textContent='Could not load the studio materials. Reload to retry.';return;}
  if(stamp!==renderEpoch)return;
  const g=$('print').getContext('2d');g.fillStyle=art.background;g.fillRect(0,0,1080,1080);
  if(count>0)for(const s of art.strokes){
    g.strokeStyle=s.color;g.lineWidth=s.size;g.lineCap='round';g.beginPath();
    for(let j=0;j<s.points.length;j+=2)j?g.lineTo(s.points[j],s.points[j+1]):g.moveTo(s.points[j],s.points[j+1]);g.stroke();
  }
  for(const n of visible){
    if(n.type==='asset'){
      const {index}=studioMaterial.get(n.materialAssetId);
      g.save();g.translate(n.x,n.y);g.rotate(n.rotation*Math.PI/180);g.scale(n.scaleX??1,n.scaleY??1);
      g.filter=n.inverted?'invert(1)':n.grayscale?'grayscale(1)':'none';
      g.drawImage(sheet,(index%columns)*tile,Math.floor(index/columns)*tile,tile,tile,-n.width/2,-n.height/2,n.width,n.height);
      g.restore();continue;
    }
    g.font='bold '+n.fontSize+'px '+(n.fontFamily==='Arial'?'Arial':'monospace');
    g.fillStyle=n.fill;g.textAlign='center';g.textBaseline='middle';g.fillText(n.text,n.x,n.y-20+n.fontSize/2);
  }
  $('step').value=count;$('op').textContent=count?steps[count-1].label:'Paper ready';
  Array.from($('layers').children).forEach((li,i)=>{li.classList.toggle('current',i===count-1);li.style.opacity=i<count?'1':'.5';});
}
function reflect(){
  if(catalogueVersion===1){
    $('post').hidden=true;$('posting').textContent='Archived catalogue 1 · studio rehearsal';return;
  }
  const slot=remote?.roster?.find(s=>s.id===current.resident.slot);
  if(guest&&guest.id!==current.id){$('post').hidden=true;$('posting').textContent='Guest rehearsal · '+guest.craft.name+' #'+guest.id;return;}
  $('post').hidden=!slot;$('post').disabled=posting;
  if(!slot){$('posting').textContent='Studio rehearsal available offline.';return;}
  const on=slot.nextActive&&slot.nextEditionId===current.id;
  const source=carryOptions.get($('carry-choice').value)?.source;
  const changed=source && (slot.nextCarry?.work!==source.work || slot.nextCarry?.entry!==source.entry || slot.nextCarry?.asset!==source.asset);
  $('post').textContent=on?(changed?'Queue selected fragment':'Rest this edition'):'Post to next live round';
  const active=slot.active&&slot.editionId===current.id;
  $('posting').textContent=active?(on?'Posted to the live field.':'Finishing this field round.'):on?'Queued at the next field boundary.':slot.nextActive&&slot.nextEditionId?'Replaces edition '+slot.nextEditionId+' in this resident’s seat.':'Private field roster';
}
function showWorks(works,recent=[]){
  const liveReceipts=new Set([...works,...recent].map(w=>w.commitment));
  const recorded=[siteRound,studioRound,rehearsal];
  const seen=new Set(works.map(work=>work.commitment));
  works=[...works,...recorded.filter(work=>!seen.has(work.commitment))];
  carryMenu([...works,...recent],liveReceipts);
  const newest=works.find(work=>work.entries.some(item=>item.editionId===current.id));
  const mounted=newest?.entries.find(item=>item.editionId===current.id);
  sculpture?.setWallWork(mounted?{id:newest.commitment,imageUrls:[file(mounted.imageUrl)]}:null);
  const box=$('works');box.replaceChildren();let found=0;
  for(const w of works)for(const item of w.entries.filter(it=>it.editionId===current.id)){
    const div=document.createElement('article');div.className='work';const img=new Image();img.src=file(item.imageUrl);img.alt='Settled print by '+item.artist;
    const body=document.createElement('div'),h=document.createElement('h3'),p=document.createElement('p'),details=document.createElement('details'),summary=document.createElement('summary'),list=document.createElement('ol');
    h.textContent=w.prompt;
    p.textContent=(recorded.some(work=>work.commitment===w.commitment)?'Recorded pilot · ':'')+(item.selected?'Selected':'Submitted')+' · '+item.points+' points · Field '+item.fieldCommission;
    if(w.mutationRule)p.textContent+=' · Halfway rule: '+w.mutationRule;
    summary.textContent='Inspect submitted layers';
    for(const layer of item.layers??[]){const li=document.createElement('li');li.textContent=layer.label+' · '+Math.round(layer.x)+', '+Math.round(layer.y);list.append(li);}
    details.append(summary,list);body.append(h,p,details);
    if(item.parent?.work){
      const parent=document.createElement('a');parent.textContent='See the parent print';
      parent.href=item.parentPreview?file(item.parentPreview):'/api/wall/'+item.parent.work+'/art/'+encodeURIComponent(item.parent.entry);body.append(parent);
    }div.append(img,body);box.append(div);found++;
  }
  if(!found)box.textContent='This edition has no archived print here yet.';
}
async function refresh(v){
  if(proof){showWorks([]);reflect();return;}
  try{
    const [s,w,recent]=await Promise.all(['/api/state','/api/wall?edition='+current.id,'/api/wall'].map(async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw Error();return r.json();}));
    if(v!==version)return;remote=s;showWorks(w.works,recent.works);reflect();
  }catch{if(v===version){remote=null;reflect();showWorks([]);}}
}
function open(id){
  const e=edition(id,catalogueVersion),v=++version;const held=comparison;comparison=null;current=e;$('works').textContent='Reading this edition’s archive…';turn=0;rehearsalHistory=[];clearInterval(timer);remote=null;reflect();
  $('serial').textContent=String(id).padStart(4,'0');$('number').value=id;
  $('stone').textContent=e.pigment ? e.pigment.name+' / '+e.stone : e.stone+' / Catalogue '+catalogueVersion;
  $('module').textContent=e.module+' · '+e.pieces+' units';
  $('material').textContent=e.pigment ? e.pigment.name+' · '+e.pigment.origin : e.stone;
  $('pigment-story').textContent=e.pigment?.story??'';
  $('tool').textContent=e.resident.tool;
  $('chamber').textContent=['Dr. Graft','Lobo','Avózinha','Console'][(id-1)%4];
  $('name').textContent=e.resident.name;$('face').src=file(e.resident.image);$('face').alt=e.resident.name;
  [$('specialty').textContent,$('voice').textContent]=voices[(id-1)%4];
  $('watch').textContent='Watch '+(guest?.craft.name??e.resident.name)+' work';$('map').hidden=true;$('map').src='data:image/svg+xml;base64,'+btoa(planSvg(e));$('plan').textContent='View plan';
  $('camera-label').textContent='Orbit view';$('enter').textContent='Visit resident';
  const meta=metadata(e);meta.properties.rehearsalResident=id;download($('record'),meta,'trench-'+id);$('resident-record').removeAttribute('href');
  residentRecord(e);
  sculpture?.dispose();const canvas=document.createElement('canvas');canvas.id='relief';canvas.tabIndex=0;canvas.setAttribute('aria-label','Interactive trench relief');
  $('frame').replaceChildren(canvas);
  try{
    sculpture=createSculpture(canvas,{edition:e,onInspectWork:()=>$('history').scrollIntoView({block:'start'}),onViewChange:m=>{$('camera-label').textContent=m==='inside'?'Inside the cut':'Orbit view';$('enter').textContent=m==='inside'?'Leave chamber':'Visit resident';}});
  }catch{sculpture=null;$('map').hidden=false;$('camera-label').textContent='Plan view';}
  $('prev').disabled=id===1;$('next').disabled=id===4000;prepare(held);paint(steps.length);refresh(v);if(held){$('brief-choice').value=String(held.index);$('studio').scrollIntoView({block:'start'});}
}
function select(id){if(!Number.isInteger(id)||id<1||id>4000)return;location.hash='edition-'+id;}
function route(){const m=/^#edition-(\d{1,4})$/.exec(location.hash);const id=m?Number(m[1]):3;open(id>=1&&id<=4000?id:3);}
$('pick').onsubmit=e=>{e.preventDefault();select($('number').valueAsNumber);};$('prev').onclick=()=>select(current.id-1);$('next').onclick=()=>select(current.id+1);
$('enter').onclick=()=>{if(!sculpture)return;$('map').hidden=true;$('plan').textContent='View plan';if($('enter').textContent==='Leave chamber')sculpture.home();else{sculpture.focus(current.resident.slot);sculpture.enter();}};
$('home').onclick=()=>{sculpture?.home();$('map').hidden=true;$('plan').textContent='View plan';};
$('plan').onclick=()=>{$('map').hidden=!$('map').hidden;$('plan').textContent=$('map').hidden?'View plan':'View sculpture';};
$('brief-form').onsubmit=event=>{event.preventDefault();$('watch').click();};
$('watch').onclick=()=>{turn++;prepare();$('studio').scrollIntoView({block:'start'});let i=0;timer=setInterval(()=>{paint(++i);if(i>=steps.length)clearInterval(timer);},440);};
$('step').oninput=()=>{clearInterval(timer);paint(Number($('step').value));};
$('repeat-room').onclick=()=>{
  let target=$('compare-number').valueAsNumber;
  if(!Number.isInteger(target)||target<1||target>4000||target===current.id)target=current.id===3?3003:3;
  comparison={...lastBench};select(target);
};
$('carry-choice').onchange=reflect;
$('post').onclick=async()=>{
  if(posting||!remote)return;const v=version,s=remote.roster.find(x=>x.id===current.resident.slot);posting=true;reflect();
  const carry=carryOptions.get($('carry-choice').value)?.source??null;
  const active=$('post').textContent!=='Rest this edition';
  try{const r=await fetch('/api/active',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:s.id,active,editionId:current.id,carry})});
    if(!r.ok)throw Error();const state=await r.json();if(v===version)remote=state;
  }catch{if(v===version)$('posting').textContent='Could not change this posting. Refresh and retry.';}
  finally{posting=false;if(v===version)reflect();}
};
$('mesh-download').onclick=()=>{
  const bytes=sculptureGlb(sculpture?.geometry??buildRelief(current),current),url=URL.createObjectURL(new Blob([bytes],{type:'model/gltf-binary'}));
  const a=document.createElement('a');a.download='trench-'+current.id+'.glb';a.href=url;a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
};
window.addEventListener('hashchange',route);route();if(guest&&params.get('bench')==='1')$('watch').click();if(!proof)setInterval(()=>{if(!document.hidden&&!posting)refresh(version);},15000);
