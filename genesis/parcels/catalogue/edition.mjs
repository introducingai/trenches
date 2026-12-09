import {pigmentForEdition} from './edition-pigments.mjs';
import {kenanGroups,kenanSource,kenanUnits} from './kenan-study.mjs';
import {sourceTrace} from './source.mjs';

export const cast = [
  {slot:'graft',name:'Vandal',tool:'Printer',image:'/characters-v1.jpg'},
  {slot:'lobo',name:'Splicer',tool:'Splice jig',image:'/splicer.svg'},
  {slot:'avo',name:'Billposter',tool:'Paste brush',image:'/billposter.svg'},
  {slot:'console',name:'Captionist',tool:'Type case',image:'/characters-c2.jpg'}
];
const beds=[
  ['Chalk',[.84,.78,.66]],['Ironstone',[.70,.49,.37]],
  ['Grey marl',[.62,.65,.62]],['Ochre shale',[.78,.65,.43]]
];
const studies = [
  {
    form: 'Folded traverse', site: 'Dun-sur-Meuse', kind: 'Military cartography',
    url: sourceTrace.catalogueUrl,
    observation: 'A hand-traced crop of the 6 October 1918 map preserves the repeated serrations of the marked line.',
    translation: 'An edition selects a span of the traced line, then scales, turns and reflects it across a stone slab.'
  },
  {
    form: 'Sounding court', site: 'Kenan Tepe', kind: 'Excavation method',
    url: kenanSource.figureUrl,
    observation: 'The 2001 plan locates the units selected in this edition.',
    translation: 'Relative center spacing and unit proportions survive a uniform fit, turns and reflections. The paths between units, room magnification and depth belong to the studio.'
  },
  {
    form: 'Returned enclosure', site: 'The Greater Cursus, Durrington', kind: 'Excavated monument',
    url: 'https://historicengland.org.uk/research/results/reports/103-2011',
    observation: 'Excavations at the west end found a stronger terminal ditch and a sharper south-west corner than the surface suggested.',
    translation: 'Two long strokes meet a wider, square-ended return around a raised interior. The proportions are compressed; some editions include transverse section windows.'
  },
  {
    form: 'Evaluation comb', site: 'Bursledon, Hampshire', kind: 'Excavation method',
    url: 'https://archaeologydataservice.ac.uk/library/browse/issue.xhtml?recordId=1223548&recordType=GreyLitSeries',
    observation: 'The evaluation sampled 4% of the area with 30 trial trenches measuring 30 × 1.8 m.',
    translation: 'Repeated narrow slots cut across a low sampling slab; their count, orientation and connecting aisle are composed.'
  }
];
const point = ([x,z]) => ({x:+x.toFixed(5),z:+z.toFixed(5)});

// The family permutation is part of each edition's identity. Shape, material
// and fittings have separate random streams so they can evolve independently.
// During edition selection, keep the earliest available plan in each family.
// These thirty editions use alternate shape seeds to keep plan overlap at or below 80%.
const alternateShapeSeeds=new Map([
  [671,4767], [699,4795], [1252,5348], [1534,5630], [1690,5786],
  [1908,6004], [1986,6082], [2004,6100], [2444,6540], [2911,7007],
  [2916,7012], [2947,7043], [3031,7127], [3091,7187], [3216,7312],
  [3228,7324], [3415,7511], [3482,7578], [3504,7600], [3540,7636],
  [3541,7637], [3590,7686], [3619,7715], [3686,11878], [3689,7785],
  [3710,7806], [3734,7830], [3763,7859], [3890,7986], [3967,8063]
]);

