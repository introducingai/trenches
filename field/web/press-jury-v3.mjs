// Resident jurors see printed marks and the anonymous room plan. The same reading
// selects an artist's draft and compares the finished impressions of their peers.
import {edition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {cuts,inks,papers} from './original-kit-v2.mjs';
import {decodeRecipe} from './original-press-v2.mjs';

const clamp=n=>Math.max(0,Math.min(1,n));
const point=l=>[l.x+l.width/2,l.y+(l.kind==='text'?l.size:l.height)/2];
const sub=(a,b)=>a.map((n,i)=>n-b[i]);
const norm=v=>Math.hypot(...v);
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const unit=v=>norm(v)>0?v.map(n=>n/norm(v)):[0,0];
const mix=(a,b,t)=>a.map((n,i)=>n+t*(b[i]-n));

function subjects(page){
  const cuts=page.layers.filter(l=>l.kind==='cut'&&l.asset>=17);
  const first=cuts[0],second=cuts.find(l=>l.asset!==first?.asset);
  if(!first||!second)return null;
  return [first,second].map(l=>{
    if(!l.crop)return l;
    // Reconstruct the two faces of a split block. Its cut edges never create
    // a third actor or artificially reduce the original actor's silhouette.
    const strips=cuts.filter(c=>c.asset===l.asset&&c.crop);
    const x=Math.min(...strips.map(c=>c.x)),y=Math.min(...strips.map(c=>c.y));
    return {...l,x,y,width:Math.max(...strips.map(c=>c.x+c.width))-x,height:Math.max(...strips.map(c=>c.y+c.height))-y};
  });
}
function routePoint(route,fraction){
  const lengths=route.slice(1).map((p,i)=>norm(sub(p,route[i])));
  let at=lengths.reduce((a,b)=>a+b,0)*fraction;
  for(const [i,d] of lengths.entries()){
    if(at<=d)return mix(route[i],route[i+1],d?at/d:0);
    at-=d;
  }
  return route.at(-1);
}
const frames=new WeakMap();
function localAxis(site){
  if(frames.has(site))return frames.get(site);
  const {route,anchors,slots}=site.geometry;
  let a,b;
  if(site.kind==='court'){
    [a,b]=anchors;
  }else if(site.kind==='slots'){
    a=mix(slots[0].a,slots[0].b,.5);
    b=mix(slots.at(-1).a,slots.at(-1).b,.5);
  }else if(site.kind==='return'){
    // Each mouth opens onto its own arm of the returned enclosure. The
    // crossbar identifies their two ends even after reflection or rotation.
    const start=route[0],end=route.at(-1),bar=slots[0];
    const [near,far]=norm(sub(start,bar.a))<=norm(sub(start,bar.b))?[bar.a,bar.b]:[bar.b,bar.a];
    a=mix(start,near,.5);b=mix(end,far,.5);
  }else{
    a=routePoint(route,.19);b=routePoint(route,.74);
  }
  const axis=unit(sub(b,a));
  frames.set(site,axis);
  return axis;
}
const nonContent=new Set('AN AND ARE AS AT BE BY FOR FROM HAS HOW IN IS IT ME MY NO OF ON OR THE TO WE WITH YOU YOUR'.split(' '));
const words=text=>text.toUpperCase().match(/[A-Z]+/g)??[];
const stems=s=>new Set(words(s).filter(w=>!nonContent.has(w)).map(w=>w.replace(/(ING|ED|S)$/,'')));
const shares=(a,b)=>[...a].some(w=>b.has(w));
const palette=Object.fromEntries([...inks,...papers].map(hex=>{
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
  const linear=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4;
  return [hex,{light:.2126*linear(r)+.7152*linear(g)+.0722*linear(b),warm:r-b}];
}));
function read(page,site){
  const pair=subjects(page),[setup,punch,aside]=page.layers.filter(l=>l.kind==='text');
  if(!pair||!setup||!punch)return null;
  const [hero,prop]=pair;
  // Where a real slip is printed with its pointer, follow the spoken line into
  // the punchline. Loose or duplicated type has no speaker attached to it.
  const pointer=page.layers.find(l=>l.kind==='cut'&&l.asset===9&&aside&&
    Math.abs(l.y-aside.y)<=2&&Math.min(Math.abs(l.x+l.width-aside.x),Math.abs(aside.x+aside.width-l.x))<=5);
  const spoken=pointer&&/^".+"$/.test(aside.text)?aside:setup;
  const image=sub(point(prop),point(hero)),speech=sub(point(punch),point(spoken)),axis=localAxis(site);
  // Both lanes may read in reverse. Measure orientation relative to the same
  // court openings, comb slots, turn or traverse, never their absolute span.
  const imageProjection=dot(unit(image),axis),speechProjection=dot(unit(speech),axis);
  const tracks=Math.abs(imageProjection),exchange=(1+imageProjection*speechProjection)/2;
  const starts=words(setup.text),ends=words(punch.text);
  const imageNames=stems(cuts[hero.asset-1].name+' '+cuts[prop.asset-1].name);
  const callback=Number(shares(imageNames,stems(punch.text)));
  const refrain=Number(shares(stems(setup.text),stems(punch.text)));
  const pivot=Number(/\b(BUT|NO|NOT|NEVER|ONLY|EVEN|STILL|FIRST|LAST|AGAIN|INSTEAD|EXTRA)\b|\?/.test(setup.text+' '+punch.text));
  // These are proportions inside the actual print. Repeating a block, adding
  // a speech slip or carving a larger room does not itself earn a point.
  const weight=clamp((hero.width/(hero.width+prop.width)-.43)/.30);
  const compact=clamp(.5+(starts.length-ends.length)/(2*Math.max(1,starts.length,ends.length)));
  const displayContrast=clamp(Math.log2((palette[papers[page.paper]].light+.05)/(palette[inks[punch.ink]].light+.05))/4.5);
  const warmth=clamp((palette[inks[hero.ink]].warm+.32)/.84);
  const balance=Math.min(hero.width*hero.height,prop.width*prop.height)/Math.max(hero.width*hero.height,prop.width*prop.height);
  return {tracks,exchange,weight,balance,compact,displayContrast,warmth,callback,refrain,pivot};
}
function reading(role,f){
  if(!f)return {craft:0,plan:0};
  switch(role){
    // Overstatement and a verbal reversal can sustain an especially blunt cut.
    case 'vandal':return {craft:.27*f.warmth+.41*f.pivot,plan:.32*f.weight+.24*f.tracks};
    // A return of a word and balanced visual masses can bridge a panel cut.
    case 'splicer':return {craft:.33*f.refrain+.32*f.callback,plan:.35*f.balance+.24*f.exchange};
    // A notice needs figure-ground contrast and a compact line readable at distance.
    case 'billposter':return {craft:.38*f.displayContrast+.32*f.compact,plan:.30*f.weight+.24*f.exchange};
    // A caption can let the pictured object finish its joke or deliberately echo the setup.
    case 'captionist':return {craft:.46*f.callback+.26*f.refrain+.28*f.compact,plan:.24*f.tracks};
    default:throw Error('Unknown print juror');
  }
}
export function pressScore(role,page,site){
  const {craft,plan}=reading(role,read(page,site));
  return craft+plan;
}
const comparison=(a,b)=>b.points-a.points||b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze;
export function originalResult(round,guestRanking=[]){
  const impressions=round.entries.map(e=>{
    const site=printSite(edition(e.editionId,2));
    return {seat:e.seat,role:e.role,final:read(decodeRecipe(e.recipe),site),
      draft:read(decodeRecipe(e.draft),site)};
  });
  const votes=impressions.map(juror=>{
    const peers=impressions.filter(e=>e.seat!==juror.seat).map(e=>{
      const f=reading(juror.role,e.final);
      // Compare the cut to the draft on which the artist actually worked.
      // The unchosen layout's weakness gives no free advantage to this print.
      // Relative subject mass also belongs to the worked layout: if it was
      // already printed at that scale, it is not a fresh achievement of the cut.
      const base=reading(juror.role,e.draft).plan;
      const gain=f.plan-base;
      // One unit is roughly one coordinate step on the 240-unit sheet.
      // Sub-pixel shifts and floating-point cancellation are not tie breakers.
      return {seat:e.seat,score:Math.round(240*(f.craft+gain))};
    });
    // Scores do all judging. Only equal visible grades fall back to the
    // already-anonymized paper letter; the fallback contributes no points.
    peers.sort((a,b)=>b.score-a.score||a.seat.localeCompare(b.seat));
    return {seat:juror.seat,picks:peers.map(x=>x.seat)};
  });
  const rows=new Map(impressions.map(e=>[e.seat,{seat:e.seat,points:0,gold:0,silver:0,bronze:0}]));
  if(guestRanking.length){
    if(guestRanking.length!==3||new Set(guestRanking).size!==3||guestRanking.some(s=>!rows.has(s)))throw Error('Choose three different anonymous prints');
    votes.push({seat:'guest',picks:[...guestRanking]});
  }
  for(const {picks} of votes)picks.forEach((seat,i)=>{
    const row=rows.get(seat);row.points+=3-i;row[['gold','silver','bronze'][i]]++;
  });
  const ranking=[...rows.values()].sort((a,b)=>comparison(a,b)||a.seat.localeCompare(b.seat));
  return {votes,ranking,winners:ranking.filter(r=>comparison(r,ranking[0])===0).map(r=>r.seat)};
}
