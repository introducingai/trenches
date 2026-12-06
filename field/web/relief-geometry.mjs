import {pigmentForEdition} from './edition-pigments.mjs';
import { installWallBoard } from './wall-mount.mjs';
import {fitStudio} from './resident-sculpt.mjs';
import { sourceTrace } from './source.mjs';

// Dimensions here are studio units. The field Bend uses the map transcription.
// Numbered editions carry their own route, openings, plinth and source record.
export function buildRelief(edition = null) {
const HALF_X = 3.2;
const HALF_Z = 2.3;
const BOTTOM = -0.9;
const CUT_WIDTH = edition?.width ?? 0.256;
const STRATA = [0, .085, .16, .24, .28, .36, .45, .50, .60, .635, .655, .69, .735, .83, .89, .94, .976, 1];
const palette = edition ? edition.pigment : pigmentForEdition(3);
const rgb = hex => [1,3,5].map(start => parseInt(hex.slice(start,start+2),16)/255);
const ROCK = palette ? rgb(palette.seam) : [.75,.663,.557];
const CROWN = palette ? rgb(palette.surface) : edition?.color ?? [.843,.775,.675];
const SEDIMENT = palette ? rgb(palette.floor) : [.335,.288,.234];
const EDGE = palette ? rgb(palette.edge) : ROCK;
const INK = palette ? rgb(palette.ink) : [.48,.409,.337];
const TIMBER = palette ? SEDIMENT : [.292,.237,.181];
const IRON = palette ? EDGE : [.245,.203,.159];
function bedColor(t) {
  if (!palette) return ROCK;
  if (t < .24) return SEDIMENT;
  if (t < .36) return EDGE;
  if (t < .45) return INK;
  if (t < .735) return ROCK;
  return t < .83 ? EDGE : CROWN;
}
const clamp = (x, lo=0, hi=1) => Math.max(lo, Math.min(hi,x));
const lerp = (a,b,t) => a+(b-a)*t;
const smooth = (a,b,x) => { const t=clamp((x-a)/(b-a)); return t*t*(3-2*t); };
const fraction = x => x-Math.floor(x);

function hash(i,j,seed=0) {
  let h = Math.imul(i,1597334677) ^ Math.imul(j,3812015801) ^ Math.imul(seed,958689323);
  h = Math.imul(h ^ h>>>16, 0x85ebca6b);
  h = Math.imul(h ^ h>>>13, 0xc2b2ae35);
  return ((h ^ h>>>16)>>>0)/4294967296;
}
function noise(x,z,seed=0) {
  const ix=Math.floor(x), iz=Math.floor(z);
  const fx=fraction(x), fz=fraction(z);
  const tx=fx*fx*(3-2*fx), tz=fz*fz*(3-2*fz);
  return lerp(lerp(hash(ix,iz,seed),hash(ix+1,iz,seed),tx),
              lerp(hash(ix,iz+1,seed),hash(ix+1,iz+1,seed),tx),tz);
}
function random(seed) {
  let s=seed>>>0;
  return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
}
const pigment = (rgb,n) => [rgb[0]*n,rgb[1]*n,rgb[2]*n];

function topY(x,z) {
  // Broad, nearly planar bedding planes leave most of the crown quiet.
  const fold = .062*Math.abs(x*.36-z*.58+.21);
  return (edition?.relief ?? .867)+fold+.036*(noise(x*.79,z*.79,3)-.5)+.026*(noise(x*2.5,z*2.5,67)-.5)+
    .014*(noise(x*6,z*6,6)-.5)+.014*(noise(x*12.7,z*12.7,9)-.5)+.017*z;
}
function earthY(x,z) {
  return -(edition?.depth ?? .255)+.046*(noise(x*2.1,z*2.1,28)-.5)+.018*(noise(x*8,z*8,16)-.5);
}
function perimeter(x,z) {
  if(edition?.silhouette){
    // Signed distance to the authored plinth, including the steps around sounding courts.
    let inside=false, nearest=Infinity;
    const outline=edition.silhouette;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [ax,az]=outline[j],[bx,bz]=outline[i],dx=bx-ax,dz=bz-az;
      const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));
      nearest=Math.min(nearest,(x-ax-t*dx)**2+(z-az-t*dz)**2);
      if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
    }
    return (inside?1:-1)*Math.sqrt(nearest)+.036*(noise(4*x,4*z,12)-.5);
  }
  const radius=.22;
  const qx=Math.abs(x+.034*Math.sin(z*1.8))-HALF_X+radius;
  const qz=Math.abs(z+.028*Math.sin(x*1.7+.2))-HALF_Z+radius;
  const shape=Math.hypot(Math.max(0,qx),Math.max(0,qz))+Math.min(Math.max(qx,qz),0)-radius;
  // Two oblique fracture planes remove unequal corners from the sawn rectangle.
  const broad = Math.min(-shape, 3.97-.74*x-.80*z, 4.06+.74*x-.74*z, 3.78+.79*x+.82*z);
  return broad+.115*(noise(4*x,4*z,12)-.5)+.047*(noise(11*x,11*z,33)-.5)+.060*(noise(x,z,20)-.5);
}

