import {archivedEdition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {encodeRecipe,decodeRecipe} from './original-press-v2.mjs';
import {originalRoles,originalRules,originalBriefs} from './original-game.mjs';
import {playbills} from './original-playbills.mjs';
export {originalRoles,originalRules,originalBriefs};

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

// Place close to the intended room coordinate; obstacle edges supply legal alternatives.
// Unlike a row-based layout, this preserves both axes when a survey court turns or changes depth.
function fit(xy,width,height,obstacles) {
  const [tx,ty]=at(xy,width,height), mx=234-width,my=234-height;
  const xs=[tx,6,mx],ys=[ty,6,my];
  for(const o of obstacles){xs.push(o.x-width-4,o.x+o.width+4);ys.push(o.y-height-4,o.y+o.height+4);}
  let best=null,cost=Infinity;
  for(const rx of xs)for(const ry of ys){
    const x=clamp(rx,6,mx),y=clamp(ry,6,my),distance=(x-tx)**2+(y-ty)**2;
    if(distance>=cost||obstacles.some(o=>padded({x,y,width,height},o)))continue;
    best=[x,y];cost=distance;
  }
  return best;
}
function lettering(text,target,maxSize,maxWidth,ink,obstacles){
  const initial=Math.min(maxSize,Math.floor(maxWidth/(text.length*.62)));
  for(let size=Math.max(7,initial);size>=7;size--){
    const width=Math.round(text.length*size*.62),height=size+3;
    const pos=fit(target,width,height,obstacles);
    if(pos)return {kind:'text',text,size,width,x:pos[0],y:pos[1],ink};
  }
  throw Error('No legible placement for '+text);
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
function elbow(route){
  // Prefer a bend whose two arms both have enough physical length to be seen on paper.
  let idx=1,score=-1;
  for(let i=1;i<route.length-1;i++){
    const a=route[i-1],p=route[i],b=route[i+1],ax=p[0]-a[0],ay=p[1]-a[1],bx=b[0]-p[0],by=b[1]-p[1];
    const la=Math.hypot(ax,ay),lb=Math.hypot(bx,by),strength=Math.abs(ax*by-ay*bx)/(Math.max(la,lb)||1);
    if(strength>score){idx=i;score=strength;}
  }
  return route[idx];
}
function composition(site,lane){
  const {geometry:g,kind}=site;
  const {route,anchors,slots,openings}=g;
  let [a,b]=anchors,lead,reply,accent,extra=null;
  if(kind==='court'){
    // Two excavation openings become separate speech units. Put each caption on its own rim.
    const rim=p=>openings.find(o=>Math.abs(o.x-p[0])+Math.abs(o.y-p[1])<.001);
    const ra=rim(a),rb=rim(b),dy=a[1]<=b[1]?-1:1;
    lead=[a[0],a[1]+dy*(.12+(ra?.h??.1)/2)];
    reply=[b[0],b[1]-dy*(.12+(rb?.h??.1)/2)];
    accent=mix(a,b,.5);
  }else if(kind==='return'){
    const turn=elbow(route);
    // Text turns the corner: the subject occupies the incoming arm and the reply takes the outer lip.
    a=mix(route[0],turn,.25); b=mix(turn,route.at(-1),.28);
    lead=route[0];reply=route.at(-1);accent=turn;
  }else if(kind==='slots'){
    const near=slots[0],far=slots.at(-1),middle=slots[Math.floor(slots.length/2)];
    a=mix(near.a,near.b,.36);b=mix(far.a,far.b,.68);
    lead=near.a;reply=far.b;accent=middle.a;extra=mix(middle.a,middle.b,.54);
  }else{
    // The traverse is sampled by travelled distance; dense traced vertices do not get extra weight.
    a=routePoint(route,.19);b=routePoint(route,.74);
    lead=routePoint(route,.02);reply=routePoint(route,.96);accent=routePoint(route,.48);
  }
  if(lane){[a,b]=[b,a];[lead,reply]=[reply,lead];}
  return {a:page(a),b:page(b),lead:page(lead),reply:page(reply),accent:page(accent),extra:extra&&page(extra)};
}
function pairCenters(a,b,sizeA,sizeB){
  let dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
  if(distance<1){dx=1;dy=0;distance=1;}
  const span=clamp(distance,(sizeA+sizeB)*.55,170),mid=mix(a,b,.5);
  return [-1,1].map((sign,i)=>{
    const margin=(i?sizeB:sizeA)/2+7;
    return [clamp(mid[0]+sign*span*dx/distance/2,margin,240-margin),clamp(mid[1]+sign*span*dy/distance/2,margin,240-margin)];
  });
}
function makeCandidate({story,site,lane,seed,carried,motif,role}){
  const [actor,object,setup,answer]=story,form=composition(site,lane),salt=seed+'|'+lane;
  const ink=1+roll(salt,'ink/'+role,4),stock=roll(salt,'paper',4);
  const widthA=64+roll(salt,'weight',22),widthB=42+roll(salt,'counter',22);
  const [ca,cb]=pairCenters(form.a,form.b,widthA,widthB);
  const hero=cut(actor,...at(ca,widthA,widthA),widthA,widthA,ink,roll(salt,'face',2)===1);
  const pb=fit(cb,widthB,widthB,[hero])??at(cb,widthB,widthB);
  const partner=cut(object,...pb,widthB,widthB,0,roll(salt,'direction',2)===1);
  const plates=[hero,partner];
  if(form.extra){
    // Repeated impressions follow the sampling strips. One miniature echoes the object.
    const echo=fit(form.extra,22,22,plates);
    if(echo)plates.push(cut(object,...echo,22,22,ink));
  }
  if(carried){
    const pos=fit(form.accent,27,27,plates);
    if(pos)plates.push(cut(heirlooms[motif],...pos,27,27,0));
  }
  // Small registration guide, reserved inside the protagonist's measured rectangle.
  const register=cut(guide[site.kind],hero.x,hero.y,hero.width,hero.height,3,site.reverse);
  const words=lettering(setup,form.lead,site.kind==='slots'?16:20,188,0,plates);
  const punch=lettering(answer,form.reply,17,205,ink,[...plates,bounds(words)]);
  return {paper:stock,layers:[register,...plates,words,punch]};
}
const carryAffinity={vandal:'bowl',splicer:'radio',billposter:'banner',captionist:'chair'};
function scores(role,hex){
  // These eyes read marks, their direction, and dialogue in the anonymous impression.
  const {layers}=decodeRecipe(hex),characters=layers.filter(l=>l.kind==='cut'&&l.asset>=17);
  const reconstructed=l=>{
    if(!l.crop)return l;
    const halves=characters.filter(c=>c.asset===l.asset&&c.crop);
    const x=Math.min(...halves.map(c=>c.x)),right=Math.max(...halves.map(c=>c.x+c.width));
    return {...l,x,width:right-x};
  };
  // A physical splice has two recipe operations but depicts one subject at its full scale.
  const a=reconstructed(characters[0]),b=reconstructed(characters.find(l=>l.asset!==a.asset));
  const [h,t]=layers.filter(l=>l.kind==='text');
  const dx=Math.abs(center(a)[0]-center(b)[0]),dy=Math.abs(center(a)[1]-center(b)[1]);
  const distance=Math.hypot(dx,dy),mismatch=Number(a.flip!==b.flip);
  const offset=Math.abs(h.x-t.x)+Math.abs(h.y-t.y),echo=characters.filter(l=>!l.crop).some((l,i,all)=>all.findIndex(c=>c.asset===l.asset)<i)?1:0;
  if(role==='vandal')return a.width*.4+mismatch*8+dy*.08;
  if(role==='splicer')return distance*.23+mismatch*8+echo*5;
  if(role==='billposter')return b.width*.42+h.size*.59+dx*.08;
  return t.size*.95+offset*.10+(h.text.includes('?')?3:0);
}
function revise(base,role,rule,story){
  const layers=base.layers.map(x=>({...x})),hero=layers[1],partner=layers[2];
  const edits=[],inside=(parent,asset,sx,sy,f)=>{
    const size=Math.max(12,Math.floor(parent.width*f));
    return cut(asset,parent.x+Math.floor((parent.width-size)*sx),parent.y+Math.floor((parent.height-size)*sy),size,size,hero.ink);
  };
  // The shared chart rule is an intruder in the existing scene: its edits are bounded by the focal block.
  const focal=rule===0?inside(partner,1,.8,.15,.74):hero;
  if(rule===0)edits.push(focal);
  if(rule===2)focal.flip=!focal.flip;
  let verb;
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
    edits.push(inside(focal,9,.92,.82,.52));verb='Lettered the reply into a speech slip';
  }
  if(rule===1&&role!=='splicer')edits.unshift(inside(hero,7,.4,.5,.43));
  let end=layers.findLastIndex(l=>l.kind==='text');
  const old=layers[end];
  layers.splice(end,1);
  // A new punchline belongs to this scene. Its own previous position remains its preferred anchor.
  const obstacles=layers.map(bounds);
  const text=lettering(story[4],[old.x+old.width/2,old.y+old.size/2],rule===3?20:17,204,old.ink,obstacles);
  layers.splice(layers.findIndex(l=>l.kind==='text'),0,...edits);
  layers.push(text);
  return {recipe:encodeRecipe({paper:base.paper,layers}),verb};
}
export function originalRound({seed=1,brief=originalBriefs[0],rule=originalRules[0],motif='bowl',editionIds=[1,2,3,4]}={}){
  const bi=originalBriefs.indexOf(brief),ri=originalRules.indexOf(rule);
  if(bi<0||ri<0||!(motif===null||Object.hasOwn(heirlooms,motif)))throw Error('Unknown brief, rule or motif');
  if(!Number.isSafeInteger(seed)||!Array.isArray(editionIds)||editionIds.length!==4||editionIds.some((id,i)=>!Number.isInteger(id)||id<1||id>4000||(id-1)%4!==i))throw Error('Edition and resident must match');
  const salt=[seed,brief,rule,motif].join('|'),seats=['A','B','C','D'];
  for(let i=3;i>0;i--){const j=roll(salt,'seat/'+i,i+1);[seats[i],seats[j]]=[seats[j],seats[i]];}
  const offset=roll(salt,'scenes',4);
  const entries=originalRoles.map((role,i)=>{
    const story=playbills[bi][(i+offset)%4],site=printSite(archivedEdition(editionIds[i]));
    const carried=motif!==null&&roll(salt,role+'/inherit',100)<(carryAffinity[role]===motif?69:24);
    const pair=[0,1].map(lane=>makeCandidate({story,site,lane,seed:salt,carried,motif,role}));
    const encoded=pair.map(encodeRecipe),taste=encoded.map(hex=>scores(role,hex));
    const selected=taste[0]===taste[1]?roll(salt,role+'/tie',2):Number(taste[1]>taste[0]);
    const {recipe,verb}=revise(pair[selected],role,ri,story);
    return {seat:seats[i],role,editionId:editionIds[i],draft:encoded[selected],otherDraft:encoded[1-selected],recipe,
      selected,scores:taste,method:site.label,carried,revision:verb};
  });
  return {version:2,seed,brief,rule,motif,editionIds:[...editionIds],entries:entries.sort((a,b)=>a.seat.localeCompare(b.seat))};
}
export function originalResult(round,guestRanking=[]){
  const entries=round.entries;
  const rows=new Map(entries.map(e=>[e.seat,{seat:e.seat,points:0,gold:0,silver:0,bronze:0}]));
  const votes=entries.map(e=>{
    const peers=entries.filter(other=>other.seat!==e.seat);
    const score=other=>scores(e.role,other.recipe);
    peers.sort((a,b)=>score(b)-score(a)||hash(a.recipe)-hash(b.recipe)||a.seat.localeCompare(b.seat));
    return {seat:e.seat,picks:peers.map(p=>p.seat)};
  });
  if(guestRanking.length){
    if(guestRanking.length!==3||new Set(guestRanking).size!==3||guestRanking.some(s=>!rows.has(s)))throw Error('Choose three different anonymous prints');
    votes.push({seat:'guest',picks:[...guestRanking]});
  }
  for(const vote of votes){
    vote.picks.forEach((seat,place)=>{const r=rows.get(seat);r.points+=3-place;r[['gold','silver','bronze'][place]]++;});
  }
  const comparison=(a,b)=>b.points-a.points||b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze;
  const ranking=[...rows.values()].sort((a,b)=>comparison(a,b)||a.seat.localeCompare(b.seat));
  return {votes,ranking,winners:ranking.filter(r=>comparison(r,ranking[0])===0).map(r=>r.seat)};
}
