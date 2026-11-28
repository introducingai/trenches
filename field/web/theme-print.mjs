// The press has a 240-unit page and the fixed geometry/ink vocabulary of relief recipe 2.
import {edition} from './edition.mjs';
import {printSite} from './print-room.mjs';
import {encodeRecipe,decodeRecipe} from './original-press-v2.mjs';

const fit=(x,min,max)=>Math.max(min,Math.min(max,x));
const px=Math.round;
const cut=(asset,x,y,width,height,ink=0,flip=false)=>({kind:'cut',asset,x:px(x),y:px(y),width:px(width),height:px(height),ink,flip});
const center=b=>[b.x+b.width/2,b.y+b.height/2];

export function themeRoom(editionId){
  if(!Number.isInteger(editionId)||editionId<1||editionId>4000)throw Error('Choose a founding edition between 1 and 4000');
  const room=edition(editionId,2),site=printSite(room);
  return {editionId,family:room.form,...site};
}

function printCentres(site,template,variant){
  const {spread,drop}=template.rooms[site.kind];
  const [first,last]=site.geometry.anchors;
  const route=site.geometry.route,bend=route[Math.floor(route.length/2)];
  const dx=last[0]-first[0],dy=last[1]-first[1],span=Math.hypot(dx,dy)||1;
  const height=fit(dy/span,-1,1),direction=dx===0?(site.reverse?-1:1):Math.sign(dx);
  const leftFirst=variant?direction<0:direction>0;
  const rise=fit(height*21+site.tilt*5+drop,-25,25);
  const gap=fit(47+Math.abs(dx/span)*10+10*(site.split-.5)+spread,33,72);
  const cx=120+fit(((first[0]+last[0])/2-.5)*25,-9,9);
  const cy=92+fit((bend[1]-.5)*18,-6,6);
  const actorX=cx+(leftFirst?-gap:gap),propX=cx+(leftFirst?gap:-gap);
  // The notice gives most of the sheet to its source. The strip compresses the
  // originals toward its outside panels to leave space for the third impression.
  switch(template.layout){
    case 'panels': {
      const panels=template.rooms[site.kind].panels;
      if(!Array.isArray(panels)||panels.length!==2)throw Error('An authored room needs two print panels');
      const [l,r]=panels;
      for(const p of panels)if(![p.x,p.y,p.width,p.height].every(Number.isInteger)||
        p.width<22||p.height<22||p.x<3||p.y<38||p.x+p.width>237||p.y+p.height>147)
        throw Error('Authored panel outside the illustration area');
      if(l.x<r.x+r.width&&r.x<l.x+l.width&&l.y<r.y+r.height&&r.y<l.y+l.height)
        throw Error('Authored panels overlap');
      return panels.map((p,i)=>{
        const size=px(Math.min(p.width,p.height)*.82),anchor=i?last:first;
        const ax=fit(.5+(anchor[0]-.5)*1.8+spread/52,0,1);
        const ay=fit(.5+(anchor[1]-.5)*1.8+drop/40,0,1);
        return [p.x+size/2+(p.width-size)*(variant?1-ax:ax),p.y+size/2+(p.height-size)*ay,size];
      });
    }
    case 'notice':return [[actorX,cy-rise*.35,82],[propX,cy+rise*.55+9,46]];
    case 'strip':return [[leftFirst?cx-72:cx+72,cy-rise*.52,53],[leftFirst?cx+72:cx-72,cy+rise*.52,54]];
    case 'exchange':return [[actorX,cy-rise*.67,65],[propX,cy+rise*.67,65]];
    default:throw Error('Unknown template layout');
  }
}

function figure(asset,station,ink,flip){
  const [cx,cy,size]=station;
  return cut(asset,fit(cx-size/2,5,235-size),fit(cy-size/2,38,147-size),size,size,ink,flip);
}

function typeLine(text,y,maxSize,{left=9,right=231,align='left',at,ink=0}={}){
  const space=right-left;
  const size=Math.min(maxSize,Math.floor(space/(text.length*.57)));
  if(size<7)throw Error('Lettering exceeds the space reserved by its template');
  const width=Math.min(space,Math.max(5,px(size*.59*text.length)));
  const x=at!==undefined?px(fit(at-width/2,left,right-width)):align==='left'?left:align==='right'?right-width:px((left+right-width)/2);
  return {kind:'text',text,x,y,width,size,ink};
}

function mounted(block,anchor,source,relative,ink,shift=0){
  // Coordinates on each tagged plate follow the plate when it faces the other way.
  const [nx,ny]=anchor;
  const [cx,cy]=[source.x+source.width*(source.flip?100-nx:nx)/100,source.y+source.height*ny/100];
  const w=Math.max(11,px(source.width*relative)),h=Math.max(11,px(source.height*relative*.75));
  return cut(block,fit(cx-w/2+shift,2,238-w),fit(cy-h/2,40,146-h),w,h,ink,source.flip);
}

function splitCut(source,accent){
  const originalWidth=source.width,left=Math.floor(originalWidth/2);
  const echo={...source,x:source.x+left+1,width:originalWidth-left-1,crop:'right',flip:!source.flip,ink:accent};
  source.width=left;source.crop='left';
  return echo;
}