const trace=edition?.path ?? sourceTrace.points.map(([u,v])=>({x:(u-.5)*6.38,z:(v-.5)*4.36}));
const carvedTrace=edition?trace:[{x:trace[0].x-.27,z:trace[0].z+.32},...trace,{x:trace.at(-1).x+.45,z:trace.at(-1).z-.07}];
const segments = carvedTrace.slice(1).map((b,i)=>{
  const a=carvedTrace[i],dx=b.x-a.x,dz=b.z-a.z;
  return {x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz)};
});
// A coarse lookup restricts exact segment comparisons to the neighbourhood of
// the groove. Distant material needs only a positive signed distance.
const buckets = new Map();
const bucketKey=(ix,iz)=>ix+32*iz;
for (const seg of segments) {
  const margin=.52;
  const x1=Math.floor((Math.min(seg.x,seg.x+seg.dx)-margin)*2), x2=Math.floor((Math.max(seg.x,seg.x+seg.dx)+margin)*2);
  const z1=Math.floor((Math.min(seg.z,seg.z+seg.dz)-margin)*2), z2=Math.floor((Math.max(seg.z,seg.z+seg.dz)+margin)*2);
  for(let iz=z1;iz<=z2;iz++) for(let ix=x1;ix<=x2;ix++) {
    const key=bucketKey(ix,iz);
    if(!buckets.has(key)) buckets.set(key,[]);
    buckets.get(key).push(seg);
  }
}
function distanceToLine(x,z) {
  let nearest2=9;
  const local=buckets.get(bucketKey(Math.floor(x*2),Math.floor(z*2))) || [];
  for(const seg of local) {
    const px=x-seg.x,pz=z-seg.z;
    const t=clamp((px*seg.dx+pz*seg.dz)*seg.inv);
    const rx=px-seg.dx*t, rz=pz-seg.dz*t;
    nearest2=Math.min(nearest2,rx*rx+rz*rz);
  }
  return Math.sqrt(nearest2);
}
function cut(x,z) {
  let clearance=distanceToLine(x,z)-CUT_WIDTH;
  for(const r of edition?.windows ?? []){
    const dx=Math.abs(x-r.x)-r.w/2,dz=Math.abs(z-r.z)-r.h/2;
    clearance=Math.min(clearance,Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz)));
  }
  for(const s of edition?.slots ?? []){
    const dx=s.b[0]-s.a[0],dz=s.b[1]-s.a[1];
    const t=clamp(((x-s.a[0])*dx+(z-s.a[1])*dz)/(dx*dx+dz*dz));
    clearance=Math.min(clearance,Math.hypot(x-s.a[0]-t*dx,z-s.a[1]-t*dz)-s.r);
  }
  return clearance-.014-.035*(noise(x*2.7,z*2.7,14)-.5)-.036*(noise(x*10,z*10,50)-.5);
}
function crownY(x,z) {
  const clearance=Math.min(perimeter(x,z),cut(x,z));
  const fault = noise(x*2.5+.4*z,z*2.7,71);
  const chip = smooth(.31,.82,fault);
  const bevel = .039+.22*chip;
  const heel = Math.max(0, 1-Math.max(0,clearance)/bevel);
  const breakDepth = .048+.18*chip;
  return topY(x,z) - heel*(breakDepth+.036*(noise(x*7,z*7,55)-.5));
}
function gradient(fn,x,z) {
  const e=.014;
  const dx=fn(x+e,z)-fn(x-e,z), dz=fn(x,z+e)-fn(x,z-e);
  const length=Math.hypot(dx,dz)||1;
  return [dx/length,dz/length];
}
function stationsOnLine() {
  // The standalone archival Bend keeps its original four fictional stations.
  // Edition stations are fitted independently in four non-overlapping stretches.
  // A turn, trial cut or sounding is a better stopping point than a fixed index.
  const cast=[{id:'graft',i:73,side:-1,band:1},{id:'lobo',i:120,side:-1,band:2},
    {id:'avo',i:29,side:1,band:0},{id:'console',i:153,side:1,band:3}];
  const landmarks=edition?[...edition.windows.map(r=>[r.x,r.z]),...edition.slots.map(s=>s.a)]:[];
  const placed=[];
  for(const {id,i,side,band} of cast){
    const start=edition?Math.round(trace.length*(.045+.238*band)):i;
    const end=edition?Math.round(trace.length*(.208+.238*band)):i;
    let best=null;
    for(let index=start;index<=end;index+=2){
      const a=trace[index-4],b=trace[index+4],q=trace[index];
      let interest=0;
      if(edition){
        const ux=q.x-a.x,uz=q.z-a.z,vx=b.x-q.x,vz=b.z-q.z;
        const cosine=(ux*vx+uz*vz)/Math.max(1e-9,Math.hypot(ux,uz)*Math.hypot(vx,vz));
        interest=.50*clamp(1-cosine,0,1);
        for(const [x,z] of landmarks)interest=Math.max(interest,.39*Math.exp(-Math.hypot(q.x-x,q.z-z)*2));
      }
      const len=Math.hypot(b.x-a.x,b.z-a.z)||1,tx=(b.x-a.x)/len,tz=(b.z-a.z)/len;
      for(const bank of edition?[side,-side]:[side]){
        const nx=-tz*bank,nz=tx*bank;
        let reach=.03;
        while(reach<1.65 && cut(q.x+nx*reach,q.z+nz*reach)<0)reach+=.009;
        const wallX=q.x+nx*reach,wallZ=q.z+nz*reach;
        const margin=perimeter(wallX+nx*.44,wallZ+nz*.44);
        let penalty=Math.max(0,-margin+.05)*8+Math.max(0,reach-.53)*2+(bank===side?0:.07)-interest;
        if(edition){
          penalty+=.004*Math.abs(index-(start+end)/2);
          for(const s of placed)penalty+=Math.max(0,.90-Math.hypot(wallX-s.wallX,wallZ-s.wallZ))*8;
        }
        if(best && best.penalty<=penalty)continue;
        best={penalty,station:{id,x:q.x,y:earthY(q.x,q.z),z:q.z,pathIndex:index,wallX,wallZ,nx,nz,tx,tz}};
      }
    }
    placed.push(best.station);
  }
  return placed;
}

