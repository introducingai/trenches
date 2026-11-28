import {edition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {encodeRecipe,decodeRecipe} from './original-press-v2.mjs';
import {originalRoles,originalRules,originalBriefs} from './original-game.mjs';
import {playbills} from './original-playbills.mjs';
import {pressScore,originalResult} from './press-jury-v3.mjs';
export {originalRoles,originalRules,originalBriefs,originalResult};

const guide={court:14,return:13,slots:15,line:16};
const heirlooms={chair:2,bowl:3,radio:4,banner:11};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,n)=>a.map((v,i)=>v+(b[i]-v)*n);
function hash(s){
  let n=2166136261;
  for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);
  n=Math.imul(n^(n>>>16),0x21f0aaad);
  return (n^(n>>>15))>>>0;
}
const roll=(salt,key,n)=>hash(salt+'|'+key)%n;
const cut=(asset,x,y,width,height,ink,flip=false)=>({kind:'cut',asset,x,y,width,height,ink,flip});
const center=l=>[l.x+l.width/2,l.y+l.height/2];
const at=(xy,w,h)=>[Math.round(xy[0]-w/2),Math.round(xy[1]-h/2)];
const page=p=>p.map(n=>240*n);
const padded=(a,b)=>a.x<b.x+b.width+3&&b.x<a.x+a.width+3&&a.y<b.y+b.height+3&&b.y<a.y+a.height+3;
const bounds=l=>({...l,height:l.kind==='text'?l.size+3:l.height});


// One short line of actual dialogue for each of the 24 scenes. The panel's main joke remains legible
// on its own; the Captionist puts these words beside the speaking figure.
const asides=[
  ['"AM I LIVE?"','"LOOK UP."','"SHH!"','"FIVE MORE."'],
  ['"MY BID?"','"I SAVED IT."','"NOT MINE."','"AFTER YOU."'],
  ['"MY BAD."','"I SECOND!"','"OVER."','"STILL HERE."'],
  ['"IT RUNS."','"GOT A CUP?"','"PAY AGAIN."','"BLOW HERE."'],
  ['"TURN IT."','"I SIGNED."','"PLUS GAS."','"WATCH IT."'],
  ['"PULL HERE."','"DIBS."','"NO REFUNDS."','"STILL WARM."']
];

