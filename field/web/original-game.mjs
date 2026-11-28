import {archivedEdition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {encodeRecipe,decodeRecipe} from './original-press.mjs';

export const originalRoles=['vandal','splicer','billposter','captionist'];
export const originalRules=['Make the chart the villain.','Every print must show a visible seam.','Flip one face horizontally.','Add one caption graft.'];
const motifCut={chair:2,bowl:3,radio:4,banner:11};
const sourceForms={return:13,court:14,slots:15,line:16};
const briefs=[
  ['Give a rumor somewhere to sleep.',10,[
    ['SINGLE BED','SLEEPS SIX SOURCES'],['CHECKOUT AT NOON','THE STORY CHECKED OUT FIRST'],
    ['ROOMMATE WANTED','ALREADY LIVES RENT FREE'],['GOT A SOURCE?','YES. IT NEEDED A NAP.']]],
  ['Leave a place at the table for a missing regular.',2,[
    ['TABLE FOR TWO','THE BILL CAME ALONE'],['FIRST SITTING','SECOND THOUGHTS'],
    ['THIS SEAT IS TAKEN','BY SOMEONE WHO LEFT'],['ANYONE SITTING HERE?','ONLY THE RESERVATION.']]],
  ['Broadcast an apology to the empty seats.',4,[
    ['LIVE FROM THE VOID','GREAT CROWD TONIGHT'],['ON AIR','OFF BY ONE LISTENER'],
    ['SORRY WE MISSED YOU','YOUR SILENCE IS ON HOLD'],['WHO IS THIS FOR?','OUR REMAINING MICROPHONE.']]],
  ['Repair an object so its last owner would recognize it.',12,[
    ['GOOD AS NEW','SAME OLD DENT'],['BEFORE / AFTER','THE SCRATCH MADE THE CUT'],
    ['REPAIR RECEIPT','LEFT THE GOOD SCARS IN'],['HOW CAN I TELL?','IT STILL LEANS YOUR WAY.']]],
  ['Correct the official version with one small edit.',5,[
    ['THE LINE ALWAYS WENT UP','WE TURNED THE PAPER'],['FIRST DRAFT','HISTORY NEEDS A SECOND TAKE'],
    ['OFFICIAL CORRECTION','PLEASE RETURN OUR LAST FACT'],['IS THIS VERIFIED?','ONLY THE STAMP.']]],
  ['Turn a hand-me-down into a public notice.',11,[
    ['FREE TO A GOOD HOME','THE SIGN WANTS REFERENCES'],['USED ONCE','PASSED DOWN TWICE'],
    ['FOUND IN THE POCKET','ONE PREVIOUS OPINION'],['WHOSE IS THIS NOW?','CHECK THE OLD CREASE.']]]
];
export const originalBriefs=briefs.map(b=>b[0]);
const roleFinal={
  vandal:['THE AXIS OWES ME','SCRATCH THAT.','TURN IT ON ITS HEAD','UNOFFICIAL VERSION'],
  splicer:['RUN THE TAPE BACK','MIND THE SPLICE','THE REVERSE ANGLE','CUT TO THE REPLY'],
  billposter:['TERMS HAVE CHANGED','PASTED AT THE JOIN','BACK OF THE NOTICE','AMENDED IN PUBLIC'],
  captionist:['THE CLERK DENIES IT','BOTH SIDES AGREE?','WHICH WAY IS UP?','SMALL PRINT SPEAKS']
};
const verbs={
  vandal:['Deface the face on the price chart','Scar the join with a pencil mark','Reverse the face and give it horns','Scrawl a correction'],
  splicer:['Cut the chart and reverse its right-hand panel','Splice two film frames at the join','Cut to a reversed frame','Make the reply a second frame'],
  billposter:['Paste a torn correction across the chart','Paste two edges across the join','Turn the notice over and paste it down','Overpaste a correction slip'],
  captionist:['Give the exchange clerk a new line','Let two captions answer across the seam','Reverse the speaker and question it','Give the original speaker a reply']
};
function hash(value){
  let n=2166136261;
  for(const ch of String(value)){n=Math.imul(n^ch.charCodeAt(0),16777619);}
  n=Math.imul(n^(n>>>16),0x21f0aaad);
  return (n^(n>>>15))>>>0;
}
const number=(s,key,n)=>hash(s+'|'+key)%n;
const cut=(asset,x,y,width,height,ink,flip=false)=>({kind:'cut',asset,x,y,width,height,ink,flip});
function type(text,x,y,maxWidth,size,ink,align='left'){
  size=Math.max(7,Math.min(size,Math.floor(maxWidth/(text.length*.64))));
  const width=Math.max(1,Math.min(maxWidth,Math.round(size*.64*text.length)));
  return {kind:'text',ink,text,x:align==='right'?x+maxWidth-width:x,y,width,size};
}
function carry(role,motif,subject,seed){
  if(!Object.hasOwn(motifCut,motif))return false;
  // A resident can decline the communal object even if it suits the brief.
  const affinity={billposter:'banner',splicer:'radio',captionist:'chair',vandal:'bowl'}[role];
  const fit=motif===affinity?66:motifCut[motif]===subject?42:18;
  return number(seed,role+'/inherit',100)<fit;
}
function candidate(role,index,room,brief,motif,seed,lane){
  const theme=brief[2][index],k=room.kind,subject=brief[1],local=seed+'/'+lane;
  const ink=1+number(local,'ink',4), paper=number(local,'stock',4);
  const opposite=room.reverse !== (lane===1);
  const fold=Math.round(24*(room.split-.5));
  const slope=Math.round(5*Math.max(-1,Math.min(1,room.tilt)));
  const offset=number(local,'offset',12)+fold, strong=80+number(local,'weight',31);
  const slot=(side,dx,w)=>Math.max(10,Math.min(230-w,side?230-w-dx:10+dx));
  const actorWidth=k==='court'?83+fold:strong;
  const heroX=slot(opposite,k==='court'?3:offset+11,actorWidth);
  const replyWidth=k==='slots'?61:48+number(local,'reply-weight',30);
  const replyX=slot(!opposite,k==='return'?offset+5:4,replyWidth);
  const hero=cut(1,heroX,52+slope+number(local,'height',8),actorWidth,actorWidth,ink,number(local,role+'/look',2)===0);
  const partner=cut(subject,replyX,(k==='court'?78:93)-slope,replyWidth,replyWidth,0,number(local,role+'/reply',2)===0);
  const guide=cut(sourceForms[k]??16,15,45,210,131,3,room.reverse);
  const textA=type(theme[0],12,10,k==='court'?155:216,21,0,opposite?'right':'left');
  const textB=type(theme[1],12,200,216,17,0,k==='return'||k==='court'?'right':'left');
  const carried=carry(role,motif,subject,seed);
  const base=[guide,hero,partner,textA,textB];
  if(carried)base.splice(3,0,cut(motifCut[motif],slot(opposite,3,35),145,35,31,ink));
  return {paper,layers:base,hero,partner,carried};
}
function reading(role,recipe,subject,motif){
  // Reads only the impression's marks: no role/seat/owner metadata or candidate identifier.
  const {layers}=decodeRecipe(recipe), stamps=layers.filter(l=>l.kind==='cut'&&l.asset<=12);
  const words=layers.filter(l=>l.kind==='text');
  // Rejoined halves are one depicted chart. A frame, horn or paste is an edit to the chart.
  const chart=stamps.filter(s=>s.asset===1), ax={...chart[0]};
  ax.x=Math.min(...chart.map(s=>s.x));
  ax.width=Math.max(...chart.map(s=>s.x+s.width))-ax.x;
  const bx=stamps.find(s=>s.asset===subject)??ax;
  const spread=Math.abs(ax.x+ax.width/2-bx.x-bx.width/2);
  const mismatch=Number(ax.flip!==bx.flip);
  const common=new Set(stamps.map(s=>s.asset));
  const over=Number(stamps.some(l=>l.asset!==1&&ax.x<l.x+l.width&&l.x<ax.x+ax.width&&ax.y<l.y+l.height&&l.y<ax.y+ax.height));
  const promptEcho=common.has(subject)?7:0;
  const motifEcho=common.has(motifCut[motif])?5:0;
  const question=words.some(w=>w.text.includes('?'));
  const answerOffset=Math.abs(words[0].x-words[words.length-1].x);
  if(role==='vandal')return promptEcho+ax.width*.5+over*14+mismatch*11;
  if(role==='splicer')return promptEcho+spread*.33+mismatch*17+(common.has(7)?16:0)+answerOffset*.1;
  if(role==='billposter')return promptEcho+motifEcho+over*12+bx.width*.5+Number(ax.y>bx.y)*10+(common.has(6)?17:0);
  return promptEcho+(question?14:0)+answerOffset*.24+spread*.11+(common.has(9)?19:0)+words.at(-1).width*.09;
}
function revise(role,base,ruleIndex,seed){
  const {paper,hero,partner}=base, layers=base.layers.map(l=>({...l}));
  const actor=layers[1],x=hero.x,y=hero.y,w=hero.width;
  const focus=ruleIndex===0?actor:(number(seed,role+'/subject',2)===0?actor:layers[2]);
  const accent=1+number(seed,role+'/pencil',4);
  const stamp=(asset,left,top,width,height,flip=false)=>cut(asset,left,top,width,height,accent,flip);
  let edit;
  if(role==='vandal'){
    focus.flip=ruleIndex===2?!focus.flip:focus.flip;
    edit=stamp(8,focus.x+Math.round(focus.width*.10),focus.y+1,Math.round(focus.width*.74),Math.round(focus.height*.66));
  }else if(role==='splicer'){
    const slice=Math.max(32,Math.round(w*.54));
    actor.width=slice;actor.height=w;actor.crop='left';actor.flip=false;
    const right=Math.min(240-slice,x+slice-4);
    edit=stamp(1,right,y+3,slice,w,true);edit.crop='left';
    layers.splice(1,0,stamp(7,x+3,y+3,w,w));
  }else if(role==='billposter'){
    if(ruleIndex===2)focus.flip=!focus.flip;
    edit=stamp(6,focus.x+Math.round(focus.width*.06),focus.y+Math.round(focus.height*.30),Math.round(focus.width*.84),Math.round(focus.height*.49));
  }else{
    if(ruleIndex===2)focus.flip=!focus.flip;
    const left=Math.max(8,Math.min(184,(partner.x>x?x+w-20:x-28)));
    edit=stamp(9,left,Math.min(128,y+Math.round(w*.58)),44,37,partner.x<x);
  }
  layers.splice(layers.findIndex(l=>l.kind==='text'),0,edit);
  // Set the revised line after the cut, below the image register. The initial punchline stays available.
  layers.push(type(roleFinal[role][ruleIndex],12,177,216,10,accent,hero.x>100?'right':'left'));
  return encodeRecipe({paper,layers});
}
export function originalRound({seed=1,brief=originalBriefs[0],rule=originalRules[0],motif='bowl',editionIds=[1,2,3,4]}={}){
  const briefIndex=originalBriefs.indexOf(brief), ruleIndex=originalRules.indexOf(rule);
  if(briefIndex<0||ruleIndex<0||!(motif===null||Object.hasOwn(motifCut,motif)))throw Error('Unknown original-kit brief, rule or motif');
  if(!Number.isSafeInteger(seed)||!Array.isArray(editionIds)||editionIds.length!==4||editionIds.some(n=>!Number.isInteger(n)||n<1||n>4000))throw Error('Invalid field seed or seats');
  if(editionIds.some((id,index)=>(id-1)%4!==index))throw Error('Edition and resident do not match');
  const theme=briefs[briefIndex];
  const salt=[seed,brief,rule,motif].join('|');
  const seats=['A','B','C','D'];
  for(let i=3;i>0;i--){
    const j=number(salt,'seat'+i,i+1);
    [seats[i],seats[j]]=[seats[j],seats[i]];
  }
  const entries=originalRoles.map((role,i)=>{
    const room=printSite(archivedEdition(editionIds[i]));
    const pair=[0,1].map(lane=>candidate(role,i,room,theme,motif,salt,lane));
    const candidates=pair.map(encodeRecipe),scores=candidates.map(d=>reading(role,d,theme[1],motif));
    const selected=scores[0]===scores[1]?number(salt,role+'/tie',2):Number(scores[1]>scores[0]);
    const recipe=revise(role,pair[selected],ruleIndex,salt);
    return {seat:seats[i],role,editionId:editionIds[i],draft:candidates[selected],otherDraft:candidates[1-selected],recipe,
      selected,scores,method:room.label,carried:pair[selected].carried,revision:verbs[role][ruleIndex]};
  });
  return {seed,brief,rule,motif,editionIds:[...editionIds],entries:entries.sort((a,b)=>a.seat.localeCompare(b.seat))};
}
export function originalResult(round,guestRanking=[]){
  const entries=round.entries,theme=briefs[originalBriefs.indexOf(round.brief)];
  const rows=new Map(entries.map(e=>[e.seat,{seat:e.seat,points:0,gold:0,silver:0,bronze:0}]));
  const votes=entries.map(e=>{
    const peers=entries.filter(other=>other.seat!==e.seat);
    const score=other=>reading(e.role,other.recipe,theme[1],round.motif);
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
