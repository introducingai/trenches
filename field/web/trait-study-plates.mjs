import {edition} from './edition.mjs';
import {trenchPlate, residentPlate, supply} from './pair-profile.mjs';
import {printSite} from './print-room.mjs';
import {census} from './pair-census.mjs';

const paper = '#ecdfbe';
const black = '#242825';
const red = '#ac4431';
const format = n => Number(n.toFixed(2));
const point = ([x,y]) => format(x)+','+format(y);
const poly = (points, fill, extra = '') => '<polygon points="'+points.map(point).join(' ')+'" fill="'+fill+'" '+extra+'/>';
const path = (d,fill,extra = '') => '<path d="'+d+'" fill="'+fill+'" '+extra+'/>';
const line = (points,color,width,extra = '') => '<polyline points="'+points.map(point).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+extra+'/>';
const shift = (points,dx,dy) => points.map(([x,y])=>[x+dx,y+dy]);

function sheet(art) {
  const marks = 'M14 22v-9h9m434 0h9v9m0 256v9h-9m-434 0h-9v-9';
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300"><defs><pattern id="grain" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".65" fill="#5d5541"/></pattern></defs>'+
    '<rect width="480" height="300" fill="'+paper+'"/><rect width="480" height="300" fill="url(#grain)" opacity=".19"/>'+art+
    path(marks,'none','stroke="#655f4e" stroke-width="1.1"')+'</svg>';
}

const stoneInks = {'Grey marl':'#747e76','Ironstone':'#9d5841','Ochre shale':'#ac833e'};

function trenchProof(e, site) {
  const route = e.path.map(({x,z})=>[x,z]);
  const windows = e.windows.map(({x,z,w,h})=>[[x-w/2,z-h/2],[x+w/2,z-h/2],[x+w/2,z+h/2],[x-w/2,z+h/2]]);
  const raw = ([x,z])=>[x+.42*z,.78*z-.14*x];
  const points = [...route,...windows.flat()].map(raw);
  const xs = points.map(p=>p[0]), ys = points.map(p=>p[1]);
  const x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const scale=Math.min(345/(x1-x0),145/(y1-y0));
  const project=p=>{const [x,y]=raw(p); return [240+(x-(x0+x1)/2)*scale,131+(y-(y0+y1)/2)*scale];};
  const trace = route.map(project);
  const tone=stoneInks[e.stone]??'#8d785e';
  let art = '';
  if(site.kind==='return'){
    // Leave the inside of the return empty. Both arms share the terminal wall.
    art+='<defs><polyline id="bank" points="'+trace.map(point).join(' ')+'" fill="none" stroke-linejoin="round"/></defs>';
    const bank=(ink,width,extra='')=>'<use href="#bank" stroke="'+ink+'" stroke-width="'+width+'" '+extra+'/>';
    for(let h=25;h>=1;h-=2)art+=bank(black,36,'transform="translate(4 '+h+')"');
    art+=bank(black,39)+bank(tone,35)+bank(paper,18)+bank(red,2,'stroke-dasharray="4 4"');
    for(const r of e.windows){
      const corners=[[r.x-r.w/2,r.z-r.h/2],[r.x+r.w/2,r.z-r.h/2],[r.x+r.w/2,r.z+r.h/2],[r.x-r.w/2,r.z+r.h/2]].map(project);
      art+=poly(corners,paper,'stroke="'+black+'" stroke-width="2.5"');
      for(let i=1;i<5;i++){
        const t=i/5;
        art+=line([[r.x-r.w/2,r.z-r.h/2+r.h*t],[r.x+r.w/2,r.z-r.h/2+r.h*t]].map(project),tone,2);
      }
    }
  }else{
    // The route is the connecting walk; each separate block records one surveyed window.
    art+=line(trace,black,2,'stroke-dasharray="2 5" stroke-linejoin="round"');
    const ordered=windows.map(corners=>corners.map(project)).sort((a,b)=>a[2][1]-b[2][1]);
    for(const face of ordered){
      const depth=26, bottom=shift(face,0,depth);
      art+=poly([face[2],face[3],bottom[3],bottom[2]],black)+poly([face[1],face[2],bottom[2],bottom[1]],tone,'stroke="'+black+'"');
      const c=face.reduce(([x,y],[a,b])=>[x+a/4,y+b/4],[0,0]);
      const rim=face.map(([x,y])=>[c[0]+(x-c[0])*1.35,c[1]+(y-c[1])*1.35]);
      art+=poly(rim,tone,'stroke="'+black+'" stroke-width="3"')+poly(face,black);
      art+=poly(face.map(([x,y])=>[c[0]+(x-c[0])*.57,c[1]+(y-c[1])*.57+2]),paper);
      for(let i=1;i<=3;i++)art+=line([[face[3][0]+2,face[3][1]+i*6],[face[2][0]-2,face[2][1]+i*6]],'#a89c81',1);
    }
  }
  // These are the same two positions used by the Cut Room's printSite.
  for(const [index,[a,b]] of site.geometry.anchors.entries()){
    const [x,y]=project([(a-.5)/.137,(b-.5)/.137]);
    art+=line([[x,y],[x,y-28]],black,1.8)+poly([[x,y-29],[x+(index?-20:20),y-26],[x,y-19]],red);
  }
  return sheet(art);
}

function notice(x,y,angle,tone,serial){
  const d='M0 0h62l-1 58-7-3-5 6-8-3-7 4-5-4-7 2-9-4-10 4z';
  let mark=path(d,paper,'stroke="'+black+'" stroke-width="2"');
  mark+=path('M8 8h45v7H8z M8 21h33v3H8z M8 27h40v3H8z',tone);
  if(serial)mark+=path('M12 48l10-11 9 7 9-10 11 11v5z',black);
  return '<g transform="translate('+x+' '+y+') rotate('+angle+')">'+mark+'</g>';
}

