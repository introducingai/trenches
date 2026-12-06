import { sourceTrace } from './source.mjs';
import { pigmentForEdition } from './edition-pigments.mjs';

// The paper theatre uses three coordinate systems: ground plan, relief projection,
// and upright screen-printed figures. Surface marks stay attached to their plot.
const INK = '#171b19';
const IVORY = '#e3debe';
const ORANGE = '#fa8854';
const PALE = '#bcbda1';
// The unnumbered Bend set wears the Foundry pigment of the displayed study, 0003.
const bendPigment = pigmentForEdition(3);

// The archivist's crop is drawn unprojected in source view. The inhabited
// performance prints exactly the same polyline on the top of the stage.
const mappedTracks = [sourceTrace.points.map(([x,y])=>[x*2-1,y*2-1])];

const stations = [
  { id:'graft', name:'DR. GRAFT', u:-.64, v:-.39 },
  { id:'lobo', name:'LOBO', u:.10, v:-.67 },
  { id:'avo', name:'AVÓZINHA', u:-.61, v:.59 },
  { id:'console', name:'CONSOLE', u:.71, v:.08 }
];

function random(seed) {
  let n = seed >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

function path(ctx, points, {fill, stroke, width=1, close=false}={}) {
  if (!points.length) return;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const p of points.slice(1)) ctx.lineTo(...p);
  if (close || fill) ctx.closePath();
  if (fill) { ctx.fillStyle=fill; ctx.fill(); }
  if (stroke) { ctx.lineWidth=width; ctx.strokeStyle=stroke; ctx.stroke(); }
}
function ellipse(ctx,x,y,rx,ry,fill,stroke,width=1) {
  ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);
  if (fill) {ctx.fillStyle=fill;ctx.fill();}
  if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
}
function box(ctx,x,y,w,h,fill,stroke) {
  if (fill) {ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);}
  if (stroke) {ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x,y,w,h);}
}
function line(ctx,points,color,width=1) { path(ctx,points,{stroke:color,width}); }
function shape(ctx,points,fill,stroke=INK,width=1.5) { path(ctx,points,{fill,stroke,width}); }
function jitteredPerimeter() {
  const rnd=random(53635);
  const corners=[[-.91,-.98],[.82,-.98],[.99,-.81],[.99,.79],[.84,.97],[-.86,.97],[-.99,.79],[-.99,-.78]];
  const points=[];
  for(let i=0;i<corners.length;i++) {
    const [a,b]=corners[i], [c,d]=corners[(i+1)%corners.length];
    const n=Math.ceil(Math.hypot(c-a,d-b)*13);
    for(let j=0;j<n;j++) {
      const t=j/n;
      points.push([a+(c-a)*t+(rnd()-.5)*.017,b+(d-b)*t+(rnd()-.5)*.023]);
    }
  }
  return points;
}
const perimeter=jitteredPerimeter();

function surface(u,v) {
  return .25*Math.sin(u*4.3+v*1.3)+.19*Math.cos(v*3.4-u*1.6)
    +.19*Math.sin(u*5-v*5.6)+.06*Math.cos(u*12.8+v*5.4)
    +.022*Math.sin(v*23.4+u*14.7) + .18*u - .08*v;
}
function contourPaths() {
  // Fixed marching squares noise field, also visible in the source impression.
  const paths=[];
  const N=72;
  const height=Array.from({length:N+1},(_,i)=>Array.from({length:N+1},(_,j)=>surface(i*2/N-1,j*2/N-1)));
  for(let z=-.72,level=0;z<.94;z+=.053,level++) {
    const lines=[];
    for(let i=0;i<N;i++) for(let j=0;j<N;j++) {
      const values=[height[i][j],height[i+1][j],height[i+1][j+1],height[i][j+1]];
      const points=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]];
      const hits=[];
      for(let k=0;k<4;k++) {
        const l=(k+1)%4, a=values[k], b=values[l];
        if((a<z)===(b<z))continue;
        const t=(z-a)/(b-a);
        hits.push([(points[k][0]+(points[l][0]-points[k][0])*t)*2/N-1,
                   (points[k][1]+(points[l][1]-points[k][1])*t)*2/N-1]);
      }
      for(let k=0;k+1<hits.length;k+=2) lines.push([hits[k],hits[k+1]]);
    }
    paths.push({heavy:level%4===0,lines});
  }
  return paths;
}
const contours=contourPaths();

