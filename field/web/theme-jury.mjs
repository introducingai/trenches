// Reference-based critics for the trial press. A juror can inspect both printed
// pages and the commission. It never receives the maker, edition, seat or option score.
import {decodeRecipe} from './original-press-v2.mjs';

const stop=new Set('a an the and or of to in on at for by is are was were be it its my me i you your we our us he his she her they their that this with'.split(' '));
const tokens=text=>(text.toLowerCase().match(/[a-z0-9]+/g)??[]);
const content=words=>words.filter(word=>!stop.has(word));
const mean=xs=>xs.length?xs.reduce((total,x)=>total+x,0)/xs.length:0;
const clamp=x=>Math.max(-1,Math.min(1,x));
const wordsText=x=>typeof x==='string'?x:(x?.text??'');
const cut=l=>l.kind==='cut';
const type=l=>l.kind==='text';
const sourcePage=p=>typeof p==='string'?decodeRecipe(p):p;
const xy=l=>[l.x+l.width/2,l.y+(l.size??l.height)/2];
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

// Count each token at most as often as either phrase contains it. Ordered
// adjacent words distinguish who acted on whom in compact, reversible lines.
function overlap(a,b){
  if(!a.length||!b.length)return 0;
  const counts=new Map();
  for(const w of b)counts.set(w,(counts.get(w)??0)+1);
  let hits=0;
  for(const w of a)if(counts.get(w)>0){hits++;counts.set(w,counts.get(w)-1);}
  return 2*hits/(a.length+b.length);
}
const pairs=ws=>ws.slice(1).map((w,i)=>ws[i]+' '+w);
function relation(a,b){
  if(!a.length||!b.length)return 0;
  if(a.length===1&&b.length===1)return Number(a[0]===b[0]);
  return .3*overlap(content(a),content(b))+.7*overlap(pairs(a),pairs(b));
}
const best=(a,refs,measure)=>Math.max(0,...refs.map(x=>measure(a,x)));
function rhetoricalShift(before,after){
  const markers=ls=>[
    ls.some(w=>['i','my','we','our','us'].includes(w)),
    ls.some(w=>['you','your','yours'].includes(w)),
    ls.some(w=>['no','never','not','none','only','last','without'].includes(w))
  ];
  const a=markers(before),b=markers(after);
  return mean(a.map((x,i)=>Number(x!==b[i])));
}
function knownWords(words,reference){
  const book=new Set(reference);
  return mean(words.map(w=>Number(book.has(w))));
}
function language(line,book){
  const ws=tokens(line),cw=content(ws);
  const fit=best(ws,book.endings,relation);
  const note=best(cw,book.clues,(a,b)=>overlap(a,content(b)));
  const anchor=overlap(cw,content(book.setup));
  const known=knownWords(cw,book.vocabulary);
  const echo=overlap(cw,content(book.draft));
  const pivot=(1-echo)*(.5*note+.3*anchor+.2*known);
  const stance=rhetoricalShift(book.setup,ws)+.5*rhetoricalShift(book.draft,ws);
  return {fit,note,anchor,pivot,stance,known};
}
const books=new WeakMap();
function sourceBook(commission){
  const {brief,scene,rule}=commission;
  let known=books.get(scene);
  if(!known){known=new Map();books.set(scene,known);}
  const key=JSON.stringify([wordsText(brief),wordsText(rule)]);
  if(known.has(key))return known.get(key);
  const endings=scene.endings.map(tokens);
  const clues=[...(scene.cues??[]),wordsText(brief),wordsText(rule)].filter(Boolean).map(tokens);
  const book={endings,clues,setup:tokens(scene.setup),draft:tokens(scene.draft),
    vocabulary:content([...tokens(scene.setup),...tokens(scene.draft),...endings.flat(),...clues.flat()])};
  const options=scene.endings.map(x=>language(x,book));
  book.options=options;
  book.average=Object.fromEntries(Object.keys(options[0]).map(k=>[k,mean(options.map(r=>r[k]))]));
  if(known.size>=64)known.delete(known.keys().next().value);
  known.set(key,book);
  return book;
}
function printedWork(before,after,scene){
  const from=before.layers.filter(cut),to=after.layers.filter(cut);
  const actor=from.find(l=>l.asset===scene.actor),prop=from.find(l=>l.asset===scene.prop);
  if(!actor||!prop)return {focus:0,contrast:0,reach:0,worked:0};
  const same=(a,b)=>['asset','x','y','width','height','crop','flip','ink'].every(k=>a[k]===b[k]);
  const changed=to.filter(l=>!from.some(s=>same(l,s)));
  if(!changed.length)return {focus:0,contrast:0,reach:0,worked:0};
  const a=xy(actor),b=xy(prop),span=Math.max(1,distance(a,b));
  const address=l=>clamp((distance(xy(l),a)-distance(xy(l),b))/span);
  const focus=mean(changed.map(address));
  const contrast=mean(changed.map(l=>Number(l.ink!==(address(l)<0?actor:prop).ink)));
  const reach=mean(changed.map(l=>Math.min(1,(l.width*l.height)/Math.max(1,actor.width*actor.height+prop.width*prop.height))));
  return {focus,contrast,reach,worked:1};
}
function interpret({draft,recipe,scene,brief,rule}){
  if(draft===recipe)return {answer:0,turn:0,voice:0,material:0};
  const before=sourcePage(draft),after=sourcePage(recipe);
  const oldType=before.layers.filter(type),newType=after.layers.filter(type);
  if(!oldType[1]||!newType[1])throw Error('A jury reading requires a setup and a closing');
  const book=sourceBook({scene,brief,rule});
  const line=newType[1].text,m=language(line,book),avg=book.average;
  const opening=relation(tokens(newType[0].text),tokens(scene.setup));
  const changed=oldType[1].text!==line;
  const art=printedWork(before,after,scene);
  // Keep the picture fixed and ask how well this voice takes up the wording
  // offered by its own scene. Comparing scores across scenes otherwise rewards
  // the one author who supplied the largest lexical contrast in a brief.
  function lineReading(literal,metrics){
    const known=metrics.known;
    const cueDelta=known*(metrics.note-avg.note),echoDelta=known*(metrics.anchor-avg.anchor);
    const cast=clamp(known*(metrics.stance-avg.stance)*2+.5*echoDelta);
    return {answer:.95*cueDelta+.7*echoDelta,
      turn:.85*known*(metrics.pivot-avg.pivot)+.42*(1-relation(tokens(literal),book.draft)),
      voice:.6*cast+.32*art.focus*cast+.2*cueDelta};
  }
  const languageMerit=lineReading(line,m);
  const references=scene.endings.map((e,i)=>lineReading(e,book.options[i]));
  // This absolute check still sees a reversed, unrelated or unreadable line.
  const response=opening*.22+m.fit*.50+m.known*.28;
  const material=clamp(art.worked*(.30+.46*art.contrast+.24*art.reach)-.10);
  return {response,changed,languageMerit,references,material};
}
// Alternatives recur during the maker's decision, the four ballots and the
// local replay. Cache only decoded readings and key them by the exact evidence.
const impressions=new WeakMap();
function readEdit(input){
  if(typeof input.draft!=='string'||typeof input.recipe!=='string')return interpret(input);
  let entries=impressions.get(input.scene);
  if(!entries){entries=new Map();impressions.set(input.scene,entries);}
  const key=JSON.stringify([input.draft,input.recipe,wordsText(input.brief),wordsText(input.rule)]);
  if(entries.has(key))return entries.get(key);
  const reading=interpret(input);
  if(entries.size>=64)entries.delete(entries.keys().next().value);
  entries.set(key,reading);
  return reading;
}
function weigh(profile,reading){
  if(!reading.languageMerit)return 0;
  const w=profile.weights;
  const space=w.answer+w.turn+w.voice;
  const critic=x=>space?(w.answer*x.answer+w.turn*x.turn+w.voice*x.voice)/space:0;
  const merit=critic(reading.languageMerit),possible=reading.references.map(critic);
  const top=Math.max(...possible),bottom=Math.min(...possible);
  // Regret is measured in this critic's own available range; the 0.08 floor
  // prevents undetectably small wording differences becoming a full penalty.
  const loss=Math.max(0,top-merit)/Math.max(.08,top-bottom);
  const words=reading.changed?(reading.response-.45)-.32*Math.min(1.5,loss):0;
  return Math.round(100*(words*space+reading.material*w.material)/(space+w.material))||0;
}
export function themeGrade(profile,pages){return weigh(profile,readEdit(pages));}
export function themeGrades(profiles,pages){
  const reading=readEdit(pages);
  return profiles.map(profile=>weigh(profile,reading));
}
function relativeReading(actual,shelf){
  return actual.map((g,j)=>{
    const grades=shelf.map(row=>row[j]),lo=Math.min(...grades),hi=Math.max(...grades);
    // Two equally effective choices can still differ in their independent
    // reading of this finished impression. Keep that secondary reading small.
    return Math.round(100*((g-(hi+lo)/2)/Math.max(4,hi-lo))+.08*g)||0;
  });
}
export function themeOfferGrades(profiles,context,recipes){
  const shelf=recipes.map(recipe=>themeGrades(profiles,{...context,recipe}));
  return shelf.map(row=>relativeReading(row,shelf));
}
const compare=(a,b)=>b.points-a.points||b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze;
export function themeBallot(entries,profiles,context,guestPicks=[]){
  if(entries.length!==4||profiles.length!==4||new Set(entries.map(e=>e.seat)).size!==4)throw Error('Four distinct seats and four critics required');
  // The available actions are rebuilt from the immutable theme and this opening.
  // Compare how this actual paper uses its own opportunity. Only the bytes of
  // the other prints participate; the resident's labels and choice scores do not.
  const scores=entries.map(e=>{
    const input={draft:e.draft,scene:e.scene,brief:context.brief,rule:context.rule};
    const shelf=e.halfway.alternatives.map(a=>themeGrades(profiles,{...input,recipe:a.recipe}));
    const actual=themeGrades(profiles,{...input,recipe:e.recipe});
    return relativeReading(actual,shelf);
  });
  const rows=new Map(entries.map(e=>[e.seat,{seat:e.seat,points:0,gold:0,silver:0,bronze:0}]));
  const votes=entries.map((e,i)=>{
    const peers=entries.map((p,j)=>({seat:p.seat,score:scores[j][i]})).filter(p=>p.seat!==e.seat);
    peers.sort((a,b)=>b.score-a.score||a.seat.localeCompare(b.seat));
    const groups=[];
    for(const peer of peers){
      const last=groups.at(-1);
      if(last&&last.score===peer.score)last.seats.push(peer.seat);
      else groups.push({score:peer.score,seats:[peer.seat]});
    }
    return {seat:e.seat,picks:peers.map(v=>v.seat),groups:groups.map(group=>group.seats)};

  });
  if(guestPicks.length){
    if(guestPicks.length!==3||new Set(guestPicks).size!==3||guestPicks.some(seat=>!rows.has(seat)))throw Error('Rank three different papers');
    votes.push({seat:'guest',picks:[...guestPicks]});
  }
  // A split preference shares the medal across tied papers. Integer sixths
  // prevent accumulation order from breaking a three-way tie at settlement.
  const medals=['gold','silver','bronze'];
  for(const vote of votes){
    let place=0;
    for(const group of vote.groups??vote.picks.map(seat=>[seat])){
      const share=6/group.length;
      for(const seat of group){
        const row=rows.get(seat);
        for(let k=place;k<place+group.length;k++){row.points+=(3-k)*share;row[medals[k]]+=share;}
      }
      place+=group.length;
    }
  }
  for(const row of rows.values())for(const k of ['points',...medals])row[k]/=6;
  const ranking=[...rows.values()].sort((a,b)=>compare(a,b)||a.seat.localeCompare(b.seat));
  return {votes,ranking,winners:ranking.filter(row=>compare(row,ranking[0])===0).map(r=>r.seat)};
}