function meshWriter() {
  const p=[],n=[],c=[],m=[];
  function tri(a,b,d,rgb,material) {
    const ax=b[0]-a[0], ay=b[1]-a[1], az=b[2]-a[2];
    const bx=d[0]-a[0], by=d[1]-a[1], bz=d[2]-a[2];
    const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    const len=Math.hypot(nx,ny,nz);
    if(len<1e-9) return;
    p.push(...a,...b,...d);
    // COLOR_0 must stay within the glTF unit interval, including bright pigment highlights.
    const scale=palette ? 1/Math.max(1,rgb[0],rgb[1],rgb[2]) : 1;
    for(let i=0;i<3;i++){n.push(nx/len,ny/len,nz/len);c.push(rgb[0]*scale,rgb[1]*scale,rgb[2]*scale);m.push(material);}
  }
  function quad(a,b,d,e,rgb,mat){tri(a,b,d,rgb,mat);tri(a,d,e,rgb,mat);}
  function slabBox(s, along, depth, y, w, d, h, rgb, mat) {
    const pt=(x,z,up)=>[s.x+s.tx*x+s.nx*z,up,s.z+s.tz*x+s.nz*z];
    const ring=(yy)=>[pt(along-w/2,depth-d/2,yy),pt(along+w/2,depth-d/2,yy),
      pt(along+w/2,depth+d/2,yy),pt(along-w/2,depth+d/2,yy)];
    const l=ring(y),u=ring(y+h);
    if(s.tx*s.nz-s.tz*s.nx>0){l.reverse();u.reverse();}
    quad(...u,rgb,mat);
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      quad(l[i],l[j],u[j],u[i],rgb,mat);
    }
  }
  function done(){return {positions:new Float32Array(p),normals:new Float32Array(n),colors:new Float32Array(c),materials:new Float32Array(m)};}
  return {tri,quad,slabBox,done};
}