function rubble(ctx,p,k,rnd) {
  for(let j=0;j<1900;j++) {
    const u=rnd()*2-1,v=rnd()*2-1;
    const [x,y]=p(u,v);
    const h=surface(u,v);
    const w=(j%9===0?3.1:1.15)*k*(.4+rnd());
    ctx.fillStyle = j%6===0 ? bendPigment.edge+'74' : bendPigment.ink+(h>0?'69':'42');
    ctx.fillRect(x,y,w,Math.max(.5,k*.8));
  }
}
function fieldPlate(ctx,p,k,tracks) {
  const rnd=random(8302), cut=17*k;
  const top=perimeter.map(([u,v])=>p(u,v));
  const bottom=top.map(([x,y],i)=>[x,y+cut+(i%5)*.55*k]);
  ctx.save();
  ctx.shadowBlur=12*k;ctx.shadowOffsetY=5*k;ctx.shadowColor='rgba(0,0,0,.65)';
  path(ctx,bottom,{fill:bendPigment.floor,stroke:bendPigment.ink,width:3*k,close:true});
  ctx.restore();
  for(let i=0;i<top.length;i++) {
    const j=(i+1)%top.length;
    if(top[j][0]>top[i][0])continue;
    path(ctx,[top[i],top[j],bottom[j],bottom[i]],{fill:i%4===0?bendPigment.floor:bendPigment.ink});
    const [x,y]=top[i],[xx,yy]=top[j];
    for(let n=0;n<4;n++) {
      const t=(n+rnd()*.6)/4;
      const sx=x+(xx-x)*t,sy=y+(yy-y)*t;
      line(ctx,[[sx,sy+k],[sx-k*rnd()*2,sy+cut*(.4+.6*rnd())]],n===1?bendPigment.seam:bendPigment.floor,k*.87);
    }
  }
  path(ctx,top,{fill:bendPigment.surface,stroke:bendPigment.edge,width:k,close:true});
  ctx.save();
  path(ctx,top,{close:true});ctx.clip();
  const hi=p(-1,-1),lo=p(1,1);
  const gradient=ctx.createLinearGradient(hi[0],hi[1],lo[0],lo[1]);
  gradient.addColorStop(0,bendPigment.ink+'66');gradient.addColorStop(.47,bendPigment.surface);gradient.addColorStop(1,bendPigment.floor+'8a');
  ctx.fillStyle=gradient;ctx.fillRect(-2000,-2000,6000,6000);
  for(const band of contours) {
    ctx.beginPath();
    for(const [a,b] of band.lines){ctx.moveTo(...p(...a));ctx.lineTo(...p(...b));}
    ctx.lineWidth=k*(band.heavy?1.1:.54);ctx.strokeStyle=band.heavy?bendPigment.ink+'83':bendPigment.ink+'44';ctx.stroke();
  }
  rubble(ctx,p,k,rnd);
  // Retaining timbers turn a narrow line on paper into a tangible cut in the set.
  for(const route of tracks) {
    const points=route.map(([u,v])=>p(u,v));
    const w=7;
    ctx.lineJoin='round';ctx.lineCap='round';
    line(ctx,points,bendPigment.seam,(w+3)*k);
    line(ctx,points,bendPigment.ink,w*k);
    line(ctx,points.map(([x,y])=>[x,y+2*k]),bendPigment.floor,(w-3.7)*k);
    for(let m=1;m<points.length;m++) {
      const [x,y]=points[m-1],[xx,yy]=points[m];
      const length=Math.hypot(xx-x,yy-y);if(length===0)continue;
      const nx=-(yy-y)/length,ny=(xx-x)/length;
      for(let t=4*k;t<length-2*k;t+=5*k) {
        const sx=x+(xx-x)*t/length, sy=y+(yy-y)*t/length+1.6*k;
        line(ctx,[[sx-nx*2.3*k,sy-ny*2.3*k],[sx+nx*2.3*k,sy+ny*2.3*k]],rnd()>.35?bendPigment.edge:bendPigment.ink,k*.82);
      }
    }
  }
  ctx.restore();ctx.lineJoin='round';ctx.lineCap='round';
}

