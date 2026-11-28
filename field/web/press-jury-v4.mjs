// Grade the work between two anonymous impressions of the same assigned scene.
import {edition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {decodeRecipe} from './original-press-v2.mjs';
import {inks,papers} from './original-kit-v2.mjs';

const bounded=n=>Math.max(-1,Math.min(1,n));
const center=l=>[l.x+l.width/2,l.y+(l.kind==='text'?l.size:l.height)/2];
const delta=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const unit=v=>{const length=Math.hypot(...v);return length?[v[0]/length,v[1]/length]:[0,0];};
const mean=xs=>xs.length?xs.reduce((s,v)=>s+v,0)/xs.length:0;
const fields=['asset','x','y','width','height','flip','ink','crop'];
const sameCut=(a,b)=>fields.every(k=>a[k]===b[k]);
const visibleDistance=(a,b)=>Math.hypot(Math.max(a.x-b.x-b.width,b.x-a.x-a.width,0),
  Math.max(a.y-b.y-b.height,b.y-a.y-a.height,0));
const colours=Object.fromEntries([...inks,...papers].map(hex=>{
  const [r,g,b]=hex.slice(1).match(/../g).map(c=>parseInt(c,16)/255);
  const linear=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  return [hex,{light:.2126*linear(r)+.7152*linear(g)+.0722*linear(b),warm:r-b}];
}));

function familyAxis(site){
  const {route,anchors,slots}=site.geometry;
  let a,b;
  if(site.kind==='slots'){
    const middle=s=>[(s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2];
    a=middle(slots[0]);b=middle(slots.at(-1));
  }else if(site.kind==='return'){
    const bar=slots[0];
    a=bar.a;b=bar.b;
  }else{
    [a,b]=anchors;
    if(!a||!b){a=route[0];b=route.at(-1);}
  }
  return unit(delta(b,a));
}
function physicalTarget(mark,subjects){
  const rank=s=>visibleDistance(mark,s)+.08*Math.hypot(...delta(center(mark),center(s)));
  return rank(subjects[0])<=rank(subjects[1])?0:1;
}
function impression(page){
  const figures=page.layers.filter(l=>l.kind==='cut'&&l.asset>=17);
  const first=figures[0],second=figures.find(l=>l.asset!==first?.asset);
  return {cuts:page.layers.filter(l=>l.kind==='cut'),type:page.layers.filter(l=>l.kind==='text'),subjects:[first,second]};
}
function editedMarks(before,after){
  const {subjects}=before,marks=new Map();
  const put=(mark,target,tip=center(mark))=>marks.set(target,{mark,target,tip});
  for(const mark of after.cuts){
    if(mark.asset>=13&&mark.asset<=16||before.cuts.some(c=>sameCut(c,mark)))continue;
    if(mark.crop){
      // Treat a reconjoined pair as a single depiction. Locate the visible
      // change in the contrasting/reversed half, not a second paper object.
      const halves=after.cuts.filter(c=>c.asset===mark.asset&&c.crop);
      if(mark!==halves.at(-1))continue;
      const original=subjects.findIndex(s=>s.asset===mark.asset);
      if(original>=0&&halves.length===2){
        const s=subjects[original],[l,r]=[...halves].sort((a,b)=>a.x-b.x);
        if(l.crop==='left'&&r.crop==='right'&&l.x===s.x&&l.width===Math.floor(s.width/2)&&
          r.x===l.x+l.width&&l.width+r.width===s.width&&[l,r].every(h=>h.y===s.y&&h.height===s.height&&h.ink===s.ink&&h.flip===s.flip))continue;
      }
      const target=original>=0?original:physicalTarget(mark,subjects);
      const changed=halves.findLast(c=>c.ink!==subjects[target].ink||c.flip!==subjects[target].flip)??mark;
      put(changed,target);
    }else{
      const target=physicalTarget(mark,subjects);
      if(visibleDistance(mark,subjects[target])>subjects[target].width*.8)continue;
      // A speech pointer needs a physically adjacent line of real lettering.
      if(mark.asset===9&&!after.type.slice(2).some(t=>t.text.trim()&&Math.abs(t.y-mark.y)<=3&&
        Math.min(Math.abs(t.x+t.width-mark.x),Math.abs(mark.x+mark.width-t.x))<=6))continue;
      put(mark,target);
    }
  }
  return [...marks.values()];
}
function typeRelationship(type,subjects){
  if(type.length<2)return 0;
  const image=unit(delta(center(subjects[1]),center(subjects[0])));
  const speech=unit(delta(center(type[1]),center(type[0])));
  return dot(image,speech);
}
function evidence(draft,final,site){
  const before=impression(draft),after=impression(final);
  if(before.subjects.some(s=>!s)||before.type.length<2||after.type.length<2)return null;
  const marks=editedMarks(before,after),axis=familyAxis(site);
  const exchanges=typeRelationship(after.type,before.subjects)-typeRelationship(before.type,before.subjects);
  const finalType=after.type[1],oldType=before.type[1];
  const typeGain=bounded(Math.log2(finalType.size/oldType.size));
  const [lead,prop]=before.subjects;
  // The orientation engraved in each block is visible on every paper.
  // A narrow room can put a caption above the figure; that alone does not
  // turn the face away or make its owner a better recipient of an edit.
  const leadPose=lead.flip?-1:1,propPose=prop.flip?-1:1;
  const opposing=(propPose-leadPose)/2,parallel=(leadPose+propPose)/2;
  const mass=(lead.width*lead.height-prop.width*prop.height)/Math.max(lead.width*lead.height,prop.width*prop.height);
  const leadInk=colours[inks[lead.ink]],paper=colours[papers[draft.paper]];
  const inkOnStock=bounded((leadInk.warm-paper.warm)*3);
  // On a tinted stock the physically larger figure can still read lighter.
  // The public notice and speech editor see different properties of the ink:
  // hue against paper, and the two figures' actual printed optical weights.
  const opticalMass=s=>s.width*s.height*Math.log((paper.light+.05)/(colours[inks[s.ink]].light+.05));
  const opticalBalance=bounded(Math.log2(opticalMass(lead)/opticalMass(prop)));

  const readings=marks.map(({mark,target,tip})=>{
    const source=before.subjects[target],other=before.subjects[1-target],origin=center(source);
    const dx=tip[0]-origin[0],dy=tip[1]-origin[1];
    // The same nudge is a different event on a broad notice and a narrow
    // cut. Measure how far this piece of material can travel on its surface.
    const internal=visibleDistance(mark,source)===0;
    const room=(a,b)=>Math.max(a*.2,(internal?Math.abs(a-b):a+b)/2);
    const movement=[bounded(dx/room(source.width,mark.width)),bounded(dy/room(source.height,mark.height))];
    const reach=unit(delta(center(other),origin));
    const facing=movement[0]*(source.flip?-1:1);
    // An external pointer refers to its contact with the depicted surface.
    // Its long stem is not a large free shift of the figure toward the route.
    const anchor=[Math.max(source.x,Math.min(source.x+source.width,tip[0])),Math.max(source.y,Math.min(source.y+source.height,tip[1]))];
    const track=p=>Math.abs(dot(unit(delta(center(other),p)),axis));
    const beforeTrack=Math.abs(dot(reach,axis)),afterTrack=track(anchor);
    const reachable=[beforeTrack,afterTrack,...[-.5,.5].flatMap(x=>[-.5,.5].map(y=>
      track([origin[0]+x*source.width,origin[1]+y*source.height])))];
    const breadth=Math.max(.12,Math.max(...reachable)-Math.min(...reachable));
    const beforeReply=unit(delta(center(oldType),origin)),afterReply=unit(delta(center(finalType),origin));
    const routeGain=bounded((afterTrack-beforeTrack)/breadth);
    const dialogueGain=bounded(dot(movement,afterReply)-dot(movement,beforeReply));
    const ink=colours[inks[mark.ink]],under=colours[inks[source.ink]];
    const tone=bounded((ink.warm-under.warm)/.8);
    const contrast=bounded(Math.log2((under.light+.05)/(ink.light+.05)));
    const distance=before.subjects.map(s=>visibleDistance(mark,s)/s.width);
    // A treatment carries the address of the plate it actually touches. A
    // free caption between the plates is divided by proximity to both edges.
    const sum=distance[0]+distance[1];
    const focus=sum?(distance[0]-distance[1])/sum:(target===0?-1:1);
    return {focus,facing,tone,contrast,routeGain,dialogueGain};
  });
  const avg=k=>mean(readings.map(r=>r[k]));
  const focus=avg('focus');
  // Compare the visible intervention's address with the work afforded by
  // this specific draft. A broad treatment of both figures can answer a
  // shared problem, and can dilute a correction that belongs on one side.
  const match=desired=>{
    if(!marks.length)return 0;
    const aim=bounded(desired),fit=x=>1-Math.abs(x-aim);
    const available=[-1,0,1].map(fit),typical=mean(available),actual=fit(focus);
    const attainable=actual>=typical?Math.max(...available)-typical:typical-Math.min(...available);
    return attainable?bounded((actual-typical)/attainable):0;
  };
  return {
    // A mismatched impression makes a target for a scrawl. Parallel cuts
    // carry the eye from one panel to the next; opposing cuts put the join
    // between them. The poster looks for separation from the stock. The
    // captionist can hand the closing line to the figure turned back into
    // the exchange. No dealt vocabulary contributes to these addresses.
    charge:match(opposing-.20*mass),
    splice:match(parallel+.24*opposing),
    notice:match(inkOnStock+.18*mass),
    answer:match(opticalBalance+.24*(leadPose-propPose)),
    facing:avg('facing'),tone:avg('tone'),contrast:avg('contrast'),
    routeGain:avg('routeGain'),dialogueGain:avg('dialogueGain'),exchange:bounded(exchanges),typeGain
  };
}
function grade(role,f){
  if(!f)return 0;
  let value;
  switch(role){
    case 'vandal':value=.56*f.charge-.25*f.facing+.19*f.tone;break;
    case 'splicer':value=.52*f.splice+.28*f.routeGain+.20*f.exchange;break;
    case 'billposter':value=.52*f.notice+.26*f.contrast+.22*f.typeGain;break;
    case 'captionist':value=.51*f.answer+.29*f.dialogueGain+.20*f.exchange;break;
    default:throw Error('Unknown print juror');
  }
  // Grades are signed. A small or harmful intervention can lose to the
  // untouched impression. Precision stops below one page coordinate.
  return Math.round(240*value);
}
export function revisionGrade(role,draftPage,finalPage,site){
  return grade(role,evidence(draftPage,finalPage,site));
}
const compare=(a,b)=>b.points-a.points||b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze;
export function originalResult(round,guestRanking=[]){
  const impressions=round.entries.map(e=>({seat:e.seat,role:e.role,
    f:evidence(decodeRecipe(e.draft),decodeRecipe(e.recipe),printSite(edition(e.editionId,2)))}));
  const rows=new Map(impressions.map(e=>[e.seat,{seat:e.seat,points:0,gold:0,silver:0,bronze:0}]));
  const votes=impressions.map(j=>{
    const peers=impressions.filter(e=>e.seat!==j.seat).map(e=>({seat:e.seat,grade:grade(j.role,e.f)}));
    peers.sort((a,b)=>b.grade-a.grade||a.seat.localeCompare(b.seat));
    return {seat:j.seat,picks:peers.map(p=>p.seat)};
  });
  if(guestRanking.length){
    if(guestRanking.length!==3||new Set(guestRanking).size!==3||guestRanking.some(s=>!rows.has(s)))throw Error('Choose three different anonymous prints');
    votes.push({seat:'guest',picks:[...guestRanking]});
  }
  for(const {picks} of votes)picks.forEach((s,i)=>{
    const r=rows.get(s);r.points+=3-i;r[['gold','silver','bronze'][i]]++;
  });
  const ranking=[...rows.values()].sort((a,b)=>compare(a,b)||a.seat.localeCompare(b.seat));
  return {votes,ranking,winners:ranking.filter(r=>compare(r,ranking[0])===0).map(r=>r.seat)};
}