// Obstacle edges supply candidate positions that do not depend on a universal text band.
function positions(xy,width,height,obstacles,{margin=8,top=margin,bottom=240-margin}={}){
  const [tx,ty]=at(xy,width,height),mx=240-margin-width,my=bottom-height;
  if(mx<margin||my<top)return [];
  const xs=[tx,margin,mx],ys=[ty,top,my];
  for(const o of obstacles){xs.push(o.x-width-4,o.x+o.width+4);ys.push(o.y-height-4,o.y+o.height+4);}
  const candidates=[];
  for(const x of new Set(xs.map(v=>clamp(v,margin,mx))))for(const y of new Set(ys.map(v=>clamp(v,top,my)))){
    if(!obstacles.some(o=>padded({x,y,width,height},o)))candidates.push({x,y,d:(x-tx)**2+(y-ty)**2});
  }
  return candidates.sort((a,b)=>a.d-b.d);
}
function setting(text,size,ink){
  return {kind:'text',text,size,width:Math.round(text.length*size*.62),ink};
}
function readableAfter(left,right){
  const nextRow=right.y>=left.y+left.size+8;
  const sameRow=Math.abs(right.y+right.size-left.y-left.size)<=2&&right.x>=left.x+left.width+8;
  return nextRow||sameRow;
}
function dialogue(setup,closing,form,ink,occupied,aside){
  // Fit the setup and reply together. An independently nudged longer revision could otherwise
  // jump back past the opening. Short scenes can read across; long lines take the next readable row.
  const sizeA=Math.min(20,Math.floor(187/(setup.length*.62))),sizeB=Math.min(17,Math.floor(205/(closing.length*.62)));
  for(let reduction=0;reduction<=7;reduction++){
    const a=setting(setup,Math.max(11,sizeA-reduction),0),b=setting(closing,Math.max(11,sizeB-reduction),ink);
    const first=positions(form.lead,a.width,a.size+3,occupied);
    const second=positions(form.reply,b.width,b.size+3,occupied);
    let best=null,cost=Infinity;
    for(const left of first){
      if(left.d>=cost)break;
      const opening={...a,x:left.x,y:left.y};
      if(aside&&!readableAfter(opening,aside))continue;
      for(const right of second){
        const d=left.d+right.d;
        if(d>=cost)break;
        const ending={...b,x:right.x,y:right.y};
        if(readableAfter(aside??opening,ending)){cost=d;best=[opening,ending];break;}
      }
    }
    if(best)return best;
  }
  throw Error('Cannot fit the setup followed by its reply');
}
function routePoint(route,f){
  const lengths=route.slice(1).map((p,i)=>Math.hypot(p[0]-route[i][0],p[1]-route[i][1]));
  let at=lengths.reduce((a,b)=>a+b,0)*f;
  for(let i=0;i<lengths.length;i++){
    if(at<=lengths[i])return mix(route[i],route[i+1],at/(lengths[i]||1));
    at-=lengths[i];
  }
  return route.at(-1);
}

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function composition(site,lane){
  const {kind,geometry:{route,anchors,slots,openings}}=site;
  let [a,b]=anchors,lead,reply,accent,extra=null;
  if(kind==='return'){
    // The two mouths open onto the long arms. Match each to its own end of the measured
    // transverse slot; one elbow for both subjects used to collapse the two reading units.
    const start=route[0],end=route.at(-1),bar=slots[0];
    const [first,last]=dist(start,bar.a)<=dist(start,bar.b)?[bar.a,bar.b]:[bar.b,bar.a];
    a=mix(start,first,lane?.63:.36);b=mix(end,last,lane?.37:.67);
    lead=mix(start,first,.12);reply=mix(end,last,.10);accent=mix(first,last,.5);
  }else if(kind==='court'){
    const rim=p=>openings.find(o=>Math.abs(o.x-p[0])+Math.abs(o.y-p[1])<.001);
    const ra=rim(a),rb=rim(b),dy=a[1]<=b[1]?-1:1;
    lead=[a[0],a[1]+dy*(.12+(ra?.h??.1)/2)];
    reply=[b[0],b[1]-dy*(.12+(rb?.h??.1)/2)];
    accent=mix(a,b,.5);
  }else if(kind==='slots'){
    const near=slots[0],far=slots.at(-1),middle=slots[Math.floor(slots.length/2)];
    a=mix(near.a,near.b,lane?.55:.28);b=mix(far.a,far.b,lane?.32:.70);
    lead=near.a;reply=far.b;accent=middle.a;extra=mix(middle.a,middle.b,.54);
  }else{
    a=routePoint(route,lane?.28:.16);b=routePoint(route,lane?.88:.71);
    lead=routePoint(route,.02);reply=routePoint(route,.96);accent=routePoint(route,.48);
  }
  // Choose the earlier mouth on the page; swapping which illustration has more weight gives
  // us a second draft without turning the punchline into the first text on the paper.
  if(Math.abs(lead[1]-reply[1])>.065?lead[1]>reply[1]:lead[0]>reply[0]){
    [a,b]=[b,a];[lead,reply]=[reply,lead];
  }
  const first=page(lead),last=page(reply);
  first[1]-=12;last[1]+=12;
  return {a:page(a),b:page(b),lead:first,reply:last,accent:page(accent),extra:extra&&page(extra)};
}
function pairCenters(a,b,sizeA,sizeB,frame){
  let dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
  if(distance<1){dx=1;dy=0;distance=1;}
  const span=clamp(distance,(sizeA+sizeB)*.55,170),mid=mix(a,b,.5);
  return [-1,1].map((sign,i)=>{
    const margin=(i?sizeB:sizeA)/2+7;
    const half=(i?sizeB:sizeA)/2;
    return [clamp(mid[0]+sign*span*dx/distance/2,margin,240-margin),clamp(mid[1]+sign*span*dy/distance/2,frame.top+half,frame.bottom-half)];
  });
}