// Clip adjacent triangles against the same signed fields. Intersections are
// shared geometrically by crown, floor and their vertical connecting faces.
function clip(poly,key,sign) {
  if(!poly.length) return [];
  const kept=[];
  let a=poly.at(-1);
  for(const b of poly) {
    const av=sign*a[key],bv=sign*b[key];
    if((av>=0)!==(bv>=0)) {
      const t=av/(av-bv);
      kept.push({x:lerp(a.x,b.x,t),z:lerp(a.z,b.z,t),edge:lerp(a.edge,b.edge,t),cut:lerp(a.cut,b.cut,t),[key]:0});
    }
    if(bv>=0) kept.push(b);
    a=b;
  }
  return kept;
}
const toward = (y,p) => [p.x,y,p.z];
function wallAt(q, isExterior, stations) {
  const grad=gradient(isExterior?perimeter:cut,q.x,q.z);
  let alcove=0;
  let alcoveN=grad;
  if(!isExterior) for(const station of stations) {
    const dx=q.x-station.wallX,dz=q.z-station.wallZ;
    const along=dx*station.tx+dz*station.tz,off=dx*station.nx+dz*station.nz;
    if(Math.abs(off)>.25||grad[0]*station.nx+grad[1]*station.nz<.10) continue;
    const inset=(1-smooth(.31,.42,Math.abs(along)))*(1-smooth(.14,.25,Math.abs(off)));
    if(inset>alcove){alcove=inset;alcoveN=[station.nx,station.nz];}
  }
  const low=earthY(q.x,q.z),high=crownY(q.x,q.z);
  const {x,z}=q;
  const face = noise(x*1.4+.52*z,z*1.7,61);
  const erosion = smooth(.18,.72,face);
  const pocket = noise(x*3.3,z*3.3,73);
  const slope = .12*(noise(x*1.15,z*.94,74)-.5)+.062*Math.sin(.9*x+.51*z);
  const points=STRATA.map(t=>{
    // Long correlated fractures form standing faces; local lenses undercut two
    // joints and die out along the length of the stone.
    const bow = Math.sin(Math.PI*t);
    const verticalBlock = .108*(noise(x*3.9 + t*.39,z*3.9-t*.29,57)-.5);
    const abrasion = .052*(noise(x*6.8+t*5.2,z*6.8-t*3,123)-.5);
    const seam = .091*erosion*(smooth(.14,.24,t)-smooth(.28,.38,t))+
      .065*smooth(.37,.82,pocket)*(smooth(.61,.65,t)-smooth(.70,.76,t));
    const inset = bow*(verticalBlock+abrasion+seam) + smooth(.76,.94,t)*(1-smooth(.94,1,t))*.040*erosion;
    const tunnel = alcove*.48*(1-smooth(.635,.69,t));
    const ripple = bow*slope+.032*bow*(noise(x*4+t*.81,z*4,75)-.5);
    return [x+grad[0]*inset+alcoveN[0]*tunnel,lerp(low,high,t)+ripple,z+grad[1]*inset+alcoveN[1]*tunnel];
  });
  return {grad,points,alcove,low};
}
function drawWall(w,a,b,exterior,stations) {
  const A=wallAt(a,exterior,stations), B=wallAt(b,exterior,stations);
  const sx=(a.x+b.x)*.5, sz=(a.z+b.z)*.5;
  const shade=noise(sx*12,sz*12,14)*.044;
  const cave=(A.alcove+B.alcove)*.5;
  const outside=exterior?1:.91;
  // Polygon order seen from above is consistent. Explicit outward orientation
  // keeps normals reliable even on compound edges at the exits.
  const dot=(b.z-a.z)*-A.grad[0]-(b.x-a.x)*-A.grad[1];
  function face(a0,b0,b1,a1,color,material) {
    if(dot<0) w.quad(b0,a0,a1,b1,color,material);
    else w.quad(a0,b0,b1,a1,color,material);
  }
  for(let i=0;i<STRATA.length-1;i++) {
    const t=(STRATA[i]+STRATA[i+1])*.5;
    const spot=noise(sx*1.4+.5*sz,sz*1.7,61);
    const joint=(smooth(.15,.23,t)-smooth(.29,.41,t))*smooth(.23,.8,spot);
    const patina=.054*(noise(sx*3+t*2.7,sz*3-t*.9,11)-.5);
    const value=(.82+.146*t-.15*joint+patina)*outside*(.974+shade);
    const shadow=exterior?1:(.72+.26*t)*(1-.6*cave*(1-smooth(.64,.72,t)));
    face(A.points[i+1],B.points[i+1],B.points[i],A.points[i],pigment(bedColor(t),value*shadow),1);
  }
  face(A.points[0],B.points[0],toward(B.low,b),toward(A.low,a),pigment(SEDIMENT,.65),2);
}
function baseWall(w,a,b) {
  const A=gradient(perimeter,a.x,a.z),B=gradient(perimeter,b.x,b.z);
  const levels=[0,.09,.21,.29,.35,.42,.57,.72,.80,.94,1];
  function ring(p,n,band) {
    const t=levels[band];
    const bow=Math.sin(t*Math.PI);
    const rubble=noise(p.x*2.1,p.z*2.1,86);
    const fissure=(smooth(.16,.29,t)-smooth(.35,.5,t))*.079*smooth(.20,.79,rubble);
    const block=.071*(noise(p.x*5+t*.83,p.z*5-t*.69,35)-.5);
    const ripple=bow*(.15*(noise(p.x*.95,p.z*1.3,34)-.5)+.038*(noise(p.x*4,p.z*4,49)-.5));
    const offset=(1-t)*.026+bow*(fissure+block);
    return [p.x+n[0]*offset,lerp(BOTTOM,earthY(p.x,p.z),t)+ripple,p.z+n[1]*offset];
  }
  w.tri([0,BOTTOM,0],ring(b,B,0),ring(a,A,0),pigment(ROCK,.61),1);
  for(let i=0;i<levels.length-1;i++){
    const a0=ring(a,A,i),a1=ring(a,A,i+1),b0=ring(b,B,i),b1=ring(b,B,i+1);
    const t=(levels[i]+levels[i+1])*.5, x=(a.x+b.x)*.5,z=(a.z+b.z)*.5;
    const carbon=(smooth(.1,.28,t)-smooth(.39,.52,t))*(.70+.30*noise(x*1.4,z*1.8,92));
    const rgb=pigment(bedColor(t),.725+.085*t-.17*carbon+.05*(noise(x*4+t*.72,z*4,99)-.5));
    // Clip polygon is wound upward and traverses the exterior clockwise in x/z.
    w.quad(a0,b0,b1,a1,rgb,1);
  }
}
function triangulateSurface(w,poly,soil,seed) {
  if(poly.length<3)return;
  const calc=soil?earthY:crownY;
  const pt=poly.map(q=>toward(calc(q.x,q.z),q));
  for(let i=1;i<pt.length-1;i++){
    const x=(pt[0][0]+pt[i][0]+pt[i+1][0])/3, z=(pt[0][2]+pt[i][2]+pt[i+1][2])/3;
    const variation=.976+.023*noise(x*6,z*6,8)+.016*(hash(seed,i,19)-.5);
    const value=soil?(.79+.20*smooth(0,.23,-cut(x,z)))*variation:variation;
    w.tri(pt[0],pt[i],pt[i+1],pigment(soil?SEDIMENT:CROWN,value),soil?2:0);
  }
}
function sculptStone(w,stations) {
  const nx=102,nz=76,dx=6.8/nx,dz=4.96/nz;
  const grid=[];
  for(let j=0;j<=nz;j++) for(let i=0;i<=nx;i++){
    const x=-3.4+dx*(i+(hash(i,j,11)-.5)*.36);
    const z=-2.48+dz*(j+(hash(i,j,14)-.5)*.36);
    grid.push({x,z,edge:perimeter(x,z),cut:cut(x,z)});
  }
  function drawTriangle(a,b,c,index) {
    if(a.edge<0&&b.edge<0&&c.edge<0) return;
    const inside=clip([a,b,c],'edge',1);
    if(inside.length<3)return;
    for(let i=0;i<inside.length;i++) {
      const u=inside[i],v=inside[(i+1)%inside.length];
      if(u.edge===0&&v.edge===0) baseWall(w,u,v);
    }
    const top=clip(inside,'cut',1),floor=clip(inside,'cut',-1);
    triangulateSurface(w,top,false,index);
    triangulateSurface(w,floor,true,index);
    for(let i=0;i<top.length;i++) {
      const u=top[i],v=top[(i+1)%top.length];
      if(u.edge===0&&v.edge===0) drawWall(w,u,v,true,stations);
      if(u.cut===0&&v.cut===0) drawWall(w,u,v,false,stations);
    }
  }
  for(let j=0;j<nz;j++) for(let i=0;i<nx;i++){
    const a=j*(nx+1)+i,b=a+1,d=a+nx+1,c=d+1;
    if((i+j)%2) {
      drawTriangle(grid[a],grid[d],grid[c],a);
      drawTriangle(grid[a],grid[c],grid[b],b);
    } else {
      drawTriangle(grid[a],grid[d],grid[b],a);
      drawTriangle(grid[d],grid[c],grid[b],b);
    }
  }
}
// Small fracture lines are finite tapered surface fissures. A fixed seed keeps
// them attached to this edition as visitors move the camera.
function fractures(w) {
  const rand=random(19491);
  function crack(x,z,heading,steps,width) {
    for(let j=0;j<steps;j++) {
      const turn=(rand()-.5)*.9;
      heading+=turn;
      const distance=.036+rand()*.053;
      const dx=Math.cos(heading)*distance,dz=Math.sin(heading)*distance;
      const nextX=x+dx,nextZ=z+dz;
      const size=width*(1-(j+.25)/steps);
      if(Math.min(perimeter(x,z),cut(x,z),perimeter(nextX,nextZ),cut(nextX,nextZ))>.10) {
        const ox=-dz/distance*size,oz=dx/distance*size;
        const point=(u,v)=>[u,crownY(u,v)+.006,v];
        w.quad(point(x-ox,z-oz),point(x+ox,z+oz),point(nextX+ox*.65,nextZ+oz*.65),point(nextX-ox*.65,nextZ-oz*.65),INK,5);
      }
      x=nextX;z=nextZ;
    }
  }
  for(let i=0;i<56;i++)crack((rand()-.5)*6.3,(rand()-.5)*4.45,rand()*Math.PI*2,4+Math.floor(rand()*15),.0015+rand()*.0053);
}

