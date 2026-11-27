import {materials} from './studio-kit.mjs';
import {fitPrint,inkBounds,printedSlip,placePanel,UnreadablePrint} from './print-legibility.mjs';
import {edition} from './edition.mjs';
import {printSite,stagePrint} from './print-room.mjs';

import {materials as officeMaterials} from './office-kit.mjs';

export function kitForBrief(brief){
  return /office|notice|repair|mend|paperwork|bureau|receipt|correct|edit|erase|redact/i.test(brief)?'office':'goblin';
}
function desks(catalog, office){
  return {
    memetics:catalog.filter(m=>m.category==='memes'&&!m.url.includes('stickman-')),
    bodies:catalog.filter(m=>m.url.includes('/stickman-')),
    expressions:catalog.filter(m=>m.category==='face-organs'),
    objects:catalog.filter(m=>office?['office-objects','crypto-objects','ui-elements'].includes(m.category):m.category==='crypto-objects'),
    balloons:catalog.filter(m=>office?m.category==='ui-elements':m.url.includes('/reactions/')),
    effects:catalog.filter(m=>m.category==='effects'),
    slips:catalog.filter(m=>office?m.category==='text-snippets':m.url.includes('/caption_grafts/')),
    backdrops:catalog.filter(m=>m.category==='backgrounds')
  };
}
const cabinets={office:desks(officeMaterials,true),goblin:desks(materials,false)};
const ink='#272421';
const roles={
  vandal:{moves:['overprint','graft','sequence','exchange']},
  splicer:{moves:['sequence','exchange','graft','overprint']},
  billposter:{moves:['graft','overprint','exchange','sequence']},
  captionist:{moves:['exchange','sequence','overprint','graft']}
};
const subjects=[
  {test:/rumou?r|source|tell|whisper/i, cast:/smug|troll|elf|ape/i, prop:/vault|shield|coin/i, reactions:['🤫','👀','🤥'], lines:['SOURCE?','TRUST ME.']},
  {test:/meal|table|seat|regular|missing/i, cast:/crying|penguin|wojak|intern/i, prop:/vault|dollar|pump/i, reactions:['🪑','☕','🙃'], lines:['SAVED YOU','A SEAT.']},
  {test:/repair|mend|retouch|edit|correct/i, cast:/stunt|bat |chud|glasses/i, prop:/gas pump|bridge|diamond/i, reactions:['🔧','🧲','💡'], lines:['GOOD AS','USED.']},
  {test:/apology|broadcast|audience|sorry/i, cast:/stare|sailor|lavender|derp/i, prop:/portal|shield|stamp/i, reactions:['🎤','📺','😬'], lines:['IS THIS','THING ON?']},
  {test:/pass|carry|notice|message/i, cast:/frog|chad|smug|goth/i, prop:/bridge|coin|stripes/i, reactions:['👉','📢','🤝'], lines:['YOUR TURN','TO CARRY IT.']}
];
const fallback={cast:/.*/,prop:/.*/,reactions:['💭','🙃','👀','🤔'],lines:['STILL','HERE.']};
const papers=['#efe1c7','#d6dbce','#d4af88','#e7cba7','#e0d6c8','#d4c6cc'];
function hash(text){let h=2166136261;for(const c of text)h=Math.imul(h^c.codePointAt(0),16777619);return h>>>0;}
function choice(pool, seed){return pool[seed % pool.length];}
function fresh(pool,recent){
  const unseen=pool.filter(m=>!recent.has(m.id));
  return unseen.length?unseen:pool;
}
const methodsByScene=new WeakMap();
export function readMethod(scene){
  if(methodsByScene.has(scene))return methodsByScene.get(scene);
  const urls=scene.nodes.filter(n=>n.type==='asset').map(n=>n.assetUrl);
  if(urls.some(u=>u.includes('/stickman-')))return 'graft';
  if(urls.some(u=>u.includes('/caption_grafts/')||u.includes('/dead-internet-office/text/')))return 'overprint';
  if(scene.nodes.some(n=>n.category==='backgrounds'))return 'sequence';
  return 'exchange';
}
export function remember(scene){
  return {method:readMethod(scene),carried:scene.nodes.some(n=>Object.values(fieldLines).includes(n.text)),assets:scene.nodes.filter(n=>n.type==='asset').map(n=>n.materialAssetId)};
}
const fieldLines={chair:'RESERVED',bowl:'ONE MORE PORTION',radio:'STILL ON AIR',banner:'PASS IT ON'};
const carryTaste={
  vandal: {chair:.15,bowl:.23,radio:.49,banner:.58},
  splicer: {chair:.35,bowl:.38,radio:.60,banner:.37},
  billposter: {chair:.62,bowl:.45,radio:.23,banner:.75},
  captionist: {chair:.37,bowl:.36,radio:.61,banner:.48}
};
const motifFit={chair:/seat|sleep|missing/,bowl:/meal|regular|table/,radio:/broadcast|audience/,banner:/pass|notice/};
function fieldLine(role,motif,brief,previous,seed){
  if(!Object.hasOwn(fieldLines,motif))return '';
  const affinity=carryTaste[role][motif]+(motifFit[motif].test(brief) ? .19 : 0)-(previous[0]?.carried ? .30 : 0);
  return hash(seed+'|carry|'+motif)/2**32<affinity?fieldLines[motif]:'';
}
function subjectPick(pool, pattern, seed, alternative=false){
  const shortlist=pool.filter(m=>pattern.test(m.name));
  return choice(shortlist.length&&!alternative?shortlist:pool,seed);
}
function type(text,x,y,fontSize,fill=ink,fontFamily='Arial'){
  return {type:'text',id:crypto.randomUUID(),text,x,y,fontSize,fill,fontFamily,rotation:0,strokeEnabled:false};
}
function place(item,x,y,width,height,rotation=0){
  const w=Math.min(width,height*item.aspect);
  return {type:'asset',id:crypto.randomUUID(),materialAssetId:item.id,assetUrl:item.url,name:item.name,
    category:item.category,x,y,width:Math.max(1,Math.round(w)),height:Math.max(1,Math.round(w/item.aspect)),rotation};
}
function stroke(color,size,...points){return {id:crypto.randomUUID(),color,size,points};}