function makeCandidate(input,frame={top:34,bottom:206}){
  const {story,site,lane,seed,carried,motif,role,quote,rule}=input;
  const [actor,object,setup,answer]=story,form=composition(site,lane),salt=seed+'|'+lane;
  const ink=1+roll(salt,'ink/'+role,4),stock=roll(salt,'paper',4);
  const widthA=(lane?61:72)+roll(salt,'weight',14),widthB=(lane?63:47)+roll(salt,'counter',14);
  const [ca,cb]=pairCenters(form.a,form.b,widthA,widthB,frame);
  const hero=cut(actor,...at(ca,widthA,widthA),widthA,widthA,ink,roll(salt,'face',2)===1);
  let bp=positions(cb,widthB,widthB,[hero],frame)[0];
  if(!bp){
    // In the narrow speech frame a centred figure can obstruct both sides of its partner.
    // Move it only far enough toward one edge to make a legal second rectangle.
    const hx=hero.x;
    const pairs=[widthB+12,228-widthA-widthB].map(x=>{
      const shifted={...hero,x},point=positions(cb,widthB,widthB,[shifted],frame)[0];
      return {x,point,cost:point?point.d+(x-hx)**2:Infinity};
    }).sort((a,b)=>a.cost-b.cost);
    hero.x=pairs[0].x;bp=pairs[0].point;
  }
  const partner=cut(object,bp.x,bp.y,widthB,widthB,0,roll(salt,'direction',2)===1);
  const plates=[hero,partner];
  if(carried){
    // Keep a full impressed bowl (or other inherited object) inside the trim and clear of every
    // subject, including any later overpaste. There is no silent drop or half-stamp fallback.
    const inheritedSize=38,margin=14;
    const p=positions(form.accent,inheritedSize,inheritedSize,plates,{margin,...frame})[0];
    if(!p)throw Error('No clear impression for the inherited object');
    plates.push(cut(heirlooms[motif],p.x,p.y,inheritedSize,inheritedSize,0));
  }
  if(form.extra){
    const echo=positions(form.extra,22,22,plates,frame)[0];
    if(echo)plates.push(cut(object,echo.x,echo.y,22,22,ink));
  }
  let slip;
  if(role==='captionist'){
    const speaker=rule===0?partner:hero;
    slip=speech(quote,speaker,plates,ink,hero.flip?2:0);
    if(!slip){
      // A dense arrangement needs a line of type beside its speaker. Rehang the plates inside
      // one narrower art frame from the outset, so both the opening and revision keep that space.
      if(frame.top!==34||frame.bottom!==206)throw Error('No clear speech register');
      return makeCandidate(input,center(speaker)[1]<120?{top:65,bottom:206}:{top:34,bottom:173});
    }
  }
  const register=cut(guide[site.kind],hero.x,hero.y,hero.width,hero.height,3,site.reverse);
  const words=dialogue(setup,answer,form,ink,plates);
  return {paper:stock,layers:[register,...plates,...words],form,slip};
}

function speech(quote,speaker,occupied,ink,side){
  const text=setting(quote,13,ink),icon=16,gap=4,height=Math.max(icon,text.size+3);
  const width=text.width+icon+gap,[x,y]=center(speaker);
  const targets=[
    [x,y-speaker.height/2-height/2-5],[x,y+speaker.height/2+height/2+5],
    [x+(speaker.width+width)/2+5,y],[x-(speaker.width+width)/2-5,y]
  ];
  // Compare all four sides of this speaker. Reward a clear short leader, even if the caption
  // list is reorganised later to make room for the two longer lines of dialogue.
  let best,cost=Infinity;
  for(let i=0;i<targets.length;i++){
    const p=positions(targets[(i+side)%4],width,height,occupied,{top:43,bottom:195})[0];
    if(!p||p.d>=cost)continue;
    best=p;cost=p.d;
  }
  if(!best)return null;
  const iconFirst=x<=best.x+width/2;
  return [cut(9,iconFirst?best.x:best.x+text.width+gap,best.y,icon,icon,ink,!iconFirst),
    {...text,x:iconFirst?best.x+icon+gap:best.x,y:best.y}];
}
const carryAffinity={vandal:'bowl',splicer:'radio',billposter:'banner',captionist:'chair'};