function groundShadow(ctx,k,fn){
  ctx.save();ctx.scale(k,k);ellipse(ctx,1,-1,23,5,'rgba(15,20,16,.43)');fn();ctx.restore();
}

function kitchen(ctx) {
  // A four-legged field table, enamel soup pot and circular dishes.
  line(ctx,[[-30,-3],[-30,-17],[15,-13],[15,1]],'#dad5ae',2.5);
  line(ctx,[[-19,-9],[-19,-23],[24,-18],[24,-4]],'#252b22',3);
  shape(ctx,[[-37,-18],[-24,-25],[26,-19],[13,-12]],'#b6aa79');
  line(ctx,[[-22,-21],[7,-17]],'#eae0b5',1);
  shape(ctx,[[-24,-24],[-23,-31],[-10,-30],[-10,-23]],'#3b4539');
  ellipse(ctx,-17,-30,7,2,'#d6c89e',INK);ellipse(ctx,5,-19,5,1.7,'#e2ddbd');
  line(ctx,[[-17,-35],[-19,-39],[-17,-43]],'#c4c2a6',1);line(ctx,[[-12,-34],[-11,-38]],'#c4c2a6',1);
}
function stationProps(ctx,id) {
  if(id==='avo'){kitchen(ctx);return;}
  if(id==='lobo'){
    line(ctx,[[-27,1],[-24,-59],[-16,-1]],'#c5c6aa',1.7);
    for(let y=-46;y<-7;y+=9)line(ctx,[[-25,y],[-20,y+7],[-25,y+7]],'#acad91',.9);
    line(ctx,[[-24,-58],[-24,-73]],'#e1cba0',1);
    shape(ctx,[[-24,-69],[-7,-65],[-24,-62]],ORANGE);
    shape(ctx,[[4,-3],[3,-16],[24,-19],[28,-7]],'#77795f');
    for(let n=0;n<3;n++)line(ctx,[[7,-12+2*n],[22,-14+2*n]],'#282d24',1.3);
    return;
  }
  if(id==='graft'){
    // A fabric work canopy. Its open front leaves the medic in view.
    line(ctx,[[-37,0],[-37,-25],[-5,-37],[17,-24],[17,-2]],'#343b2f',3);
    line(ctx,[[-37,0],[-37,-26]],'#ccc4a0',1.5); line(ctx,[[17,0],[17,-24]],'#c5ba93',1.5);
    shape(ctx,[[-47,-26],[-24,-43],[-2,-40],[25,-27],[-1,-19]],'#999e7d');
    shape(ctx,[[-47,-26],[-24,-43],[-2,-40],[-19,-22]],'#c3bf96');
    for(let a=-34;a<-16;a+=4)line(ctx,[[a,-30],[a+12,-40]],'#8b8c71',.7);
    line(ctx,[[-36,-24],[-43,-2]],'#7b8061');line(ctx,[[16,-25],[26,-1]],'#83886f');return;
  }
  // A low filing cabinet below an archive mast.
  shape(ctx,[[-26,0],[-26,-18],[-8,-24],[11,-17],[11,-2],[-8,5]],'#777b66');
  shape(ctx,[[-26,-18],[-8,-24],[11,-17],[-8,-12]],'#b2b199');
  line(ctx,[[-8,-11],[-8,3]],'#353c32',1.5);
  for(let y=-8;y<1;y+=4)line(ctx,[[-23,y-6],[-10,y-1]],'#464c3e',1);
  line(ctx,[[-19,-13],[-14,-12]],'#d2ceaa',1);
}

