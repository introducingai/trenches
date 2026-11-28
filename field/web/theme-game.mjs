// A commission resolves one immutable set of works before it deals any paper.
// No content ids or resident names drive this sequence.
import {themeRoom,composeThemePrint,validateThemeEffects} from './theme-print.mjs';
import {themeOfferGrades,themeBallot} from './theme-jury.mjs';

const exact=ref=>ref.includes('@')?ref:ref+'@1';
const refFor=record=>record.version===1?record.id:record.id+'@'+record.version;
function take(list,id,label){
  if(typeof id!=='string')throw Error('Invalid '+label+' reference');
  const item=list.find(r=>r.version===undefined?r.id===id:r.id+'@'+r.version===exact(id));
  if(!item)throw Error('Unknown '+label+': '+id);
  return item;
}
function shuffle(list,seed,namespace){
  let x=2166136261;
  for(const c of String(seed)+'/'+namespace)x=Math.imul(x^c.charCodeAt(0),16777619)>>>0;
  const out=[...list];
  for(let i=out.length-1;i>0;i--){
    x=(x+0x6D2B79F5)>>>0;
    let t=Math.imul(x^(x>>>15),1|x);
    t=(t+Math.imul(t^(t>>>7),61|t))^t;
    const j=Math.floor((((t^(t>>>14))>>>0)/4294967296)*(i+1));
    [out[i],out[j]]=[out[j],out[i]];
  }
  return out;
}
function chooseTemplate(bundle,loadout,site,override){
  if(override)return take(bundle.templates,override,'commission format');
  const offered=loadout.templates.filter(id=>bundle.theme.templates.some(licensed=>exact(licensed)===exact(id))).map(id=>take(bundle.templates,id,'format'));
  if(!offered.length)throw Error('This resident needs a format enabled in this pack');
  // A resident can surface wide paired openings differently from a narrow return.
  const [a,b]=site.geometry.anchors,reach=Math.abs(a[0]-b[0]),rise=Math.abs(a[1]-b[1]);
  return offered[(reach>rise?0:1)%offered.length];
}
function draftPreference(variant,scene,loadout,site){
  // Select the original paper by where the loadout puts its named addressee.
  const [a,b]=site.geometry.anchors;
  const forward=a[0]===b[0]?a[1]<=b[1]:a[0]<b[0];
  const actorFirst=variant?!forward:forward;
  const wanted=loadout.address==='actor'?true:loadout.address==='prop'?false:scene.setup.endsWith('?');
  return Number(actorFirst===wanted);
}
function composeEntry(bundle,brief,rule,options,plan,profiles,final){
  const {loadout,scene,editionId,seat,index,profileIndex}=plan;
  const site=themeRoom(editionId),template=chooseTemplate(bundle,loadout,site,options.templateId);
  const block=bundle.kit.blocks.find(b=>b.id===scene.actor);
  if(!block||!bundle.kit.blocks.some(b=>b.id===scene.prop))throw Error('The scene calls for a block outside this kit');
  const paper=(site.geometry.route.length+editionId)%4,ink=1+(editionId+index)%4;
  const state={scene,template,kit:bundle.kit,site,paper,ink};
  const drafts=[0,1].map(variant=>composeThemePrint({...state,variant}));
  const variant=draftPreference(1,scene,loadout,site)>draftPreference(0,scene,loadout,site)?1:0;
  const draft=drafts[variant],otherDraft=drafts[1-variant];
  const entry={seat,editionId,role:loadout.role,loadoutId:refFor(loadout),voice:loadout.voice,templateId:refFor(template),
    family:site.family,storyIndex:brief.scenes.indexOf(scene),sceneId:scene.id,draft,otherDraft,
    credit:{theme:bundle.theme.author,scene:scene.author??bundle.theme.author,...(bundle.theme.editor?{editor:bundle.theme.editor}:{})}};
  if(!final)return entry;
  if(loadout.tools.length!==3||scene.endings.length!==3)throw Error('This round requires three tools and three endings');
  const offers=loadout.tools.map((id,i)=>{
    const tool=take(bundle.tools,id,'tool');
    const recipe=composeThemePrint({...state,variant,rule,tool,endingIndex:i});
    validateThemeEffects(rule,scene,draft,recipe);
    return {tool,recipe,closing:scene.endings[i]};
  });
  const readings=themeOfferGrades(profiles,{draft,scene,brief,rule},offers.map(o=>o.recipe));
  const alternatives=offers.map(({tool,recipe,closing},i)=>{
    const grades=readings[i],peerMean=(grades.reduce((a,b)=>a+b,0)-grades[profileIndex])/3;
    // The maker anticipates the three invited peers' readings against the same
    // legal alternatives. Its own critic and physical address can still dissent.
    const addressee=loadout.address??'both';
    const targets=new Set((tool.steps??[tool]).map(step=>step.target));
    const addressed=targets.size===1?[...targets][0]:'both';
    const common=addressed===addressee?1:addressed==='both'||addressee==='both'?.5:0;
    const grade=Math.round((.65*peerMean+.25*grades[profileIndex])*100)/100 || 0;
    const preference=Math.round(10*common);
    const score=Math.round((grade+preference)*100)/100 || 0;
    return {id:refFor(tool),label:tool.title,closing,recipe,grade,preference,score,
      reason:loadout.voice+' '+tool.title+' addresses '+addressed+'.',
      reads:{resident:grades[profileIndex],peers:Math.round(peerMean*100)/100 || 0}};
  });
  const selected=alternatives.reduce((best,a,i)=>a.score>alternatives[best].score?i:best,0);
  const choice=alternatives[selected];
  return {...entry,recipe:choice.recipe,revision:choice.label,toolId:choice.id,halfway:{selected,alternatives}};
}