// Adopted from the exhaustive reflected-footprint audit for the prospective
// founding cabinet. Two entries replace an earlier v1 override.
const foundingShapeSeeds=new Map([
  [298,4084], [416,11487], [524,10811], [958,9929], [960,11751],
  [1307,5910], [1348,6112], [1357,14311], [1505,12926], [1518,12386],
  [1522,16030], [1561,14410], [1666,11001], [1726,4777], [1775,11236],
  [2007,12077], [2144,13054], [2228,15280], [2273,6743], [2447,4278],
  [2455,11566], [2530,5593], [2547,8697], [2551,12341], [2585,7197],
  [2587,7988], [2789,6265], [2801,4814], [2902,10144], [2928,9064],
  [3024,9839], [3091,8961], [3103,7510], [3127,4608], [3139,15540],
  [3146,9534], [3199,10347], [3206,14662], [3230,12791], [3305,6818],
  [3392,10746], [3415,6933], [3420,11488], [3474,11150], [3480,4233],
  [3487,10610], [3631,6612], [3653,13240], [3658,5412], [3679,12160],
  [3715,8838], [3737,15466], [3783,7840], [3816,14168], [3823,7131],
  [3850,6962]
]);
export const currentCatalogueVersion=3;

function stream(id, salt) {
  let state = (id ^ salt) >>> 0;
  return () => {
    state = (state + 0x9e3779b9) >>> 0;
    let value = Math.imul(state ^ state >>> 16, 0x21f0aaad);
    value = Math.imul(value ^ value >>> 15, 0x735a2d97);
    return ((value ^ value >>> 15) >>> 0) / 4294967296;
  };
}

function routeThrough(vertices) {
  const route = vertices.filter(([x,z],i) => !i || Math.hypot(x-vertices[i-1][0],z-vertices[i-1][1])>1e-5);
  const stops=[0];
  for(let i=1;i<route.length;i++) stops.push(stops[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));
  let j=1;
  return sourceTrace.points.map((_,i)=>{
    const s=stops.at(-1)*i/(sourceTrace.points.length-1);
    while(j<stops.length-1 && s>stops[j])j++;
    const f=(s-stops[j-1])/(stops[j]-stops[j-1]), a=route[j-1], b=route[j];
    return point([a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1])]);
  });
}

function slab(halfX,halfZ,chip) {
  return [[-halfX,-halfZ+chip],[-halfX+chip*.76,-halfZ],[halfX-chip,-halfZ],
    [halfX,-halfZ+chip*.67],[halfX,halfZ-chip*.85],[halfX-chip*.66,halfZ],
    [-halfX+chip*1.4,halfZ],[-halfX,halfZ-chip*.75]];
}