function resident(ctx,id) {
  // Reflect the silhouette, clothes, and signature object of each original cast member.
  if(id==='lobo'){
    shape(ctx,[[-7,-15],[-9,-3],[-14,-1],[-5,0],[1,-12]],'#928e78');
    shape(ctx,[[3,-17],[6,-4],[3,-1],[12,-1],[9,-17]],'#c6c0a1');
    shape(ctx,[[-9,-36],[-15,-25],[-9,-13],[4,-12],[9,-25],[4,-36]],'#6d715c');
    shape(ctx,[[-5,-34],[-4,-44],[-10,-50],[-1,-48],[3,-55],[6,-47],[13,-46],[16,-42],[9,-38],[5,-36],[5,-31]],'#c1c1a7');
    shape(ctx,[[0,-48],[3,-54],[4,-46]],'#41473d');
    ellipse(ctx,7,-45,1.25,1.25,INK);box(ctx,14,-44,3,2,INK);
    line(ctx,[[-10,-29],[-18,-18],[-23,-21]],'#b8b89c',3.1);
    line(ctx,[[3,-28],[12,-23],[15,-33]],'#dad2ab',2.8);
    for(let i=0;i<3;i++){
      ctx.save();ctx.translate(8+i*4,-30-(i%2)*2);ctx.rotate((i-1)*.18);
      box(ctx,-2.4,-5.4,4.8,8.8,'#242c26',PALE);box(ctx,-1.3,-4,2.6,3.5,i===1?ORANGE:'#a1bc9b');ctx.restore();
    }
  } else if(id==='graft'){
    shape(ctx,[[-10,-18],[-9,-2],[-14,0],[-4,0],[0,-14],[4,-2],[12,-1],[9,-5],[9,-18]],'#444d41');
    shape(ctx,[[-10,-37],[-16,-26],[-11,-18],[13,-17],[15,-26],[8,-38]],'#a2b297');
    line(ctx,[[-4,-36],[0,-29],[6,-37]],'#495645',1.4);
    shape(ctx,[[-9,-52],[-8,-40],[-3,-36],[7,-37],[10,-43],[10,-53]],'#cfbc91');
    shape(ctx,[[-12,-51],[-8,-57],[6,-58],[13,-52],[8,-50]],'#c7c8a2');
    line(ctx,[[-7,-46],[-1,-46]],INK,1.5);line(ctx,[[2,-46],[8,-47]],INK,1.5);
    shape(ctx,[[-7,-41],[-2,-37],[6,-38],[9,-42]],'#e1dfbd');
    line(ctx,[[-14,-25],[-7,-22],[-1,-26]],'#d3d3ad',4);
    line(ctx,[[12,-25],[7,-25],[2,-26]],'#c8cba8',4);
  } else if(id==='avo'){
    shape(ctx,[[-8,-11],[-7,-1],[-14,-1],[-12,-5]],'#474b3b');
    shape(ctx,[[3,-11],[7,-1],[14,-1],[11,-5]],'#565742');
    shape(ctx,[[-7,-32],[-17,-10],[-15,-6],[15,-6],[18,-10],[7,-34]],'#9b8665');
    shape(ctx,[[0,-35],[-10,-32],[-15,-19],[-4,-24],[6,-16],[14,-20],[10,-32]],'#d6a980');
    for(let n=0;n<6;n++)line(ctx,[[-11+n*3,-29],[-15+n*4,-22]],'#847e62',.9);
    ellipse(ctx,0,-41,9,11,'#dbc098',INK,1.6);ellipse(ctx,-5,-53,5,4.9,'#d4d1b3',INK,1.4);
    shape(ctx,[[-10,-43],[-10,-50],[-4,-52],[3,-51],[8,-47],[3,-47],[-1,-49]],'#d4d1b3');
    ellipse(ctx,-3.5,-43.6,3.5,3.4,'#c8baa0',INK,1.4);ellipse(ctx,4.4,-43.6,3.5,3.4,'#c8baa0',INK,1.4);
    line(ctx,[[-.3,-44],[1.4,-44]],INK,1);line(ctx,[[1,-37],[4,-37.5]],'#886f53',1);
    line(ctx,[[-7,-23],[-1,-20],[7,-24]],'#d4bc97',3);
    box(ctx,6,-30,4,7,'#474b3d',PALE);
  } else {
    ellipse(ctx,-8,-2,3.2,2.4,'#232a24',PALE);ellipse(ctx,8,-1,3,2.5,'#232a24',PALE);
    line(ctx,[[-12,-4],[0,-7],[12,-4]],'#b7ba9e',2);line(ctx,[[0,-7],[0,-24]],'#d4d3b2',2.8);
    shape(ctx,[[-12,-34],[-12,-48],[10,-49],[13,-45],[12,-30],[-8,-28]],'#afb29b');
    shape(ctx,[[-12,-48],[-6,-53],[15,-52],[10,-48]],'#d2d0b0');
    shape(ctx,[[10,-48],[15,-52],[17,-35],[12,-30]],'#717863');
    box(ctx,-9,-45,16,11,'#313e35');line(ctx,[[-7,-40],[-4,-40],[-3,-43],[-1,-36],[1,-41],[5,-41]],'#d6dc9d',1);
    box(ctx,7,-32,2,1,ORANGE);
    line(ctx,[[12,-33],[20,-25],[18,-12],[23,-8]],'#394638',2.2);
  }
}

