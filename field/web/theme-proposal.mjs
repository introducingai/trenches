// Local authoring examples. The exported JSON is ordinary versioned catalogue data.
import {themeRegistry,proposalRegistry} from './theme-catalogue.mjs';
import {buildThemeRound,judgeThemeRound} from './theme-game.mjs';

const ferryId='after-the-last-ferry';
const credit='Workshop contributor';
const draftEditionIds=[1,2,3,4];
function fork(o,id,title){
  const copy={...structuredClone(o),id,title,version:1,author:credit};
  delete copy.origin;delete copy.editor;
  return copy;
}
const ref=o=>o.version===1?o.id:o.id+'@'+o.version;
function ferryTheme(){
  const source=themeRegistry.get('theme',ferryId);
  const theme=fork(source,'workshop-ferry','Unclaimed at the pier');
  theme.briefs=theme.briefs.slice(0,1);
  // Keep the source attribution on the four inherited jokes until their author edits it.
  for(const b of theme.briefs)for(const s of b.scenes)s.author=s.author??source.author;
  return theme;
}
function roomPanels(ax,ay,aw,ah,px,py,pw,ph){
  return {spread:0,drop:0,panels:[{x:ax,y:ay,width:aw,height:ah},{x:px,y:py,width:pw,height:ph}]};
}

function example(kind){
  const get=(type,id)=>themeRegistry.get(type,id);
  switch(kind){
    case 'theme':return ferryTheme();
    case 'template':return {kind,id:'tide-ledger',version:1,title:'Tide Ledger',author:credit,layout:'panels',rooms:{
      line:roomPanels(10,46,65,72,135,67,84,66),court:roomPanels(18,55,70,70,147,55,70,70),
      return:roomPanels(12,69,67,65,139,44,76,68),slots:roomPanels(21,46,52,86,153,52,63,77)}};
    case 'tool':return {kind,id:'cancel-countersign',version:1,title:'Cancel and countersign',author:credit,
      steps:[{operation:'mark',target:'actor',block:8},{operation:'paste',target:'prop',block:6}]};
    case 'juror':return {...fork(get('juror','vandal-eye'),'night-auditor','Night Auditor'),weights:{answer:7,turn:6,voice:3,material:1}};
    case 'loadout':return {...fork(get('loadout','vandal'),'ferry-porter','Ferry Porter'),role:'porter',tools:['first-person','paste-label','broken-match'],
      voice:'Ask where the luggage is going. Stamp the object that actually made the crossing.',address:'prop'};
    case 'kit':{
      const kit=fork(get('kit','market-64'),'pier-rehang','Pier Rehang');
      for(const block of kit.blocks)block.anchors.hand=[Math.min(95,block.anchors.hand[0]+15),block.anchors.hand[1]];
      return kit;
    }
    default:throw Error('Choose a supported proposal kind.');
  }
}

// A single component is a valid contribution. Supply an explicit playable
// context for its proof so a recipient can regenerate the same comparison.
export function seatProposal(addon){
  if(addon.kind==='theme')return [addon];
  const theme=ferryTheme(),objects=[addon],id=ref(addon);
  const load=()=>fork(themeRegistry.get('loadout','vandal'),'workshop-resident','Window Attendant');
  switch(addon.kind){
    case 'kit':theme.kit=id;break;
    case 'loadout':theme.loadouts[0]=id;break;
    case 'template':{
      theme.templates=[id];
      theme.loadouts=theme.loadouts.map(source=>{
        const l=fork(themeRegistry.get('loadout',source),'workshop-'+source,themeRegistry.get('loadout',source).title);
        l.templates=[id];objects.push(l);return ref(l);
      });
      break;
    }
    case 'tool':
    case 'juror':{
      const resident=load();
      if(addon.kind==='tool')resident.tools[0]=id;else resident.juror=id;
      objects.push(resident);theme.loadouts[0]=resident.id;break;
    }
    default:throw Error('This JSON does not identify a supported proposal kind.');
  }
  objects.push(theme);
  return objects;
}
export const starterProposal=kind=>seatProposal(example(kind));
export function readProposal(text){
  if(typeof text!=='string'||text.length>262144||new TextEncoder().encode(text).length>262144)throw Error('Keep a proposal at or below 256 KiB.');
  const raw=JSON.parse(text),list=Array.isArray(raw)?raw:[raw];
  if(!list.length||list.length>40||list.some(o=>!o||typeof o!=='object'||Array.isArray(o)))throw Error('Supply a record or an array of up to 40 records.');
  const objects=list.length===1?seatProposal(list[0]):list;
  const themes=objects.filter(o=>o.kind==='theme');
  if(themes.length!==1)throw Error('Include exactly one theme to identify the proof commission.');
  const registry=proposalRegistry(...objects),theme=themes[0];
  const bundle=registry.bundle(theme.id,theme.version);
  for(const object of objects){
    const pin=registry.pin(object);
    if(!bundle.pins.some(p=>p.kind===pin.kind&&p.sha256===pin.sha256))throw Error(object.id+' is not referenced by this theme.');
  }
  return {objects,bundle};
}
export function proofProposal(bundle,{briefId,ruleId,seed=241}={}){
  const round=buildThemeRound(bundle,{seed,briefId:briefId??bundle.theme.briefs[0].id,ruleId,editionIds:draftEditionIds});
  return {round,ballot:judgeThemeRound(bundle,round)};
}