// The return withholds its witness. Across the court both witnesses are in view.
function printRumor(site, face, counter, alternate, accent, paper, parent, inheritance) {
  const folded = site.kind === 'return';
  const seam = Math.round(1080 * site.split);
  const reflect = x => site.reverse ? 1080 - x : x;
  const left = 38, right = 1042, gap = folded ? 14 : 50;
  const window = (a,b,y) => ({ center: reflect((a+b)/2), width: b-a, y });
  const rise = Math.round(site.tilt * 44) + (alternate ? 38 : 0);
  const entrance = window(left,seam-gap,folded ? (alternate?382:430) : 404-rise);
  const answer = window(seam+gap,right,folded ? (alternate?638:545) : 653+rise);
  const nodes = [], strokes = [];
  function frame(a,b,y) {
    strokes.push(stroke('#88775b',6,reflect(a),y-188,reflect(b),y-188,
      reflect(b),y+175,reflect(a),y+175,reflect(a),y-188));
  }
  if (folded) {
    strokes.push(stroke('#827158',8,reflect(seam),48,reflect(seam),860,reflect(seam+46),1012));
  } else {
    frame(left,seam-gap,entrance.y);
    frame(seam+gap,right,answer.y);
  }
  function cast(panel, actor, line, reply) {
    const image = place(actor,panel.center,panel.y,Math.min(370,panel.width-28),270);
    if (reply === !site.reverse) image.scaleX = -1;
    nodes.push(image);
    const headline = type(line,panel.center,panel.y-240,Math.min(58,Math.floor((panel.width-30)/(line.length*.8))),reply?accent:ink);
    nodes.push(headline);
  }
  cast(entrance,face,folded?'MY SOURCE?':'WHO TOLD YOU?',false);
  cast(answer,folded?face:counter,folded?'MY OWN ECHO.':'YOU DID.',true);
  if(inheritance) nodes.push(type(inheritance,entrance.center,928,24,ink,'Courier New'));
  if(parent) nodes.push(place(parent,answer.center,925,130,100));
  const scene = {version:1,width:1080,height:1080,background:paper,nodes,strokes};
  methodsByScene.set(scene,'exchange');
  return scene;
}