function traverse(random) {
  const count=62+Math.floor(random()*107);
  const start=Math.floor(random()*(sourceTrace.points.length-count+1));
  const slice=sourceTrace.points.slice(start,start+count);
  // The source crop is 540 by 365 pixels. Restore its pixel aspect before
  // converting it to an edition's scale and turning it on the sculptor's table.
  const angle=(random()-.5)*Math.PI;
  const cs=Math.cos(angle),sn=Math.sin(angle);
  const trace=slice.map(([u,v])=>[540*u*cs-365*v*sn,540*u*sn+365*v*cs]);
  const xs=trace.map(p=>p[0]),zs=trace.map(p=>p[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
  const scale=Math.min((4.0+random()*1.6)/(right-left),(2.65+random()*.95)/(bottom-top));
  const ox=(random()-.5)*.35,oz=(random()-.5)*.28;
  const route=trace.map(([x,z])=>[(x-(left+right)/2)*scale+ox,(z-(top+bottom)/2)*scale+oz]);
  return {route,silhouette:slab(3.08,2.16,.24+random()*.48),windows:[],slots:[],relief:.68+random()*.43,
    sourceSelection:{firstVertex:start,lastVertex:start+count-1,traceVertexCount:sourceTrace.points.length}};
}

function soundingCourt(random) {
  const group=kenanGroups[Math.floor(random()*kenanGroups.length)];
  const turn=random()<.5;
  const entries=group.units.map(label=>{
    const unit=kenanUnits[label];
    return {label,center:turn?[unit.z,-unit.x]:[unit.x,unit.z],sizeM:unit.sizeM};
  });
  const xs=entries.map(e=>e.center[0]),zs=entries.map(e=>e.center[1]);
  const left=Math.min(...xs),right=Math.max(...xs),top=Math.min(...zs),bottom=Math.max(...zs);
  let scale=Math.min((3.25+1.55*random())/(right-left),(1.9+.85*random())/(bottom-top));
  const xShift=(random()-.5)*.6,zShift=(random()-.5)*.45;
  // Display widths use a common studio magnification; unit aspect is retained.
  const magnification=.076+random()*.042;
  // Fit the complete footprints inside the stepped silhouette with one scale.
  // Individual unit centers cannot be clipped or shifted independently.
  for(const {center,sizeM} of entries){
    const offsets=[center[0]-(right+left)/2,center[1]-(top+bottom)/2];
    const bounds=[2.58,1.58],shifts=[xShift,zShift];
    for(const [axis,offset] of offsets.entries()) {
      if(Math.abs(offset)<1e-9)continue;
      const halfSize=sizeM[turn?1-axis:axis]*magnification/2;
      scale=Math.min(scale,(bounds[axis]-Math.sign(offset)*shifts[axis]-halfSize)/Math.abs(offset));
    }
  }
  const windows=entries.map(({label,center,sizeM})=>({
    x:(center[0]-(right+left)/2)*scale+xShift,z:(center[1]-(top+bottom)/2)*scale+zShift,
    w:sizeM[turn?1:0]*magnification,h:sizeM[turn?0:1]*magnification,sourceUnit:label
  }));
  const silhouette=[[-3.12,-1.53],[-2.62,-1.53],[-2.62,-2.14],[.4,-2.14],[.4,-1.95],[2.95,-1.95],
    [2.95,1.62],[2.21,1.62],[2.21,2.12],[-2.93,2.12],[-2.93,1.52],[-3.12,1.52]];
  // Follow the selected units. Orthogonal doglegs are authored between their
  // measured centers; some commissions approach the cluster from the other side.
  const ordered=random()<.5?[...windows].reverse():windows;
  const first=ordered[0],last=ordered.at(-1);
  // Visitors enter by a chosen face of the cast slab. Changing the face changes
  // which cluster is revealed on approach without moving any surveyed symbol.
  const portal=room=>{
    const face=Math.floor(random()*4);
    const drift=(random()-.5)*1.45;
    if(face<2)return [face===0?-2.77:2.77,Math.max(-1.32,Math.min(1.32,room.z+drift))];
    return [Math.max(-2.04,Math.min(2.04,room.x+drift)),face===2?-1.83:1.79];
  };
  const route=[portal(first),[first.x,first.z]];
  for(let i=1;i<ordered.length;i++){
    const prev=ordered[i-1],next=ordered[i];
    if(random()<.5)route.push([prev.x,next.z]);
    else route.push([next.x,prev.z]);
    route.push([next.x,next.z]);
  }
  route.push(portal(last));
  return {route,silhouette,windows,slots:[],relief:.67+random()*.47,
    sourceSelection:{id:group.id,label:group.label,units:group.units,figure:kenanSource.figure,
      citation:kenanSource.publication,dimensionsUrl:kenanSource.dimensionUrl,
      reading:kenanSource.reading,unitRecords:group.units.map(label=>({label,...kenanUnits[label]}))}};
}

function enclosure(random,width) {
  const L=2.59+.56*random(),H=1.13+random()*.93;
  const terminal=-L+.47+random()*1.18,n=-H+.25+random()*.58,s=H-.25-random()*.55;
  const firstEnd=L-.36-random()*1.06,lastEnd=L-.36-random()*1.15;
  const offset=(random()-.5)*.92;
  const upper=[terminal,n],lower=[terminal+offset,s];
  const topEnd=[firstEnd,n+(random()-.5)*.49],bottomEnd=[lastEnd,s+(random()-.5)*.49];
  const sectionCount=Math.floor(random()*4),windows=[];
  for(let i=0;i<sectionCount;i++){
    const f=.15+(.64*(i+random()*.35))/Math.max(1,sectionCount-1+.35);
    const a=i%2?lower:upper,b=i%2?bottomEnd:topEnd;
    windows.push({x:a[0]+f*(b[0]-a[0]),z:a[1]+f*(b[1]-a[1]),w:.23+random()*.29,h:.67+random()*.58});
  }
  const route=[topEnd,upper,lower,bottomEnd];
  return {route:random()<.5?route:route.reverse(),silhouette:slab(L,H,.16+random()*.31),windows,
    slots:[{a:upper,b:lower,r:width+.07+random()*.17}],relief:.54+random()*.36};
}

function evaluation(random) {
  const n=3+Math.floor(random()*5);
  const staggered=random()<.5, startZ=staggered?(random()-.5)*1.1:-1.5+random()*.53;
  const endZ=startZ+(random()-.5)*.85;
  const left=-2.68+random()*.39,right=2.68-random()*.39, slots=[];
  for(let i=0;i<n;i++){
    const f=(i+.25+random()*.45)/n;
    const x=left+f*(right-left),z=startZ+f*(endZ-startZ);
    const tip=staggered&&i%2===0?-1.85+random()*.49:1.83-random()*.62;
    slots.push({a:[x,z],b:[x+(random()-.5)*.64,tip],r:.09+random()*.075});
  }
  // In some plates one end of the walk leaves the aisle along a sampled unit.
  const first=slots[0],last=slots.at(-1);
  const route=[random()<.55?first.b:[-3.03,startZ],first.a,last.a,random()<.55?last.b:[3.03,endZ]];
  return {route,silhouette:slab(3.12,2.17,.29+random()*.43),slots,windows:[],relief:.55+random()*.32};
}

export function edition(id,catalogueVersion=currentCatalogueVersion){
  if(!Number.isInteger(id)||id<1||id>4000)throw RangeError('Choose an edition from 1 to 4000.');
  const oldSeed=alternateShapeSeeds.get(id)??id;
  if(catalogueVersion===1)return generateEdition(id,oldSeed);
  if(catalogueVersion!==2 && catalogueVersion!==currentCatalogueVersion)throw RangeError('Unknown edition catalogue version.');
  return {...generateEdition(id,foundingShapeSeeds.get(id)??oldSeed),catalogueVersion,
    ...(catalogueVersion===3?{pigment:pigmentForEdition(id)}:{})};
}

// Historic press v1/v2 and frozen studies bind the 30-override catalogue.
export function archivedEdition(id){return edition(id,1);}

// Audit a shape before assigning it to a catalogue.
export function candidateEdition(id,shapeSeed){
  if(!Number.isInteger(id)||id<1||id>4000||!Number.isInteger(shapeSeed)||shapeSeed<1||shapeSeed>16383)
    throw RangeError('Invalid candidate edition or shape seed.');
  return {...generateEdition(id,shapeSeed),catalogueVersion:null};
}

function generateEdition(id,shapeSeed){
  const code=((id-1)*2389+1637)%4096,family=code>>10;
  const random=stream(shapeSeed,0x7f4a7c15),surface=stream(id,0x4c29ec77),fitting=stream(id,0x23e21a35);
  const width=.172+surface()*.148,depth=.16+surface()*.26;
  const plan=[traverse,soundingCourt,enclosure,evaluation][family](random,width);
  const sx=random()<.5?-1:1,sz=random()<.5?-1:1,flip=([x,z])=>[x*sx,z*sz];
  const [stone,color]=beds[Math.floor(surface()*beds.length)];
  const resident=cast[(id-1)%4],evidence={...studies[family]};
  if(family===1){
    evidence.observation=plan.sourceSelection.label+' · '+plan.sourceSelection.units.join(', ')+'. Unit centers follow figure 2 (2001 season); excavation dimensions come from p. 582.';
  }
  if(family===0){
    evidence.translation='Vertices '+plan.sourceSelection.firstVertex+'–'+plan.sourceSelection.lastVertex+' from the 168-point transcription supply this edition’s walk. The sculptor turns, reflects and scales the crop.';
  }
  return {id,shapeSeed,code,family,form:evidence.form,evidence,sourceSelection:plan.sourceSelection,
    path:routeThrough(plan.route.map(flip)),silhouette:plan.silhouette.map(flip),
    windows:plan.windows.map(r=>({...r,x:r.x*sx,z:r.z*sz})),
    slots:plan.slots.map(s=>({...s,a:flip(s.a),b:flip(s.b)})),
    relief:plan.relief,resident,stone,color,width,depth,
    bends:Array.from({length:4},()=>Math.floor(fitting()*8)),
    module:['Inking table','Film rack','Drying rack','Type case'][(id-1)%4],pieces:2+Math.floor(fitting()*5)};
}
export function planSvg(e){
  const xy=([x,z])=>[(x*67+240).toFixed(2),(z*67+170).toFixed(2)].join(',');
  const points=e.path.map(p=>xy([p.x,p.z])).join(' '), rgb=e.color.map(v=>Math.round(v*240)).join(',');
  const windows=e.windows.map(r=>'<rect x="'+((r.x-r.w/2)*67+240)+'" y="'+((r.z-r.h/2)*67+170)+'" width="'+r.w*67+'" height="'+r.h*67+'"/>').join('');
  const slots=e.slots.map(s=>'<polyline stroke-linejoin="round" stroke-linecap="round" points="'+xy(s.a)+' '+xy(s.b)+'" stroke-width="'+(s.r*134)+'"/>').join('');
  if(e.pigment){
    const {surface,seam,edge,floor,ink}=e.pigment;
    const outline=e.silhouette.map(xy).join(' ');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340"><rect width="480" height="340" fill="'+ink+'"/><polygon points="'+outline+'" fill="'+surface+'" stroke="'+edge+'" stroke-width="2"/><g fill="'+floor+'" stroke="'+seam+'" stroke-width="2">'+windows+'</g><g fill="none" stroke="'+floor+'" stroke-linejoin="round" stroke-linecap="round">'+slots+'<polyline points="'+points+'" stroke-width="'+(e.width*134)+'"/></g><polyline points="'+points+'" fill="none" stroke="'+seam+'" stroke-width="2" stroke-linejoin="round"/></svg>';
  }
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340"><rect width="480" height="340" fill="#e3d8bf"/><polygon points="'+e.silhouette.map(xy).join(' ')+'" fill="rgb('+rgb+')"/><g fill="#382f29">'+windows+'</g><g stroke="#382f29" fill="none" stroke-linecap="round" stroke-linejoin="round">'+slots+'<polyline stroke-linejoin="round" stroke-linecap="round" points="'+points+'" stroke-width="'+(e.width*134)+'"/></g><polyline stroke-linejoin="round" stroke-linecap="round" points="'+points+'" fill="none" stroke="#b9a992" stroke-width="2"/></svg>';
}
export function metadata(e){
  return {name:'The Trenches / '+String(e.id).padStart(4,'0'),image:'data:image/svg+xml;base64,'+btoa(planSvg(e)),
    attributes:[['Form',e.form],['Study',e.evidence.site],['Stone',e.stone],...(e.pigment?[['Pigment',e.pigment.name],['Pigment origin',e.pigment.origin]]:[]),['Studio fitting',e.module],['Fitting units',e.pieces],['Cut width',e.width],['Cut depth below datum',e.depth]].map(([trait_type,value])=>({trait_type,value})),
    properties:{schema:'trenches/sculpture-study/3',...(e.pigment?{pigment:e.pigment}:{}),...(e.catalogueVersion===undefined?{}:{catalogueVersion:e.catalogueVersion}),shapeSeed:e.shapeSeed,sourceSelection:e.sourceSelection,edition:e.id,collectionSize:4000,bends:e.bends,centerline:e.path,source:e.evidence.site,
      evidence:e.evidence,silhouette:e.silhouette,windows:e.windows,slots:e.slots,relief:e.relief,inventory:['carved slab','sediment floor','entry steps','four recessed benches','caged lamps','picture board','resident figure',e.resident.tool,e.module]}};
}