function gravel(w) {
  const rand=random(201611);
  for(let i=0;i<2100;i++) {
    const x=(rand()-.5)*6.6,z=(rand()-.5)*4.7;
    if(cut(x,z)>-.015||perimeter(x,z)<.03)continue;
    const radius=.011+Math.pow(rand(),2.9)*.062;
    const y=earthY(x,z)+.005;
    const top=[x+radius*.065,y+radius*(.4+rand()*.54),z];
    const points=[];
    const k=4+Math.floor(rand()*3);
    const phase=rand()*7;
    for(let j=0;j<k;j++){
      const a=phase+j*2*Math.PI/k,r=radius*(.67+.3*rand());
      points.push([x+r*Math.cos(a),y-.003,z+r*Math.sin(a)*.71]);
    }
    const tint=.59+rand()*.45;
    for(let j=0;j<k;j++)w.tri(points[(j+1)%k],points[j],top,pigment(ROCK,tint*(.95+.05*rand())),1);
  }
}
function wallLamp(w,s,depth) {
  const floor=s.y, along=.052;
  const brass=[.365,.279,.180], cast=[.188,.176,.151];
  // Four collars hold a convex amber lens. The cage is visible in silhouette
  // at a distance and casts very fine shadows over the sitting board.
  const foot=depth-.050;
  const position=(u,y,d)=>[s.x+s.tx*u+s.nx*d,floor+y,s.z+s.tz*u+s.nz*d];
  const turned=(a,b,r0,r1,color,mat)=>{
    const point=(y,r,i)=>position(along+Math.sin(i*Math.PI/6)*r,y,foot+Math.cos(i*Math.PI/6)*r*.79);
    for(let i=0;i<12;i++){
      const verts=[point(a,r0,i),point(a,r0,i+1),point(b,r1,i+1),point(b,r1,i)];
      if(s.tx*s.nz-s.tz*s.nx<0)verts.reverse();
      w.quad(...verts,color,mat);
    }
  };
  w.slabBox(s,along,depth+.008,floor+.35,.079,.032,.128,cast,5);
  w.slabBox(s,along,depth-.012,floor+.36,.044,.050,.014,brass,5);
  turned(.355,.370,.031,.036,cast,5);
  turned(.370,.381,.036,.027,brass,5);
  turned(.381,.394,.020,.025,[1,.65,.29],4);
  turned(.394,.425,.025,.024,[1,.65,.29],4);
  turned(.425,.438,.024,.017,[1,.65,.29],4);
  turned(.437,.444,.035,.038,cast,5);
  turned(.444,.464,.046,.019,brass,5);
  turned(.464,.470,.019,.004,cast,5);
  for(const u of [-.019,0,.019]) {
    w.slabBox(s,along+u,foot-(u===0?.022:.017),floor+.377,.004,.006,.060,cast,5);
  }
  for(const y of [.393,.423])turned(y,y+.003,.028,.028,brass,5);
  for(const u of [-.033,.033])for(const y of [.360,.465]){
    w.slabBox(s,along+u,depth-.012,floor+y,.006,.009,.006,brass,5);
  }
  return {x:s.x+s.tx*along+s.nx*(foot-.028),y:floor+.411,z:s.z+s.tz*along+s.nz*(foot-.028)};
}