function prop(ctx,motif){
  if(motif==='bowl'){
    shape(ctx,[[-7,-3],[-5,0],[-2,2],[3,2],[7,-3]],'#dcd2a6');
    ellipse(ctx,0,-3,7,2.1,'#78634d','#e2d7ac',1);
  } else if(motif==='radio') {
    box(ctx,-6,-7,13,9,'#c3ac83',INK);line(ctx,[[-4,-7],[-8,-15]],IVORY,1.2);
    ellipse(ctx,2,-3,2,2,'#3c453a');line(ctx,[[-4,-3],[-1,-3]],'#735944');
  } else if(motif==='chair'){
    line(ctx,[[-5,2],[-4,-6],[5,-5],[6,2]],IVORY,1.5);line(ctx,[[4,-5],[6,-13]],IVORY,1.5);
    shape(ctx,[[-6,-6],[-2,-8],[7,-7],[3,-5]],'#ac926e');shape(ctx,[[0,-14],[8,-14],[7,-11],[-1,-11]],'#beae88');
  } else {
    line(ctx,[[-5,2],[-5,-15]],'#dbd2ad',1.7);
    shape(ctx,[[-5,-15],[9,-13],[5,-8],[-5,-10]],ORANGE);
  }
}

const backgrounds=new WeakMap();
function makeLayer(canvas,w,h) {
  const layer=canvas.ownerDocument?.createElement('canvas')
    ?? (typeof OffscreenCanvas==='function'?new OffscreenCanvas(w,h):null);
  if(layer){layer.width=w;layer.height=h;}
  return layer;
}
function drawPaper(ctx,w,h,k) {
  ctx.fillStyle='#242923';ctx.fillRect(0,0,w,h);
  const wash=ctx.createRadialGradient(w*.48,h*.45,1,w*.48,h*.45,Math.max(w,h)*.68);
  wash.addColorStop(0,'#32392e');wash.addColorStop(.7,'#262b24');wash.addColorStop(1,'#1d221e');
  ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
  const rnd=random(300);
  for(let i=0;i<Math.min(7000,w*h/58);i++){
    const x=rnd()*w,y=rnd()*h;
    ctx.fillStyle=i%4===0?'rgba(211,218,177,.11)':'rgba(8,15,11,.20)';
    ctx.fillRect(x,y,.4+rnd()*1.1,.5+rnd()*.8);
  }
  // Sparse half-cross register marks outside the block, as on a proof print.
  const gap=Math.max(44,60*k);
  ctx.strokeStyle='rgba(206,208,168,.15)';ctx.lineWidth=.7;
  ctx.beginPath();
  for(let x=gap*.65;x<w;x+=gap)for(let y=gap*.7;y<h;y+=gap) {
    ctx.moveTo(x-2.5,y);ctx.lineTo(x+2.5,y);ctx.moveTo(x,y-2.5);ctx.lineTo(x,y+2.5);
  }
  ctx.stroke();
}