export function composeScene(role,recipe={},commission=null){
  const policy=roles[role];
  if(!policy)throw new Error('Unknown studio resident.');
  const seat=commission?.seats?.find(s=>s.character===role);
  const round=commission?.fieldRound??1, serial=seat?.editionId??0;
  const brief=commission?.prompt??'Who gets wall space?';
  const kit=commission?.studioKit??kitForBrief(brief);
  const {memetics,bodies,expressions,objects,balloons,effects,slips,backdrops}=cabinets[kit];
  const frame=subjects.find(s=>s.test.test(brief))??fallback;
  const signature=hash(role+'|'+(commission?.decisionSeed??serial));
  const seed=hash(brief+'|'+round+'|'+signature);
  const previous=commission?.history?.[role]??[];
  const recent=new Set(previous.flatMap(print=>print.assets));
  const exploring=policy.moves[(signature%4+(round-1))%4];
  const intent=/repair|mend|edit/i.test(brief)?'graft':/sorry|apology|rumou?r|seat/i.test(brief)?'exchange':
    /pass|history|sequence|broadcast/i.test(brief)?'sequence':'overprint';
  // Balance what would answer the prompt, the resident's habits, and deliberate exploration.
  // Newly posted editions have no previous prints and start from those same three signals.
  function score(method){
    const novelty=hash(seed+':'+method)%100/60;
    const affinity=(3-policy.moves.indexOf(method))*.48+(seat?.preferredMethod===method?1.4:0);
    const repetition=previous.reduce((n,print,i)=>n+(method===print.method?(i===0?8:3):0),0);
    return (method===intent?2.0:0)+(method===exploring?1.8:0)+affinity+novelty-repetition;
  }
  const move=policy.moves.reduce((best,candidate)=>score(candidate)>score(best)?candidate:best);
  const input=recipe[role];
  if(input&&(!Array.isArray(input)||input.length!==5||input.some(s=>typeof s!=='string'||s.length>120)))throw new Error('Provide five strings per character.');
  const words=input?.slice(1,3)??frame.lines;
  const nodes=[];
  const strokes=[];
  const face=subjectPick(fresh(memetics,recent),frame.cast,seed,round%3===0);
  const counter=choice(fresh([...memetics,...expressions].filter(m=>m!==face),recent),hash(seed+'reply'));
  const officeProp=/repair|edit|erase|mend/i.test(brief)?/printer|spreadsheet|loading|broken|error/i:
    /notice|receipt|paperwork/i.test(brief)?/badge|folder|banner|printer|login/i:/cubicle|coffee|cursor|vault/i;
  const prop=subjectPick(fresh(objects,recent),kit==='office'?officeProp:frame.prop,hash(seed+'prop'),round%4===0);
  const emoji=choice(frame.reactions,hash(seed+'reaction'));
  const accent=['#a13628','#15595c','#51395c','#7a4b2f'][hash(brief+'|'+round)%4], tilt=seed%2===0?-8:7;
  let caption=words[1];
  if(move==='graft'){
    // Match a head to a headless pose. Anchor it at the upper joint.
    const body=choice(bodies,hash(seed+'body'));
    const cx=425+(seed%105);
    nodes.push(place(body,cx,618,370,440),place(face,cx+12,365,325,282,tilt));
    nodes.push(place(prop,cx+225,568,198,156,-tilt),type(emoji,cx-221,350,84));
    strokes.push(stroke(accent,6,cx-138,433,cx-62,445,cx+53,434,cx+143,440));
    for(let i=-2;i<=2;i++)strokes.push(stroke(accent,4,cx+i*34,420,cx+i*34+8,449));
  }else if(move==='exchange'){
    nodes.push(place(face,310,580,445,440),place(counter,810,598,340,392));
    nodes.push(place(choice(balloons,seed),735,323,420,210),type(emoji,726,259,83));
    strokes.push(stroke(accent,7,100,808,416,808),stroke(accent,7,649,812,971,812));
    caption=frame.lines.join(' ');
  }else if(move==='sequence'){
    const background=choice(backdrops,hash(seed+'backdrop'));
    nodes.push(place(background,540,539,920,479));
    // A reaction changes the outcome across a three-frame strip.
    nodes.push(place(face,241,545,250,331),place(prop,540,534,210,246),place(counter,837,550,256,334));
    nodes.push(type(emoji,831,325,70));
    for(const x of [388,697])strokes.push(stroke(accent,11,x,283,x,795));
    for(let x=102;x<1002;x+=52)strokes.push(stroke(ink,8,x,267,x+18,267));
  }else{
    const effect=choice(effects,hash(seed+'effect'));
    nodes.push(place(prop,354,560,500,440,tilt),place(face,647,524,479,427,-tilt));
    nodes.push(place(effect,551,614,490,176),place(choice(slips,hash(seed+'slip')),594,718,515,151,tilt));
    if(seed%2===0)nodes.push(type(emoji,240,316,87));
    for(let j=0;j<5;j++)strokes.push(stroke(accent,6,120+j*9,749+j*8,946-j*21,726+j*13));
  }
  const site=printSite(Number.isInteger(serial)&&serial>=1&&serial<=4000?edition(serial):null);
  const alternate=commission?.candidate==='reply';
  const headlines={
    court:[[240,185],[795,766]],return:[[355,227],[778,767]],
    slots:[[300,172],[685,868]],line:[[320,238],[770,767]],sheet:[[530,162],[540,831]]
  }[site.kind];
  nodes.push(type(words[0],...headlines[0],site.kind==='court'?62:82),
    type(caption,...headlines[1],site.kind==='court'?54:65,accent));
  const motif=commission?.inherited?.motif;
  const inheritedLine=fieldLine(role,motif,brief,previous,seed);
  if(inheritedLine) nodes.push(type(inheritedLine,alternate?350:725,alternate?810:362,28,ink,'Courier New'));
  const parent=seat?.parent;
  const catalog=kit==='office'?officeMaterials:materials;
  const fragment=parent && catalog.find(m=>m.url===parent.assetUrl);
  if(fragment)nodes.push(place(fragment,alternate?334:738,alternate?720:390,192,162,alternate?-6:6));
  if (commission?.stageRumor!==false && role==='billposter' && brief==='Give a rumor somewhere to sleep.' &&
      (site.kind==='return' || site.kind==='court')) {
    return fitPrint(printRumor(site,face,counter,alternate,accent,choice(papers,seed),fragment,inheritedLine));
  }
  const scene={version:1,width:1080,height:1080,background:choice(papers,seed),nodes,strokes};
  methodsByScene.set(scene,move);
  return fitPrint(stagePrint(scene,site,alternate?'reply':'span'));
}