export function buildThemeRound(bundle,options={},phase='revised'){
  if(phase!=='draft'&&phase!=='revised')throw Error('Unknown theme round phase');
  const {seed=0}=options;
  if(!Number.isSafeInteger(seed)||seed<0)throw Error('Invalid commission seed');
  const {theme}=bundle;
  const brief=options.briefId?take(theme.briefs,options.briefId,'brief'):shuffle(theme.briefs,seed,'brief')[0];
  const rule=options.ruleId?take(theme.rules,options.ruleId,'rule'):shuffle(theme.rules,seed,'rule')[0];
  const loadoutIds=options.loadoutIds??theme.loadouts.slice(0,4);
  if(!Array.isArray(loadoutIds)||loadoutIds.length!==4)throw Error('A commission seats four residents');
  const roster=loadoutIds.map(id=>take(bundle.loadouts,id,'resident'));
  if(new Set(roster.map(r=>r.id)).size!==4)throw Error('Every seat needs a distinct resident');
  const editionIds=options.editionIds??[1,2,3,4];
  if(!Array.isArray(editionIds)||editionIds.length!==4||new Set(editionIds).size!==4)throw Error('Every seat needs a distinct founding edition');
  const scenes=shuffle(brief.scenes,seed,'dealt-scenes').slice(0,4);
  if(scenes.length<4)throw Error('A brief needs four scenes');
  const seats=shuffle(['A','B','C','D'],seed,'anonymous-seats');
  const profiles=roster.map(r=>take(bundle.jurors,r.juror,'critic'));
  const entries=roster.map((loadout,i)=>composeEntry(bundle,brief,rule,options,{
    loadout,scene:scenes[i],editionId:editionIds[i],seat:seats[i],index:i,profileIndex:i
  },profiles,phase==='revised')).sort((a,b)=>a.seat.localeCompare(b.seat));
  return {themeId:theme.id,themeVersion:theme.version,pins:bundle.pins,seed,briefId:brief.id,brief:brief.text,
    ruleId:rule.id,...(phase==='revised'?{rule:rule.text}:{}),editionIds:[...editionIds],loadoutIds:roster.map(refFor),
    ...(options.templateId?{templateId:options.templateId}:{}),entries};
}

export function judgeThemeRound(bundle,round,guestPicks=[]){
  const brief=take(bundle.theme.briefs,round.briefId,'brief'),rule=take(bundle.theme.rules,round.ruleId,'rule');
  const entries=round.entries.map(e=>({...e,scene:take(brief.scenes,e.sceneId,'scene')}));
  const profiles=entries.map(e=>take(bundle.jurors,take(bundle.loadouts,e.loadoutId,'resident').juror,'critic'));
  return themeBallot(entries,profiles,{brief,rule},guestPicks);
}
