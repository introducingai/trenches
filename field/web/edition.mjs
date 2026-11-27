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
    translation: 'Four segments of the traced line bend and reflect across a fractured stone slab.'
  },
  {
    form: 'Sounding court', site: 'Kenan Tepe', kind: 'Excavation method',
    url: 'https://opencontext.org/projects/3de4cd9c-259e-4c14-9b03-8b10454ba66e',
    observation: 'The project records square soundings and rectangular trenches, including 3 × 10 m and 5 × 10 m units.',
    translation: 'Square and elongated openings share a stepped plinth. Their positions, connecting cut and scale are invented.'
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
const point=(x,z)=>({x:+x.toFixed(5),z:+z.toFixed(5)});

// Equal-distance samples let the same walking controls traverse all the plans.
function routeThrough(vertices) {
  const stops=[0];
  for(let i=1;i<vertices.length;i++)stops.push(stops[i-1]+Math.hypot(vertices[i][0]-vertices[i-1][0],vertices[i][1]-vertices[i-1][1]));
  let j=1;
  return sourceTrace.points.map((_,i)=>{
    const s=stops.at(-1)*i/(sourceTrace.points.length-1);
    while(j<stops.length-1 && s>stops[j])j++;
    const f=(s-stops[j-1])/(stops[j]-stops[j-1]), a=vertices[j-1], b=vertices[j];
    return point(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]));
  });
}
function buildPlan(family,b,code,width){
  const sx=code&1?-1:1, sz=code&2?-1:1;
  const flip=([x,z])=>[x*sx,z*sz];
  const L=2.85+b[0]*.035, H=1.19+b[2]*.045;
  let shape, route, relief=.86, windows=[], slots=[];
  if(family===0){
    shape=[[-3.10,-1.74],[-2.59,-2.24],[2.46,-2.24],[3.16,-1.64],[3.16,1.78],[2.63,2.23],[-2.65,2.22],[-3.10,1.74]];
    const path=sourceTrace.points.map(([u,v],i,points)=>{
      const span=4*i/(points.length-1),section=Math.min(3,Math.floor(span)),t=span-section;
      const d=(b[section]-3.5)*.083*Math.sin(Math.PI*t)**2;
      return point(...flip([(u-.5)*5.7+d,(v-.5)*3.85+d*(section%2?1.2:-1.2)]));
    });
    return {path,silhouette:shape.map(flip),windows,slots,relief};
  }
  if(family===1){
    const l=2.45+b[0]*.052, h=1.72+b[3]*.045, inset=.35+b[1]*.07;
    shape=[[-l,-h],[.42,-h],[.42,-h+.35],[l,-h+.35],[l,h-.65],[l-inset,h-.65],[l-inset,h],[-l+.46,h],[-l+.46,h-.58],[-l,h-.58]];
    const x1=-1.58+b[1]*.052, x2=1.18+b[2]*.07, z1=-.81+b[0]*.045, z2=.65+b[3]*.042;
    route=[[-l-.1,z1],[x1,z1],[x1,z2],[x2,z2],[x2,z1],[l+.1,z1]];
    windows=[
      {x:x1,z:z1,w:1+b[2]*.055,h:1+b[2]*.055},
      {x:x1,z:z2,w:1.35+b[3]*.045,h:.52+b[1]*.036},
      {x:x2,z:z2,w:.67+b[0]*.042,h:.67+b[0]*.042},
      {x:x2,z:z1,w:.64+b[1]*.035,h:1.02+b[2]*.055}
    ].map(r=>({...r,x:r.x*sx,z:r.z*sz}));
    // Some plates expose additional square test windows off the passage.
    if(b[1]>=3)windows.push({x:(x1+x2)/2*sx,z:z2*sz,w:.55+b[0]*.065,h:.55+b[0]*.065});
    if(b[2]>=5)windows.push({x:(x1-.64)*sx,z:(z1+z2)*.5*sz,w:.81,h:.48+b[1]*.045});
    relief=.87+b[0]*.046;
  }else if(family===2){
    shape=[[-L,-H],[-L+.24,-H-.12],[L-.35,-H-.12],[L,-H+.1],[L,H-.06],[L-.42,H+.1],[-L,H+.1]];
    const x=-L+.52+b[1]*.105, n=-H+.38+b[3]*.067, s=H-.38-b[0]*.075;
    route=[[L+.06,n],[x,n],[x,s],[L+.06,s]];
    slots=[{a:[x,n],b:[x,s],r:width+.09+b[2]*.01}];
    // Section windows echo the excavation strategy at the western terminal.
    if(b[2]%3!==0)windows.push({x:(x+.43+b[1]*.16)*sx,z:n*sz,w:.35,h:.74+b[3]*.09});
    if(b[2]%3===2)windows.push({x:(x+.52+b[0]*.11)*sx,z:s*sz,w:.42,h:.81});
    relief=.60+b[1]*.049;
  }else{
    const hi=1.56+b[3]*.055, lo=-1.62-b[2]*.04, shoulder=.23+b[0]*.07;
    shape=[[-3.14,lo+shoulder],[-2.68,lo],[2.5,lo],[3.12,lo+.53],[3.12,hi-.39],[2.49,hi],[-2.35,hi],[-3.14,hi-.58]];
    const left=-2.55+b[1]*.045,right=2.62-b[0]*.033, alternating=b[0]>=4, aisle=alternating?-.1+b[2]*.05:lo+.55+b[2]*.034, n=3+b[1]%4;
    route=[[-3.18,aisle+.12+b[3]*.025],[left,aisle],[right,aisle+.1+b[0]*.025],[3.17,aisle+.21]];
    for(let i=0;i<n;i++){
      const f=(i+.55)/n,x=left+(right-left)*f, z=aisle+(.1+b[0]*.025)*f;
      const edge=alternating&&i%2===0?lo+.29:hi-.26, inward=edge>z?-1:1;
      slots.push({a:[x,z],b:[x+(b[3]-3.5)*.068,edge+inward*((b[(i+1)%4]+i)%4)*.13],r:.102+b[(i+2)%4]*.009});
    }
    relief=.58;
  }
  return {path:routeThrough(route.map(flip)),silhouette:shape.map(flip),windows,
    slots:slots.map(s=>({...s,a:flip(s.a),b:flip(s.b)})),relief};
}
export function edition(id){
  if(!Number.isInteger(id)||id<1||id>4000)throw RangeError('Choose an edition from 1 to 4000.');
  const code=((id-1)*2389+1637)%4096, family=code>>10;
  const bends=[0,3,6,9].map(shift=>(code>>shift)&7), resident=cast[(id-1)%4];
  const [stone,color]=beds[(bends[0]+bends[2])%4], width=.205+bends[1]*.014;
  const evidence=studies[family], plan=buildPlan(family,bends,code,width);
  // A second casting mould turns one quarter of the layouts across the table.
  // Apply the same transform to every opening and the walking route.
  if((code>>7 & 3)===0){
    const turn=([x,z])=>[z*1.22,-x*.69];
    plan.path=plan.path.map(p=>point(...turn([p.x,p.z])));
    plan.silhouette=plan.silhouette.map(turn);
    plan.windows=plan.windows.map(r=>{const [x,z]=turn([r.x,r.z]);return {x,z,w:r.h*1.22,h:r.w*.69};});
    plan.slots=plan.slots.map(s=>({...s,a:turn(s.a),b:turn(s.b)}));
    plan.turned=true;
  }
  return {id,code,bends,family,form:evidence.form,evidence,...plan,resident,stone,color,
    module:['Inking table','Film rack','Drying rack','Type case'][(id-1)%4],pieces:2+bends[2]%5,width,depth:.16+bends[3]*.036};
}
export function planSvg(e){
  const xy=([x,z])=>[(x*67+240).toFixed(2),(z*67+170).toFixed(2)].join(',');
  const points=e.path.map(p=>xy([p.x,p.z])).join(' '), rgb=e.color.map(v=>Math.round(v*240)).join(',');
  const windows=e.windows.map(r=>'<rect x="'+((r.x-r.w/2)*67+240)+'" y="'+((r.z-r.h/2)*67+170)+'" width="'+r.w*67+'" height="'+r.h*67+'"/>').join('');
  const slots=e.slots.map(s=>'<polyline points="'+xy(s.a)+' '+xy(s.b)+'" stroke-width="'+(s.r*134)+'"/>').join('');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340"><rect width="480" height="340" fill="#e3d8bf"/><polygon points="'+e.silhouette.map(xy).join(' ')+'" fill="rgb('+rgb+')"/><g fill="#382f29">'+windows+'</g><g stroke="#382f29" fill="none" stroke-linecap="round" stroke-linejoin="round">'+slots+'<polyline points="'+points+'" stroke-width="'+(e.width*134)+'"/></g><polyline points="'+points+'" fill="none" stroke="#b9a992" stroke-width="2"/></svg>';
}
export function metadata(e){
  return {name:'The Trenches / '+String(e.id).padStart(4,'0'),image:'data:image/svg+xml;base64,'+btoa(planSvg(e)),
    attributes:[['Form',e.form],['Study',e.evidence.site],['Stone',e.stone],['Resident',e.resident.name],['Tool',e.resident.tool],['Studio fitting',e.module],['Fitting units',e.pieces],['Cut width',e.width],['Cut depth below datum',e.depth]].map(([trait_type,value])=>({trait_type,value})),
    properties:{schema:'trenches/sculpture-study/2',edition:e.id,collectionSize:4000,bends:e.bends,centerline:e.path,source:e.evidence.site,
      evidence:e.evidence,silhouette:e.silhouette,windows:e.windows,slots:e.slots,relief:e.relief,inventory:['carved slab','sediment floor','entry steps','four recessed benches','caged lamps','picture board','resident figure',e.resident.tool,e.module]}};
}