export function operationLabel(node){
  if(node.type==='text')return /\p{Extended_Pictographic}/u.test(node.text)?'Stamp '+node.text:'Set “'+node.text+'”';
  if(node.assetUrl.includes('/stickman-'))return 'Pose '+node.name;
  if(node.category==='memes')return 'Graft '+node.name;
  if(node.category==='effects')return 'Overprint '+node.name;
  if(node.category==='backgrounds')return 'Frame with '+node.name;
  if(node.assetUrl.includes('/reactions/'))return 'Letter '+node.name;
  return 'Place '+node.name;
}

// The same traits score both anonymous layouts. Positions, image areas, and
// the space around captions are visible to a resident before the rule arrives.
function layoutTaste(scene,role) {
  const images=scene.nodes.filter(n=>n.type==='asset'&&!printedSlip(n)&&n.category!=='backgrounds');
  const focal=images.find(n=>n.category==='memes')??images[0];
  const letters=scene.nodes.filter(n=>n.type==='text'&&!/\p{Extended_Pictographic}/u.test(n.text));
  const panels=images.filter(n=>n!==focal);
  if(!focal||!letters.length)return 0;
  const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const overlap=(a,b)=>{
    const x=inkBounds(a),y=inkBounds(b);
    return Math.max(0,Math.min(x.r,y.r)-Math.max(x.l,y.l))*Math.max(0,Math.min(x.b,y.b)-Math.max(x.t,y.t))
      /Math.max(1,Math.min(a.width*a.height,b.width*b.height));
  };
  const cluster=Math.max(0,...panels.map(p=>overlap(focal,p)));
  const spread=Math.max(0,...panels.map(p=>Math.abs(focal.x-p.x)/1080));
  const reply=letters.at(-1),head=letters[0];
  const pace=1-Math.min(1,Math.abs(reply.y-head.y-410)/650);
  const headline=head.fontSize/85;
  const openSide=Math.min(focal.x,1080-focal.x)/540;
  const closeness=1-Math.min(1,distance(reply,focal)/950);
  const features=[cluster,spread,pace,headline,openSide,closeness];
  const weights={
    vandal:[2,.25,.45,.25,-.8,.45],splicer:[-.6,1.6,1.4,.25,.1,-.4],
    billposter:[1.3,-.5,.3,.8,1.3,.65],captionist:[-.25,.2,.7,1.7,.2,1.8]
  }[role];
  return features.reduce((total,v,i)=>total+v*weights[i],0);
}
export function chooseRevision(role,span,reply,rule,kit) {
  if(!roles[role])throw new Error('Unknown studio resident.');
  const scores=[layoutTaste(span,role),layoutTaste(reply,role)];
  const fingerprint=span.nodes.map(n=>[n.name??n.text,n.x,n.y].join(',')).join('|');
  const preferred=scores[0]===scores[1]?hash(role+'|'+fingerprint)%2:Number(scores[1]>scores[0]);
  for(const index of [preferred,1-preferred]){
    try{
      const scene=revisePrint(index?reply:span,rule,kit,role);
      return {index,scores,scene,action:revisionActions[role]};
    }catch(error){
      if(!(error instanceof UnreadablePrint)||index!==preferred)throw error;
    }
  }
}
const revisionActions={vandal:'deface',splicer:'cut and reverse',billposter:'overpaste',captionist:'recaption'};
const chartItem=m=>/red candle chart|^red candle$|^green candle$/i.test(m.name??'');
// Re-cut the four candles of the kit's native chart. Splitting its SVG raster
// into cropped layers would lose the crop in the original editor. These wick
// and body strokes survive its scene format and preserve the four data marks.
function spliceChart(scene,target) {
  const before=scene.nodes;
  scene.nodes=before.filter(n=>n!==target);
  const panel=placePanel(scene,target.x,target.y,346,156);
  if(!panel){scene.nodes=before;return false;}
  const green=target.name==='Green Candle';
  const data=green?[[53,144,82,125],[28,128,55,107],[44,145,70,123],[21,111,43,94]]:
    [[43,132,63,112],[26,107,44,93],[45,157,73,128],[22,92,41,78]];
  const tint=green?'#218564':'#b92c46';
  // Read 0,1 | 3,2. Drop the second half one registration mark below the first.
  for(let half=0;half<2;half++){
    const x=panel.x+(half?81:-81),y=panel.y+(half?13:-13);
    scene.strokes.push(stroke('#282323',116,x-20,y,x+20,y));
    for(const [i,k] of (half?[3,2]:[0,1]).entries()){
      const xx=x+(i?22:-22),[top,bottom,open,close]=data[k].map(v=>y+(v-90)*.67);
      scene.strokes.push(stroke(tint,4,xx,top,xx,bottom),stroke(green?'#54d8ac':'#fa5972',14,xx,open,xx,close));
    }
  }
  for(let k=-2;k<=2;k++)scene.strokes.push(stroke('#513f36',5,panel.x-4,panel.y+k*21,panel.x+4,panel.y+k*21+2));
  return true;
}
export function revisePrint(draft,rule,kit,role='vandal') {
  const scene=structuredClone(draft);
  methodsByScene.set(scene,readMethod(draft));
  const catalog=kit==='office'?officeMaterials:materials;
  const word=String(rule).toLowerCase();
  const focal=scene.nodes.find(n=>n.type==='asset'&&n.category==='memes')??scene.nodes.find(n=>n.type==='asset');
  if(!focal)return fitPrint(scene);
  const add=(asset,x,y,w,h,r=0)=>{
    if(!asset)return null;
    const n=place(asset,x,y,w,h,r);scene.nodes.push(n);return n;
  };
  let target=focal;
  if(word.includes('chart')){
    if(word.includes('exactly'))scene.nodes=scene.nodes.filter(n=>!chartItem(n));
    target=scene.nodes.find(chartItem)??add(catalog.find(chartItem),focal.x<530?685:397,502,304,232,-4)??focal;
  }else if(word.includes('exactly two chain')){
    scene.nodes=scene.nodes.filter(n=>n.category!=='crypto-objects');
    catalog.filter(m=>m.category==='crypto-objects').slice(0,2).forEach((m,i)=>add(m,375+i*312,695-i*135,184,165));
  }else if(word.includes('flip'))focal.scaleX=-(focal.scaleX??1);
  else if(word.includes('invert'))focal.inverted=true;
  else if(word.includes('face organ')||word.includes('office object')||word.includes('error popup')||word.includes('caption graft')){
    const asset=catalog.find(m=>word.includes('face organ')?m.category==='face-organs':
      word.includes('office object')?m.category==='office-objects':
      word.includes('error popup')?/error popup/i.test(m.name):m.url.includes('/caption_grafts/'));
    target=add(asset,Math.min(842,focal.x+102),Math.min(851,focal.y+91),word.includes('caption graft')?407:242,175,-5)??focal;
  }else if(word.includes('censor')){
    const bar=add(catalog.find(m=>m.name==='Censor Bar'),focal.x,focal.y-15,Math.min(282,focal.width*.85),76);
    if(bar&&word.includes('red')) {
      // The kit bar is black. The wide red brush around its ends remains visible.
      scene.strokes.push(stroke('#ab291c',23,bar.x-bar.width*.7,bar.y,bar.x+bar.width*.7,bar.y));
    }
  }else if(word.includes('warning')){
    const prefix=word.includes('medical')?'SIDE EFFECT':'WARNING';
    scene.nodes.push(type(prefix,525,120,44,'#8e3025','Courier New'));
  }
  // All four residents obey the same material constraint and then handle the
  // target with their own tool. Keep drawn seams outside opaque asset edges.
  const x=target.x,y=target.y,w=target.width,h=target.height;
  if(role==='splicer' && word.includes('villain') && spliceChart(scene,target)){
    return fitPrint(scene);
  }
  if(role==='splicer'){
    const witness=word.includes('exactly')||printedSlip(target)?focal:target;
    const original=structuredClone(witness);
    witness.x=Math.max(130,x-w*.32);witness.width=Math.max(36,Math.round(witness.width*.58));
    const reversed={...original,id:crypto.randomUUID(),x:Math.min(939,x+w*.36),y:y+23,
      width:witness.width,height:Math.max(32,Math.round(original.height*.86)),scaleX:-(original.scaleX??1)};
    scene.nodes.push(reversed);
    for(let yy=y-h*.53;yy<y+h*.55;yy+=27)scene.strokes.push(stroke('#48372e',6,x+4,yy,x+13,yy+1));
  }else if(role==='billposter'){
    const sticker=catalog.find(m=>kit==='office'?m.name==='Folder Icon':m.name==='Liquidation Stamp');
    const cover=add(sticker??catalog.find(m=>m.category==='effects'),x+w*.2,y+h*.20,Math.max(80,w*.64),Math.max(66,h*.61),-13);
    if(cover){
      const left=x-w*.29,baseline=y+h*.57;
      const teeth=Array.from({length:13},(_,i)=>[left+i*w*.08,baseline+(i%2?10:-6)]).flat();
      scene.strokes.push(stroke('#5c4436',12,...teeth),stroke('#f8e8ca',6,...teeth));
    }
  }else if(role==='captionist'){
    const caption=scene.nodes.findLast(n=>n.type==='text'&&!Object.values(fieldLines).includes(n.text)&&
      !/warning|side effect|\p{Extended_Pictographic}/iu.test(n.text));
    const prompts=word.includes('chart')?['WHO MOVED THE AXIS?','THE ALIBI TRENDS UP.','ASK THE RED CANDLE.']:
      word.includes('warning')?['READ THE FINE PRINT.','MAY CAUSE A REPLY.']:
      word.includes('flip')||word.includes('invert')?['LOOK AGAIN.','OTHER SIDE OF THE STORY.']:
      ['AMENDED IN THE MARGIN.','ACCORDING TO WHOM?','SEE REVERSE.'];
    const text=choice(prompts,hash((caption?.text??'')+target.name));
    if(caption)caption.text=text;
    else scene.nodes.push(type(text,535,820,54));
  }else{
    if(word.includes('villain')){target.inverted=true;target.rotation-=14;}
    const scar=catalog.find(m=>word.includes('villain')?m.name==='Censor Bar':/cracked screen|cracked glass/i.test(m.name));
    add(scar,x,y,Math.max(90,w*1.08),Math.max(85,h*.98),word.includes('villain')?-37:17);
    const slash=[x-w*.64,y+h*.53,x-w*.35,y+h*.1,x+w*.15,y-h*.12,x+w*.61,y-h*.55];
    scene.strokes.push(stroke('#9c2e20',16,...slash));
  }
  if(word.includes('exactly two chain')){
    let number=0;
    scene.nodes=scene.nodes.filter(n=>n.category!=='crypto-objects'||++number<=2);
  }
  if(word.includes('green')||word.includes('older')){
    scene.background='#ddcfab';
    for(const n of scene.nodes){if(n.type==='asset')n.grayscale=true;else n.fill='#43392f';}
    for(const s of scene.strokes)s.color='#665a47';
  }
  return fitPrint(scene);
}