function threshold(w) {
  // Three worn slabs sit within the end of the cut, and finish below ankle height
  // relative to the walk camera. Their sides are broken on the exposed edge.
  const end=trace.at(-1), before=trace.at(-7);
  const dx=before.x-end.x,dz=before.z-end.z,length=Math.hypot(dx,dz);
  const tx=dx/length,tz=dz/length,nx=-tz,nz=tx;
  for(let step=0;step<3;step++) {
    const offset=.042+.141*step, half=.203-.013*step;
    const x=end.x+tx*offset,z=end.z+tz*offset;
    const base=earthY(x,z)-.012, top=base+.046+.048*step;
    const point=(a,b,y)=>[x+tx*a+nx*b,y,z+tz*a+nz*b];
    const corners=[[.074,-half],[-.040,-half],[-.075,-half+.032],[-.074,.018],[-.061,half-.026],[-.038,half],[.064,half]].reverse();
    const low=corners.map(([a,b])=>point(a,b,base));
    const up=corners.map(([a,b])=>point(a+.004,b*.995,top+.009*noise(13*a,12*b,step)));
    const col=pigment(ROCK,.73+.04*step);
    const center=point(0,0,top+.002);
    for(let i=0;i<corners.length;i++){
      const j=(i+1)%corners.length;
      w.tri(up[j],up[i],center,col,1);
      w.quad(low[i],up[i],up[j],low[j],pigment(col,.84),1);
    }
  }
}

