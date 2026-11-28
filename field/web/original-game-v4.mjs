// Keep the two dealt impressions and chosen lane stable. The new decision is made only at the
// halfway intervention. All three possible endings go through the real v2 onchain recipe codec.
import {originalRound as dealtRound,originalStudyEntry as dealtStudyEntry,originalRoles,originalRules,originalBriefs,dialogue,composition,speech} from './original-game-v3.mjs';
import {playbills} from './original-playbills.mjs';
import {revisionCopy} from './original-revision-copy-v4.mjs';
import {decodeRecipe,encodeRecipe} from './original-press-v2.mjs';
import {revisionGrade,originalResult} from './press-jury-v4.mjs';
import {edition} from './edition.mjs';
import {printSite} from './print-room.mjs';
export {originalResult,originalRoles,originalRules,originalBriefs};

const methods={
  vandal:[
    ['scar-face','Scrawl across the speaker'],
    ['spoil-sign','Spoil the object’s clean face'],
    ['double-cross','Cross both ends in opposing inks']
  ],
  splicer:[
    ['reverse-panel','Reverse the speaker’s last panel'],
    ['swap-halves','Trade places between the object’s halves'],
    ['broken-match','Run a mismatched cut through both figures']
  ],
  billposter:[
    ['post-notice','Post the correction on the speaker'],
    ['paste-label','Relabel the object as evidence'],
    ['split-bill','Divide the notice between both parties']
  ],
  captionist:[
    ['first-person','Let the speaker claim the line'],
    ['object-reply','Let the object answer back'],
    ['cross-question','Set an interruption between the two']
  ]
};
const box=l=>({...l,height:l.kind==='text'?l.size+3:l.height});
const middle=l=>[l.x+l.width/2,l.y+(l.kind==='text'?l.size:l.height)/2];
const limit=n=>Math.min(1,Math.max(0,n));

