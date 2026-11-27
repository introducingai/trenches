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
export function edition(id){
  if(!Number.isInteger(id)||id<1||id>4000)throw RangeError('Choose an edition from 1 to 4000.');
  // A permutation of the 12-bit space; each digit moves a separate section of the cut.
  const code=((id-1)*2389+1637)%4096;
  const bends=[0,3,6,9].map(shift=>(code>>shift)&7);
  const resident=cast[(id-1)%4], [stone,color]=beds[(bends[0]+bends[2])%4];
  const path=sourceTrace.points.map(([u,v],i,points)=>{
    const span=4*i/(points.length-1),section=Math.min(3,Math.floor(span)),t=span-section;
    const displacement=(bends[section]-3.5)*.083*Math.sin(Math.PI*t)**2;
    const x=(u-.5)*5.7+displacement, z=(v-.5)*3.85+displacement*(section%2?1.2:-1.2);
    return {x:+(x*(code&1?-1:1)).toFixed(5),z:+(z*(code&2?-1:1)).toFixed(5)};
  });
  return {id,code,bends,path,resident,stone,color,module:['Inking table','Film rack','Drying rack','Type case'][(id-1)%4],pieces:2+bends[2]%5,width:.205+bends[1]*.014,depth:.16+bends[3]*.036};
}
export function planSvg(e){
  const points=e.path.map(p=>[(p.x*67+240).toFixed(2),(p.z*67+170).toFixed(2)].join(',')).join(' ');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 340"><rect width="480" height="340" fill="#e3d8bf"/><rect x="22" y="20" width="436" height="300" rx="8" fill="rgb('+e.color.map(v=>Math.round(v*240)).join(',')+')"/><polyline points="'+points+'" fill="none" stroke="#382f29" stroke-width="'+(e.width*70).toFixed(2)+'" stroke-linejoin="round"/><polyline points="'+points+'" fill="none" stroke="#b9a992" stroke-width="2"/></svg>';
}
export function metadata(e){
  return {name:'The Trenches / '+String(e.id).padStart(4,'0'),image:'data:image/svg+xml;base64,'+btoa(planSvg(e)),
    attributes:[['Stone',e.stone],['Resident',e.resident.name],['Tool',e.resident.tool],['Studio fitting',e.module],['Fitting units',e.pieces],['Cut width',e.width],['Cut depth below datum',e.depth]].map(([trait_type,value])=>({trait_type,value})),
    properties:{schema:'trenches/sculpture-study/1',edition:e.id,collectionSize:4000,bends:e.bends,centerline:e.path,source:'Sculptural variation after the Dun-sur-Meuse map study',inventory:['carved slab','sediment floor','entry steps','four recessed benches','caged lamps','picture board','resident figure',e.resident.tool,e.module]}};
}