function workingMark(tool,source,block,accent,index){
  switch(tool.operation){
    case 'splice':return splitCut(source,accent);
    case 'mark':return mounted(tool.block,block.anchors.head,source,.68,accent,index*2);
    case 'paste':return mounted(tool.block,block.anchors.hand,source,.70,accent,index*2);
    case 'voice':return mounted(tool.block,block.anchors.speech,source,.47,accent,index*2);
    default:throw Error('Unknown tool operation');
  }
}

export function composeThemePrint({scene,template,kit,site,variant=0,ink=1,paper=0,tool,endingIndex=0,rule}){
  const stations=printCentres(site,template,variant),[a,b]=stations;
  const facing=a[0]>b[0];
  const actor=figure(scene.actor,a,ink,facing),prop=figure(scene.prop,b,0,!facing);
  const actors={actor,prop},accent=1+ink%4;
  const effects=tool?(rule?.effects??[]):[];
  for(const e of effects)if(e.op==='transform')actors[e.target].flip=!actors[e.target].flip;
  const art=[actor,prop];
  // The studio docket is removable material, so a prohibition can leave a
  // visible absence on paper. A retelling strip carries one extra impression.
  if(kit.blocks.some(b=>b.id===5))art.push(cut(5,209,210,21,21,0));
  if(template.layout==='strip'){
    // Between the two outside originals, exchange a half of each figure.
    // Both windows together form the third (impossible) intermediate subject.
    const y=65+px(site.tilt*7);
    art.push({...cut(scene.actor,99,y,20,45,ink,facing),crop:'left'},
      {...cut(scene.prop,121,y+2,20,45,0,!facing),crop:'right'});
  }

  const steps=tool?(tool.steps??[tool]):[];
  const blockById=new Map(kit.blocks.map(b=>[b.id,b]));
  let surface={...actor},speaker;
  for(const [n,step] of steps.entries()){
    const targets=step.target==='both'?[actor,prop]:[actors[step.target]];
    if(n===0)surface={...targets[0]};
    if(step.operation==='voice')speaker={...targets[0]};
    for(const source of targets)art.push(workingMark(step,source,blockById.get(source.asset),accent,endingIndex));
  }
  const banned=new Set(effects.filter(e=>e.op==='forbid').map(e=>e.value));
  for(const e of effects){
    if(e.target==='block'&&(e.op==='add'||e.op==='require')){
      const anchor=blockById.get(surface.asset).anchors.hand;
      // 'Require' may reuse a stamp. 'Add' always prints fresh ink. Keep this
      // required mark above the working layers, where it can actually be seen.
      if(e.op==='add'||!art.some(s=>s.asset===e.value))art.push(mounted(e.value,anchor,surface,.48,0,-4));
    }
  }
  const layout=template.layout;
  // Notice presents its illustrated letterhead before the notice itself; the
  // comic reads from an opening on the left down to its final right edge.
  const setup=typeLine(scene.setup,layout==='notice'?108:8,layout==='notice'?25:19,
    {right:layout==='strip'?210:231,align:layout==='notice'?'center':'left'});
  const closing=typeLine(tool?scene.endings[endingIndex]:scene.draft,layout==='strip'?170:173,layout==='notice'?22:23,
    {left:layout==='strip'?28:9,align:layout==='notice'?'center':layout==='strip'?'right':facing?'left':'right',ink});
  const letters=[setup,closing];
  if(speaker&&scene.voices?.length){
    const voice=scene.voices[endingIndex%scene.voices.length];
    letters.push(typeLine(voice,148,15,{at:center(speaker)[0],ink:accent}));
  }
  for(const e of effects)if(e.target==='caption')
    letters.push(typeLine(e.value,210,13,{right:203,align:layout==='strip'?'center':'left'}));
  const illustration=art.filter(s=>!banned.has(s.asset)).map(layer=>
    layout==='notice'&&layer.y<200?{...layer,y:px(8+(layer.y-38)*.86),height:Math.max(1,px(layer.height*.86))}:layer);
  const recipe=encodeRecipe({paper,layers:[...illustration,...letters]});
  return recipe;
}

// Verify the instruction against the actual decoded paper, after tool execution.
// This check is also callable by author/replay audits independently of composition.
export function validateThemeEffects(rule,scene,draft,recipe){
  const layers=decodeRecipe(recipe).layers,before=decodeRecipe(draft).layers;
  for(const key of ['actor','prop'])if(!layers.some(l=>l.kind==='cut'&&l.asset===scene[key]))throw Error('Revision removed a dealt figure');
  for(const e of rule.effects){
    if(e.target==='block'){
      const count=ls=>ls.filter(l=>l.kind==='cut'&&l.asset===e.value).length;
      if(e.op==='forbid'?count(layers)!==0:e.op==='add'?count(layers)<=count(before):count(layers)===0)
        throw Error('Printed block fails the halfway instruction');
    }else if(e.target==='caption'){
      if(!layers.some(l=>l.kind==='text'&&l.text===e.value))throw Error('Missing required printed lettering');
    }else if(e.op==='transform'&&e.value==='flip'){
      const orig=before.find(l=>l.kind==='cut'&&l.asset===scene[e.target]);
      const changed=layers.find(l=>l.kind==='cut'&&l.asset===scene[e.target]);
      if(!orig||!changed||orig.flip===changed.flip)throw Error('The selected face was not reversed');
    }else throw Error('Unknown halfway instruction');
  }
  return true;
}