function stamp(parent,asset,left,top,width,height,ink,flip=false){
  const w=Math.max(9,Math.floor(parent.width*width)),h=Math.max(8,Math.floor(parent.height*height));
  return {kind:'cut',asset,ink,flip,x:parent.x+Math.round((parent.width-w)*left),
    y:parent.y+Math.round((parent.height-h)*top),width:w,height:h};
}
function splice(block,kind,accent){
  const source={...block},half=Math.floor(block.width/2);
  const before=source.flip;
  block.width=half;block.crop=kind===1?'right':'left';
  // Crop windows describe the physical aperture AFTER the mirror. The other panel either
  // reverses its source face, swaps halves with the first, or shows an offset misprint.
  const right={...source,x:source.x+half,width:source.width-half,crop:'left',
    flip:kind===1?before:!before};
  if(kind===2){right.y++;right.height--;right.ink=accent;block.width--;}
  return right;
}
function places(cuts,kind,rule,action,ink){
  const hero=cuts[1],prop=cuts[2],otherInk=1+ink%4;
  const first=kind===1?prop:hero,second=kind===1?hero:prop;
  if(rule===2)first.flip=!first.flip;
  const extra=[];
  // One halfway instruction changes the source material in every offer, before the maker works.
  let target=first;
  if(rule===0){target=stamp(first,1,.76,.18,.75,.75,ink);extra.push(target);}
  if(rule===1&&action!=='splicer')extra.push(stamp(first,7,.38,.54,.47,.47,otherInk));
  const firstCraftMark=extra.length;
  if(action==='vandal'){
    extra.push(stamp(target,8,kind===1?.75:.18,kind===1?.54:.08,kind===2?.58:.78,kind===1?.72:.67,ink,kind===1));
    if(kind===2)extra.push(stamp(second,8,.7,.73,.59,.46,otherInk,true));
  }else if(action==='billposter'){
    extra.push(stamp(target,6,kind===1?.88:.1,kind===1?.81:.44,kind===2?.66:.90,kind===1?.36:.51,ink,kind===1));
    if(kind===2)extra.push(stamp(second,6,.12,.70,.67,.37,otherInk,true));
  }else if(action==='splicer'){
    extra.push(splice(target,kind,otherInk));
    if(kind===2)extra.push(splice(second,2,ink));
  }
  return {all:extra,craft:extra.slice(firstCraftMark)};
}
function shortVoice(text,reference,speaker,plates,ink,kind){
  const live=speech(text,speaker,plates,ink,kind);
  if(live)return live;
  // A dense opening has already reserved a legal place to letter its response. The additional
  // voices are shorter than the original, so their fallback occupies the same strip or less.
  const pointer={...reference.pointer,ink},original=reference.words;
  const width=Math.round(text.length*13*.62);
  if(width>original.width)throw Error('Voice exceeds the reserved slip');
  const x=pointer.x<original.x?pointer.x+pointer.width+4:pointer.x-4-width;
  return [pointer,{...original,text,x,width,ink}];
}
function portion(point,hero,prop){
  const a=middle(hero),b=middle(prop),dx=b[0]-a[0],dy=b[1]-a[1];
  return limit(((point[0]-a[0])*dx+(point[1]-a[1])*dy)/(dx*dx+dy*dy||1));
}
function midpoint(a,b){
  const x=middle(a),y=middle(b);
  return {kind:'cut',x:(x[0]+y[0])/2-6,y:(x[1]+y[1])/2-6,width:12,height:12};
}
// The studio preference is evaluated separately from every juror. It depends on whose face is
// exposed, relative scale and where the existing text falls in THIS impression. No draw or
// hidden role label selects a winner. Method ties retain the earlier registration in the book.
function intent(role,opening){
  const [hero,prop]=opening.layers.filter(l=>l.asset>=17),words=opening.layers.filter(l=>l.kind==='text');
  const a=middle(hero),b=middle(prop),dir=b[0]>=a[0]?1:-1;
  const looking=(hero.flip?-1:1)*dir,returning=(prop.flip?-1:1)*-dir;
  const mass=(hero.width*hero.height-prop.width*prop.height)/Math.max(hero.width*hero.height,prop.width*prop.height);
  const openingPlace=portion(middle(words[0]),hero,prop),lastPlace=portion(middle(words[1]),hero,prop);
  const contact=(looking+returning)/2;
  if(role==='vandal')return {aim:limit(.53-.49*mass-.30*looking+.16*returning),rule:'Mark the face that dominates or looks away'};
  if(role==='splicer')return {aim:limit(.47+.31*contact+.30*(lastPlace-openingPlace)-.38*mass),rule:'Cut at the change of gaze and visual weight'};
  if(role==='billposter')return {aim:limit(.48-.29*mass+.32*returning-.32*looking),rule:'Use the broad face, then follow the turn of the signs'};
  return {aim:limit(.44+.34*looking-.28*returning+.30*(lastPlace-.5)),rule:'Give the reply to the side the opening leaves unheard'};
}
function midpointOffer(index,work){
  const {entry,opening,site,story,quote,oldVoice,alternative,rule,aim,form,context}=work,role=entry.role;
  const cuts=opening.layers.filter(l=>l.kind==='cut').map(l=>({...l}));
  const hero=cuts[1],prop=cuts[2],ink=hero.ink;
  const focused=(index===0?hero:index===1?prop:midpoint(hero,prop)),co={...focused};
  const marks=places(cuts,index,rule,role,ink);
  let aside,voice;
  if(role==='captionist'){
    voice=index===0?quote:alternative[index+1];
    const [pointer,literal]=shortVoice(voice,oldVoice,co,cuts,index===2?1+ink%4:ink,index);
    marks.all.push(pointer);marks.craft.push(pointer);aside=literal;
  }
  const art=[...cuts,...marks.all],occupied=art.map(box);
  if(aside)occupied.push(box(aside));
  const closing=index===0?story[4]:alternative[index-1];
  // For the graft rule a new line explicitly addresses the source headline. Keep the original
  // deal in the receipt so the watcher can read exactly which words were pasted onto it.
  const setup=rule===3?'RE: '+story[2]:story[2];
  const lettering=dialogue(setup,closing,form,ink,occupied,aside);
  const layers=[...art,...lettering];if(aside)layers.push(aside);
  const recipe=encodeRecipe({paper:opening.paper,layers}),finished=decodeRecipe(recipe);
  // Read the focus of the marks actually printed. A double impression receives the mean of both
  // targets; the independent jury still grades the finished picture and its actual draft.
  const focus=marks.craft.reduce((sum,mark)=>sum+portion(middle(mark),opening.layers[1],opening.layers[2]),0)/marks.craft.length;
  const preference=Math.round(165*(1-Math.abs(aim.aim-focus)));
  const grade=revisionGrade(role,opening,finished,site,context);
  if(!Number.isSafeInteger(grade))throw Error('The halfway intervention needs a signed integer grade');
  const [id,label]=methods[role][index];
  const target=Math.round(aim.aim*100),seen=Math.round(focus*100);
  return {id,label,closing,...(voice?{voice}:{}),recipe,grade,preference,score:grade+preference,
    reason:aim.rule+'. Target '+target+'%, intervention '+seen+'% along the figure-to-object span.'};
}
function reviseEntry(round,entry){
  const opening=decodeRecipe(entry.draft),first=opening.layers.find(l=>l.asset>=17);
  const brief=originalBriefs.indexOf(round.brief),rule=originalRules.indexOf(round.rule);
  const storyIndex=playbills[brief].findIndex(story=>story[0]===first.asset);
  if(storyIndex<0||rule<0)throw Error('No revision material for this opening');
  const site=printSite(edition(entry.editionId,2)),prior=decodeRecipe(entry.recipe);
  const oldVoice=entry.role==='captionist'?{pointer:prior.layers.find(l=>l.asset===9),
    words:prior.layers.filter(l=>l.kind==='text').at(-1)}:null;
  const work={entry,opening,site,rule,story:playbills[brief][storyIndex],oldVoice,quote:oldVoice?.words.text,
    alternative:revisionCopy[brief][storyIndex],form:composition(site,entry.selected),aim:intent(entry.role,opening),
    context:{brief:round.brief,rule:round.rule,motif:round.motif}};
  const alternatives=methods[entry.role].map((_,i)=>midpointOffer(i,work));
  const selected=alternatives.reduce((best,a,i)=>a.score>alternatives[best].score?i:best,0);
  const final=alternatives[selected];
  return {...entry,storyIndex,recipe:final.recipe,revision:final.label,halfway:{selected,alternatives}};
}
export function openingRound(options){
  const dealt=dealtRound(options);
  return {...dealt,version:4,entries:dealt.entries.map(({seat,draft})=>({seat,draft}))};
}
export function originalRound(options){
  const dealt=dealtRound(options);
  return {...dealt,version:4,entries:dealt.entries.map(e=>reviseEntry(dealt,e))};
}
export function originalStudyEntry(options={},controls){
  const entry=dealtStudyEntry(options,controls);
  return reviseEntry({brief:options.brief??originalBriefs[0],rule:options.rule??originalRules[0],
    motif:options.motif===undefined?'bowl':options.motif},entry);
}
