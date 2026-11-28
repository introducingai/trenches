import {starterProposal,readProposal,proofProposal} from './theme-proposal.mjs';
import {decodeRecipe,renderRecipe} from './original-press-v2.mjs';

const el=id=>document.getElementById(id);
const node=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
const hints={
  theme:'Edit a setup, its three endings and the cues that explain who or what each line addresses. Replace the byline before sharing.',
  template:'Tide Ledger draws the actor and the object into different rectangles for each room family. Move a panel and compare all four impressions.',
  tool:'Cancel and countersign crosses out the speaker, then pastes a notice on the object. Switch to the first offered edit to see this tool on the Window Attendant’s paper.',
  loadout:'The Ferry Porter combines speech, pasted evidence and a mismatched cut. Edit its three tools, reading profile or preferred addressee.',
  juror:'The Night Auditor weighs an answer and a change in meaning more heavily than ink. Adjust its four weights and inspect the resident verdict.',
  kit:'Pier Rehang moves the hand registration point on the existing plates. A pasted mark follows that point when a figure flips.'
};
let slot='theme',bundle,current;
const key=k=>'trenches-theme-workshop/v1/'+k;
function persist(){try{localStorage.setItem(key(slot),el('source').value);return true;}catch{return false;}}
function recall(k){try{return localStorage.getItem(key(k));}catch{return null;}}
function message(text,error=false){el('feedback').textContent=text;el('feedback').dataset.error=String(error);}
function clearProof(){
  bundle=undefined;current=undefined;el('proof-options').hidden=true;el('pins').hidden=true;
  el('prints').replaceChildren();el('proof-head').replaceChildren(node('p','Print a proof to inspect this version.'));
}
function chooseSlot(k){
  slot=k;el('starter').value=k;el('hint').textContent=hints[k]??'Edit the records and print a proof.';
  el('source').value=recall(k)??JSON.stringify(starterProposal(k),null,2);prove();
}
function paint(){
  if(!current)return;
  const value=el('impression').value,{round,ballot}=current;
  el('proof-head').replaceChildren(node('p',round.rule),node('p','Resident verdict on the selected edits · '+ballot.winners.map(s=>'Paper '+s).join(' and ')));
  const figures=round.entries.map(e=>{
    const alternate=e.halfway.alternatives[Number(value)];
    const recipe=value==='opening'?e.draft:value==='selected'?e.recipe:alternate.recipe;
    const resident=bundle.loadouts.find(l=>(l.version===1?l.id:l.id+'@'+l.version)===e.loadoutId)?.title??e.role;
    const label=resident+' · '+e.family;
    const img=new Image();img.alt=label+'. '+decodeRecipe(recipe).layers.filter(l=>l.kind==='text').map(l=>l.text).join(' / ');
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(renderRecipe(recipe));
    const figure=node('figure',''),cap=node('figcaption','Paper '+e.seat+' · '+label);
    const note=node('p',value==='opening'?'Opening draft':value==='selected'?e.revision:alternate.label);
    figure.append(img,cap,note);return figure;
  });
  el('prints').replaceChildren(...figures);
}
function renderBrief(){
  current=proofProposal(bundle,{briefId:el('work-brief').value,ruleId:el('work-rule').value});paint();
}
function prove(){
  try{
    const parsed=readProposal(el('source').value);bundle=parsed.bundle;
    const before=el('work-brief').value;
    el('work-brief').replaceChildren(...bundle.theme.briefs.map(b=>new Option(b.text,b.id)));
    if(bundle.theme.briefs.some(b=>b.id===before))el('work-brief').value=before;
    const remembered=el('work-rule').value;
    el('work-rule').replaceChildren(...bundle.theme.rules.map(r=>new Option(r.text,r.id)));
    if(bundle.theme.rules.some(r=>r.id===remembered))el('work-rule').value=remembered;
    renderBrief();el('proof-options').hidden=false;
    el('pin-list').replaceChildren(...bundle.pins.map(p=>node('li',p.kind+' / '+p.id+' @ '+p.version+' · '+p.sha256)));
    el('pins').hidden=false;
    message('Four papers printed from '+bundle.theme.title+'. The proof stays in this browser.');
    return parsed;
  }catch(error){clearProof();message(error.message,true);return null;}
}
el('source').addEventListener('input',()=>{clearProof();message(persist()?'Changes saved locally. Print a proof to test them.':'Print a proof, then download your JSON to keep it.');});
el('proof').onclick=prove;
el('impression').onchange=paint;
el('work-rule').onchange=el('work-brief').onchange=()=>{try{renderBrief();}catch(error){clearProof();message(error.message,true);}};
el('load-starter').onclick=()=>{persist();chooseSlot(el('starter').value);};
el('export').onclick=()=>{
  const parsed=prove();if(!parsed)return;
  const text=JSON.stringify(parsed.objects.length===1?parsed.objects[0]:parsed.objects,null,2)+'\n';
  const link=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));link.href=url;
  link.download=parsed.bundle.theme.id+'-proposal.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
el('import').onchange=async()=>{
  const input=el('import'),file=input.files?.[0];if(!file)return;
  try{
    if(file.size>262144)throw Error('Keep a proposal at or below 256 KiB.');
    const text=await file.text();readProposal(text);persist();
    if(!document.querySelector('#starter option[value="imported"]'))el('starter').add(new Option('Imported proposal','imported'));
    slot='imported';el('starter').value=slot;el('hint').textContent='The imported records stay on this device. Print a proof to check your edits.';
    el('source').value=text;persist();prove();
  }catch(error){message(error.message,true);}finally{input.value='';}
};
if(recall('imported')!==null)el('starter').add(new Option('Imported proposal','imported'));
chooseSlot('theme');
