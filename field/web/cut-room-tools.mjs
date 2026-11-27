import {materials} from './studio-kit.mjs';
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
  return {method:readMethod(scene),assets:scene.nodes.filter(n=>n.type==='asset').map(n=>n.materialAssetId)};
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
  const entrance = window(left,seam-gap,folded ? 430 : 404-rise);
  const answer = window(seam+gap,right,folded ? 545 : 653+rise);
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
  const inheritance={chair:'RESERVED',bowl:'ONE MORE PORTION',radio:'STILL ON AIR',banner:'PASS IT ON'};
  if(inheritance[motif]) nodes.push(type(inheritance[motif],alternate?350:725,alternate?810:362,28,ink,'Courier New'));
  const parent=seat?.parent;
  const catalog=kit==='office'?officeMaterials:materials;
  const fragment=parent && catalog.find(m=>m.url===parent.assetUrl);
  if(fragment)nodes.push(place(fragment,alternate?334:738,alternate?720:390,192,162,alternate?-6:6));
  if (commission?.stageRumor && role==='billposter' && brief==='Give a rumor somewhere to sleep.' &&
      (site.kind==='return' || site.kind==='court')) {
    return printRumor(site,face,counter,alternate,accent,choice(papers,seed),fragment,inheritance[motif]);
  }
  const scene={version:1,width:1080,height:1080,background:choice(papers,seed),nodes,strokes};
  methodsByScene.set(scene,move);
  return stagePrint(scene,site,alternate?'reply':'span');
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

// Reuse the native room's published instruction and kit. This edits a candidate
// after the clock reveals the rule. The draft remains available for comparison.
export function revisePrint(draft,rule,kit) {
  const scene=structuredClone(draft);
  methodsByScene.set(scene,readMethod(draft));
  const catalog=kit==='office'?officeMaterials:materials;
  const nodes=scene.nodes;
  const focal=nodes.find(n=>n.type==='asset'&&n.category==='memes')??nodes.find(n=>n.type==='asset');
  if(!focal)return scene;
  function add(find,w=225,h=170){
    const asset=catalog.find(find);
    if(asset)nodes.push(place(asset,Math.min(885,focal.x+92),Math.min(895,focal.y+83),w,h,-5));
    return asset;
  }
  const word=String(rule).toLowerCase();
  if(word.includes('exactly two chain')){
    scene.nodes=nodes.filter(n=>n.category!=='crypto-objects');
    const organs=catalog.filter(m=>m.category==='crypto-objects').slice(0,2);
    organs.forEach((asset,i)=>scene.nodes.push(place(asset,372+i*325,710-i*140,192,175)));
  }else if(word.includes('exactly one chart')){
    scene.nodes=nodes.filter(n=>!(/chart/i.test(n.name??'')));
    const chart=catalog.find(m=>/chart/i.test(m.name));
    if(chart)scene.nodes.push(place(chart,560,522,260,210));
  }else if(word.includes('flip'))focal.scaleX=-(focal.scaleX??1);
  else if(word.includes('invert'))focal.inverted=true;
  else if(word.includes('green')||word.includes('older')){
    scene.background='#ddcfab';
    for(const n of nodes){if(n.type==='asset')n.grayscale=true;else n.fill='#43392f';}
    for(const s of scene.strokes)s.color='#665a47';
  }else if(word.includes('face organ'))add(m=>m.category==='face-organs');
  else if(word.includes('office object'))add(m=>m.category==='office-objects');
  else if(word.includes('error popup'))add(m=>/error popup/i.test(m.name),320,250);
  else if(word.includes('censor')){
    nodes.push(type('██████',focal.x,focal.y,65,word.includes('red')?'#a53424':ink));
  }else if(word.includes('warning')){
    nodes.push(type(word.includes('medical')?'SIDE EFFECTS MAY INCLUDE':'WARNING',520,115,52,'#a53424','Courier New'));
  }else if(word.includes('caption graft'))add(m=>m.url.includes('/caption_grafts/'),490,132);
  else if(word.includes('chart')){
    if(!add(m=>/chart/i.test(m.name),350,235))nodes.push(type('THE CHART DID IT',580,660,47));
  }else{
    // The field's authored seam rule is available in a bench rehearsal as well.
    const x=Math.round(focal.x),y=Math.round(focal.y+45);
    scene.strokes.push(stroke('#853925',12,x-112,y+14,x-40,y-12,x+15,y+7,x+98,y-16));
    focal.rotation+=8;
  }
  return scene;
}