function billposterProof(a){
  const peel=a['Working habit']==='Palimpsest', count=a['Paper layers'], ink=a.Ink;
  let art='';
  if(peel){
    for(let i=0;i<count;i++)art+=notice(70+i*10,118-i*7,-26+i*5,ink,false);
  }else{
    for(let i=0;i<count;i++)art+=notice(189+i*62,78+i*8,-2+i,ink,true);
  }
  const figure = peel?'translate(82 0)':'translate(27 0)';
  art+='<g transform="'+figure+'">';
  // The Billposter keeps the trapezoid hat, torn apron and paste brush in both poses.
  art+=path('M163 197l25-1-10 50 6 5-2 7-38 1-1-7 12-5z M193 193l24-3 13 49 14 7-1 10-40-3 1-8-9-25z',black);
  art+=path('M157 119l28-10 23 4 18 30-6 32 12 34-12 5-10-5-14 9-12-6-13 6-25-5 3-27-12-13z',ink,'stroke="'+black+'" stroke-width="5"');
  art+=path('M167 121l11-5 6 23 9 5 9-4 8-26 8 8-4 26-15 13-19-8z',paper);
  art+=path('M167 167l41-6 3 26-18 10-29-10z',black)+path('M171 170l34-5-2 5-31 6z',paper);
  art+=path('M176 81l28-6 7 18-7 17-15 9-16-10-6-16z','#bd9870','stroke="'+black+'" stroke-width="3"');
  art+=path('M164 87l47-7-3 11-25 9-12-1z',black)+path('M175 89l18-4-2 4-15 4z',paper);
  art+=path('M141 85l19-7 12-32 27-9 23 25 13 2 5 9-96 20z',black)+path('M165 75l13-25 17-5-4 17z',ink);
  if(peel){
    art+=path('M158 127l-15 5-23 23-14-27-10 9 9 34 15 11 25-17 20-24z',black);
    art+=path('M211 119l10 1 21-26 15-18 8 5-11 23-27 43-14-4z',ink,'stroke="'+black+'" stroke-width="4"');
    art+=path('M98 137l-9-7 1-12 10-7 7 14-4 9z M250 82l7-16 8-1 7 7-8 15z','#bd9870','stroke="'+black+'" stroke-width="3"');
    art+='<g transform="translate(260 77) rotate(34)">';
  }else{
    art+=path('M160 125l-14 9-18 37 10 11 23-6 7-12-17 1 13-24z',black);
    art+=path('M208 117l18 4 7 16 58-2 3 12-64 7-15-8z',ink,'stroke="'+black+'" stroke-width="4"');
    art+=path('M289 133l12-10 13 4-3 13-16 9z','#bd9870','stroke="'+black+'" stroke-width="3"');
    art+='<g transform="translate(305 137) rotate(62)">';
  }
  art+=path('M-3 15V-29h-10v-20l4-5 4 4 5-6 4 5 6-4 4 5v21H3v44z',black)+path('M-10-33h21v5h-21z',ink)+path('M-7-47v9m6-11v10m7-9v9','none','stroke="'+paper+'" stroke-width="1.4"')+'</g></g>';
  return sheet(art);
}

const traitMap = plate=>Object.fromEntries(plate.attributes.map(a=>[a.trait_type,a.value]));
function trait(kind, key, value, meaning) {
  const n=census[kind][key][value];
  return {key,value,meaning,frequency:n.toLocaleString('en-US')+' of '+supply.toLocaleString('en-US')};
}

export const studySets = {rooms:[3,3003], courts:[3003,3015]};
export function studyCard(id,kind){
  if(!Object.values(studySets).some(ids=>ids.includes(id)))throw RangeError('Edition outside this study');
  if(kind==='resident'){
    const p=residentPlate(id), a=traitMap(p), peel=a['Working habit']==='Palimpsest';
    return {id,base:p.svg,proof:billposterProof(a),title:'Billposter',subtitle:a['Working habit'],
      read:peel?'A lifted brush and a fan of torn sheets catch a notice halfway through being covered.':'A level brush points along a row of repeated notices. Follow the line to the next impression.',
      traits:[trait(kind,'Working habit',a['Working habit'],peel?'Fan the sheets around one pasted corner. A reply could leave the old ending visible.':'March the sheets across the wall. A reply could change the final copy.'),
        trait(kind,'Paper layers',a['Paper layers'],'One printed notice per layer in this proof.'),
        trait(kind,'Tool',a.Tool,'The raised or extended paste brush leads the eye through the job.')]};
  }
  const p=trenchPlate(id), a=traitMap(p), e=edition(id), site=printSite(e), court=site.kind==='court';
  return {id,base:p.svg,proof:trenchProof(e,site),title:e.form,subtitle:e.sourceSelection?.label??e.evidence.site,
    read:court?'The red flags pick out the two most distant mouths. The first line and its answer can face one another across the gap.':'The walls return around an empty centre. The two red flags place the setup and reply at the ends of the widened turn.',
    traits:[trait(kind,'Reading order',a['Reading order'],court?'A Cut Room exchange uses the farthest pair of openings.':'The Cut Room folds the second part of a line around the return.'),
      trait(kind,'Chamber openings',a['Chamber openings'],court?'Each separate hollow block is one opening. The field plan sets its location and extent.':'Each pale cross-cut is one opening through the raised bank.'),
      trait(kind,'Stone',a.Stone,'The flat face ink follows the edition’s stone.')]};
}