function installations(w,stations) {
  const lamps=[];
  for(const s of stations) {
    const floor=s.y;
    const reach=(s.wallX-s.x)*s.nx+(s.wallZ-s.z)*s.nz;
    const back=reach+.35;
    installWallBoard(w,s,reach,edition?.resident.slot);
    // Three individually cut boards share two trestles and a lower stretcher.
    for(let i=0;i<3;i++){
      const depth=reach+.125+i*.062, width=[.508,.491,.498][i], tint=[.88,1,.935][i];
      w.slabBox(s,i===1?.005:0,depth,floor+.154,width,.057,.037,pigment(TIMBER,tint),3);
      for(const sign of [-1,1]) w.slabBox(s,.187*sign,depth,floor+.1915,.006,.008,.002,pigment(IRON,.83),5);
    }
    for(const sign of [-1,1]) {
      w.slabBox(s,sign*.185,reach+.184,floor+.127,.040,.185,.03,pigment(TIMBER,.78),3);
      for (const d of [.134,.234])w.slabBox(s,sign*.185,reach+d,floor-.004,.027,.035,.136,pigment(TIMBER,.82),3);
    }
    w.slabBox(s,0,reach+.184,floor+.047,.397,.019,.022,pigment(TIMBER,.72),3);
    lamps.push(wallLamp(w,s,back));
    // Thin exposed stones spill out from the sitting recess.
    for(let i=0;i<2;i++)w.slabBox(s,.218,reach+.055-i*.073,floor-.002,.19,.076,.082-i*.035,pigment(ROCK,.74),1);
  }
  threshold(w);
  const stains=[{x:.70,z:1.14,angle:-.50},{x:-2.52,z:-1.50,angle:1.68}];
  for(const stain of stains){
    const tx=Math.cos(stain.angle),tz=Math.sin(stain.angle),s={...stain,tx,tz,nx:-tz,nz:tx};
    if(Math.min(perimeter(s.x,s.z),cut(s.x,s.z))>.22) {
      const y=crownY(s.x,s.z)+.006;
      w.slabBox(s,0,0,y,.26,.014,.006,[.37,.17,.105],5);
    }
  }
  return lamps;
}

  const writer=meshWriter(),stations=stationsOnLine();
  sculptStone(writer,stations);
  fractures(writer);
  gravel(writer);
  const lamps=installations(writer,stations);
  if(edition)fitStudio(writer,stations.find(s=>s.id===edition.resident.slot),edition);
  const path=trace.map(({x,z})=>({x,y:earthY(x,z),z}));
  return {...writer.done(),stations,path,lamps};
}