function sourcePrint(ctx,w,h,k) {
  // Preserve the crop's native proportions and scan orientation. Invented
  // relief, performance scenery, and station locations belong to inhabited view.
  const ratio=sourceTrace.crop.width/sourceTrace.crop.height;
  const pw=Math.min(w*.88,h*.83*ratio),ph=pw/ratio;
  const x=(w-pw)/2,y=(h-ph)/2;
  const proj=([u,v])=>[x+u*pw,y+v*ph];
  ctx.save();
  ctx.shadowBlur=14*k;ctx.shadowColor='rgba(8,12,8,.35)';ctx.shadowOffsetY=4*k;
  box(ctx,x,y,pw,ph,'#444b3c');ctx.restore();
  ctx.save();
  ctx.beginPath();ctx.rect(x,y,pw,ph);ctx.clip();
  const rnd=random(8853);
  for(let i=0;i<Math.min(7000,pw*ph/24);i++){
    ctx.fillStyle=i%4===0?'rgba(215,212,174,.2)':'rgba(18,24,16,.18)';
    ctx.fillRect(x+rnd()*pw,y+rnd()*ph,.6+rnd()*.8,.6+rnd()*.8);
  }
  ctx.lineWidth=.65;
  for(let i=0;i<=9;i++){
    const xx=x+i*pw/9;
    line(ctx,[[xx,y],[xx,y+ph]],'rgba(209,213,178,.14)',.65);
  }
  for(let i=0;i<=6;i++){
    const yy=y+i*ph/6;
    line(ctx,[[x,yy],[x+pw,yy]],'rgba(209,213,178,.14)',.65);
  }
  const pts=sourceTrace.points.map(proj);
  ctx.lineCap='round';ctx.lineJoin='round';
  line(ctx,pts,'rgba(18,25,18,.48)',5*k);
  line(ctx,pts,'#f0d7a9',2.3*k);
  for(const [xx,yy] of [pts[0],pts[pts.length-1]]) {
    ellipse(ctx,xx,yy,3.4*k,3.4*k,'#444b3c',ORANGE,1.5*k);
  }
  ctx.restore();
  // Four registration marks define the bounds of the transcribed crop.
  for(const [xx,yy,dx,dy] of [[x,y,1,1],[x+pw,y,-1,1],[x,y+ph,1,-1],[x+pw,y+ph,-1,-1]]) {
    line(ctx,[[xx,yy+dy*9*k],[xx,yy],[xx+dx*9*k,yy]],'#b2b69a',k);
  }
}

function stamp(ctx,x,y,name,active,selected,fs,ww) {
  ctx.save();ctx.font='600 '+fs+'px "Courier New", monospace';ctx.textBaseline='middle';
  const tw=Math.ceil(ctx.measureText(name).width+14),left=Math.max(3,Math.min(ww-tw-3,x-tw/2));
  box(ctx,left,y,tw,fs+6,selected?'#ec8652':active?'#292e25':'#3e453a');
  box(ctx,left,y,2,fs+6,selected?IVORY:active?'#d6bc90':'#828774');
  ctx.fillStyle=selected?'#20261d':active?IVORY:'#c1c2a8';ctx.fillText(name,left+7,y+(fs+6)/2+.4);ctx.restore();
}