function revise(base,role,rule,story,quote){
  const plates=base.layers.filter(l=>l.kind==='cut').map(l=>({...l})),hero=plates[1],partner=plates[2],edits=[];
  const inside=(parent,asset,sx,sy,f)=>{
    const size=Math.max(12,Math.floor(parent.width*f));
    return cut(asset,parent.x+Math.floor((parent.width-size)*sx),parent.y+Math.floor((parent.height-size)*sy),size,size,hero.ink);
  };
  const focal=rule===0?inside(partner,1,.8,.15,.74):hero;
  if(rule===0)edits.push(focal);
  if(rule===2)focal.flip=!focal.flip;
  let verb,slip;
  if(role==='vandal'){
    edits.push(inside(focal,8,.48,.04,.78));verb='Scrawled across the '+(rule===0?'ticker':'face');
  }else if(role==='billposter'){
    const paste=inside(focal,6,.20,.68,.86);paste.height=Math.max(10,Math.floor(paste.height*.55));
    edits.push(paste);verb='Overpasted a torn correction';
  }else if(role==='splicer'){
    const width=focal.width,half=Math.floor(width/2);
    focal.crop='left';focal.width=half;focal.flip=false;
    edits.push({...focal,x:focal.x+half,y:focal.y+1,height:focal.height-1,width:width-half,flip:true});
    verb='Cut and reversed the second half';
  }else{
    const [pointer,words]=base.slip;
    edits.push(pointer);slip=words;verb='Printed '+quote+' beside the speaker';
  }
  if(rule===1&&role!=='splicer')edits.unshift(inside(hero,7,.4,.5,.43));
  const cuts=[...plates,...edits],occupied=cuts.map(bounds);
  if(slip)occupied.push(bounds(slip));
  const words=dialogue(story[2],story[4],base.form,hero.ink,occupied,slip);
  const layers=[...cuts,...words];
  if(slip)layers.push(slip);
  return {recipe:encodeRecipe({paper:base.paper,layers}),verb};
}

function commission({seed=1,brief=originalBriefs[0],rule=originalRules[0],motif='bowl',editionIds=[1,2,3,4]}={}){
  const bi=originalBriefs.indexOf(brief),ri=originalRules.indexOf(rule);
  if(bi<0||ri<0||!(motif===null||Object.hasOwn(heirlooms,motif)))throw Error('Unknown brief, rule or motif');
  if(!Number.isSafeInteger(seed)||!Array.isArray(editionIds)||editionIds.length!==4||editionIds.some((id,i)=>!Number.isInteger(id)||id<1||id>4000||(id-1)%4!==i))throw Error('Edition and resident must match');
  const salt=[seed,brief,rule,motif].join('|'),seats=['A','B','C','D'];
  for(let i=3;i>0;i--){const j=roll(salt,'seat/'+i,i+1);[seats[i],seats[j]]=[seats[j],seats[i]];}
  return {seed,brief,rule,motif,editionIds:[...editionIds],bi,ri,salt,seats,offset:roll(salt,'scenes',4)};
}
function impression(c,role,roomId,storyIndex){
  const site=printSite(edition(roomId,2)),story=playbills[c.bi][storyIndex],index=originalRoles.indexOf(role);
  const carried=c.motif!==null&&roll(c.salt,role+'/inherit',100)<(carryAffinity[role]===c.motif?69:24);
  const pair=[0,1].map(lane=>makeCandidate({story,site,lane,seed:c.salt,carried,motif:c.motif,role,rule:c.ri,quote:asides[c.bi][storyIndex]}));
  const encoded=pair.map(encodeRecipe),taste=encoded.map(hex=>pressScore(role,decodeRecipe(hex),site,{brief:c.brief,rule:c.rule,motif:c.motif}));
  const selected=taste[0]===taste[1]?roll(c.salt,role+'/tie',2):Number(taste[1]>taste[0]);
  const {recipe,verb}=revise(pair[selected],role,c.ri,story,asides[c.bi][storyIndex]);
  return {seat:c.seats[index],role,editionId:roomId,draft:encoded[selected],otherDraft:encoded[1-selected],recipe,
    selected,scores:taste,method:site.label,carried,revision:verb};
}

export function originalRound(options){
  const c=commission(options);
  const entries=originalRoles.map((role,i)=>impression(c,role,c.editionIds[i],(i+c.offset)%4));
  return {version:3,seed:c.seed,brief:c.brief,rule:c.rule,motif:c.motif,editionIds:c.editionIds,
    entries:entries.sort((a,b)=>a.seat.localeCompare(b.seat))};
}

// The blind study can hold both room and story fixed while varying the resident. Live commissions
// always derive these from the posted editions above; the counterfactual is never a receipt.
export function originalStudyEntry(options,{role,roomId,storyIndex}){
  const c=commission(options),i=originalRoles.indexOf(role);
  if(i<0||!Number.isInteger(roomId)||roomId<1||roomId>4000)throw Error('Unknown study resident or room');
  const index=storyIndex??(i+c.offset)%4;
  if(!Number.isInteger(index)||index<0||index>=4)throw Error('Unknown study scene');
  return impression(c,role,roomId,index);
}

// Later game versions may use the same collision and reading-order rules with their own copy.
export {dialogue,composition,speech};