export function drawField(canvas,state={},options={}) {
  const rect=canvas.getBoundingClientRect();
  const w=Math.round(rect.width),h=Math.round(rect.height);
  if(!w||!h)return [];
  const dpr=Math.min(2,globalThis.devicePixelRatio||1);
  const bw=Math.round(w*dpr),bh=Math.round(h*dpr);
  if(canvas.width!==bw||canvas.height!==bh){canvas.width=bw;canvas.height=bh;}
  const ctx=canvas.getContext('2d');if(!ctx)return [];
  const {source=false,selected=null}=options;
  const k=Math.max(.70,Math.min(w/740,h/380,1.65));
  const sx=w*.46,sy=Math.min(h*.345,w*.285);
  const ox=w*.5,oy=h*.53;
  const p=(u,v)=>[ox+sx*(u*.64-v*.36),oy+sy*(u*.35+v*.65)];
  const tracks=options.tracks ?? mappedTracks;
  let cache=backgrounds.get(canvas);
  if(!cache||cache.bw!==bw||cache.bh!==bh||cache.source!==source||cache.tracks!==tracks){
    const layer=makeLayer(canvas,bw,bh);
    const b=layer?layer.getContext('2d'):ctx;
    b.setTransform(dpr,0,0,dpr,0,0);drawPaper(b,w,h,k);
    if(source) sourcePrint(b,w,h,k); else fieldPlate(b,p,k,tracks);
    cache={bw,bh,source,tracks,layer};backgrounds.set(canvas,cache);
  }
  ctx.setTransform(1,0,0,1,0,0);if(cache.layer)ctx.drawImage(cache.layer,0,0);
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='round';ctx.lineJoin='round';
  if(source)return [];
  const roster=state?.roster??[],scene=state?.scene??[];
  const hits=[];
  const cast=stations.map((st,i)=>({...st,i,point:p(st.u,st.v)})).sort((a,b)=>a.point[1]-b.point[1]);
  const objectOffsets=[[-12,16],[12,17],[27,6],[-30,5]];
  const fs=Math.max(10,Math.min(14,Math.round(11*k)));
  for(const {id,name,i,point:[x,y]} of cast) {
    const residentState=roster.find(r=>r.id===id);
    const active=residentState?.active!==false, highlighted=selected===id;
    ctx.save();ctx.translate(x,y);
    if(highlighted)ellipse(ctx,0,-2*k,27*k,9*k,'rgba(248,140,77,.15)',ORANGE,1.3);
    ctx.save();ctx.translate(-11*k,-2*k);groundShadow(ctx,k,()=>stationProps(ctx,id));ctx.restore();
    if(active) {
      ctx.save();ctx.translate(10*k,2*k);groundShadow(ctx,k*.93,()=>resident(ctx,id));ctx.restore();
    }
    const preparing=state?.workbench?.find(entry=>entry.authorId===id);
    if(preparing && active){
      ctx.save();ctx.translate((id==='avo'?-12:28)*k,-53*k);ctx.scale(k,k);
      // A folded white slip denotes a resident's proposal. Accepted objects sit
      // on the ground and persist across this transient workbench.
      shape(ctx,[[-9,7],[-6,7],[-10,13],[-1,7],[12,7],[12,-12],[8,-16],[-9,-16]],'#ded9b7','#454d3f',1.1);
      line(ctx,[[8,-16],[8,-12],[12,-12]],'#737861',.9);
      ctx.translate(1,1);ctx.scale(.76,.76);prop(ctx,preparing.motif);ctx.restore();
    }
    const nearby=scene.filter(o=>o.slotId===id || (!o.slotId&&o.position===i));
    nearby.forEach((o,j)=>{
      const [dx,dy]=objectOffsets[j%objectOffsets.length];
      ctx.save();ctx.translate(dx*k,dy*k);ctx.scale(k*.95,k*.95);
      if(state?.inherited?.id===o.id)ellipse(ctx,0,1,9,3,'#70593c',ORANGE,.8);
      prop(ctx,o.motif);ctx.restore();
    });
    // Each label gets a leader into its station, clear of the changing objects.
    line(ctx,[[4*k,6*k],[7*k,13*k],[7*k,20*k]],active?'#d0cbaa':'#89917b',.7);
    ctx.restore();
    stamp(ctx,x+7*k,y+21*k,name,active,highlighted,fs,w);
    hits.push({id,x:x+6*k,y:y-15*k,radius:Math.max(22,31*k)});
  }
  return hits;
}
