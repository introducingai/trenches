// Print the actual carved floor in a common frame. x/y and w/h are fractions
// of the square page; a studio unit has the same physical size on either axis.
const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
const pageScale=.137;
const project=(x,z)=>[.5+pageScale*x,.5+pageScale*z];
const lerp=(a,b,t)=>a+(b-a)*t;
const round=Math.round;

export function printSite(e) {
  if(!e)return {kind:'sheet',label:'Open sheet',split:.5,reverse:false,tilt:0};
  const path=e.path,first=path[0],mid=path[Math.floor(path.length/2)],last=path.at(-1);
  const openings=e.windows.map(r=>{
    const [x,y]=project(r.x,r.z);
    return {x,y,w:r.w*pageScale,h:r.h*pageScale};
  });
  const slots=e.slots.map(s=>({a:project(...s.a),b:project(...s.b)}));
  const route=path.map(({x,z})=>project(x,z));
  let anchors=[route[Math.floor(route.length*.19)],route[Math.floor(route.length*.80)]];
  const kind=['line','court','return','slots'][e.family];
  const label={line:'Follow the traced turns',court:'Reply across two openings',return:'Read around the return',slots:'Repeat across the slots'}[kind];
  let courtPair;
  if(kind==='court'){
    let best=-1;
    for(let i=0;i<openings.length;i++)for(let j=i+1;j<openings.length;j++){
      const a=[openings[i].x,openings[i].y],b=[openings[j].x,openings[j].y];
      const separation=Math.hypot(e.windows[i].x-e.windows[j].x,e.windows[i].z-e.windows[j].z);
      if(separation>best){anchors=[a,b];best=separation;courtPair=[e.windows[i],e.windows[j],separation];}
    }
  }else if(kind==='slots' && slots.length)anchors=[slots[0].b,slots.at(-1).b];
  else if(kind==='return' && slots.length)anchors=[slots[0].a,slots[0].b];
  const geometry={route,openings,slots,anchors};
  if(kind==='court'){
    // Preserve the authored v1 scalar inputs used by the byte recipe and pair
    // profile. New Cut Room staging reads the actual normalized coordinates.
    const [a,b,length]=courtPair;
    return {kind,label,geometry,split:clamp(.5+(a.w-b.w)*.12,.32,.68),
      reverse:first.x>last.x,tilt:clamp((b.z-a.z)/length,-1,1)};
  }
  if(kind==='return')return {kind,label,geometry,split:clamp(.53+mid.x*.065,.32,.72),reverse:first.x<mid.x,tilt:mid.z*.2};
  if(kind==='slots')return {kind,label,geometry,split:clamp(.34+slots.length*.038,.40,.70),reverse:first.x>last.x,tilt:(first.z-last.z)*.25};
  return {kind,label,geometry,split:clamp(.50+mid.x*.09,.32,.68),reverse:first.z<last.z,tilt:clamp((first.z-last.z)*.24,-1,1)};
}

const stroke=(points,size)=>({id:crypto.randomUUID(),color:'#867660',size,points:points.flatMap(p=>p.map(v=>round(v*1080)))});
export function siteInk(site) {
  if(!site.geometry)return [];
  const {route,openings,slots}=site.geometry;
  // Keep each run small enough for the native scene validator. Adjacent
  // strokes share an endpoint, preserving all the sampled turns in the trace.
  const result=[];
  for(let i=0;i<route.length-1;i+=42)result.push(stroke(route.slice(i,i+43),site.kind==='line'?8:4));
  for(const {x,y,w,h} of openings)result.push(stroke([
    [x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2],[x-w/2,y-h/2]
  ],6));
  for(const {a,b} of slots)result.push(stroke([a,b],site.kind==='return'?12:8));
  return result;
}

// Connect two voices through the actual openings. Both eyes can follow the
// source geometry even when a nearly vertical court stacks the reply below.
export function courtPanels(site,alternate=false){
  const pair=site.geometry.anchors;
  const points=alternate?[pair[1],pair[0]]:pair;
  const dx=points[1][0]-points[0][0],dy=points[1][1]-points[0][1];
  const norm=Math.hypot(dx,dy)||1;
  const centerX=1080*(points[0][0]+points[1][0])/2,centerY=1080*(points[0][1]+points[1][1])/2;
  const separation=clamp(norm*1080,448,660);
  return [-1,1].map(dir=>({
    center:clamp(centerX+dir*dx/norm*separation/2,205,875),
    y:clamp(centerY+dir*dy/norm*separation/2,273,817),
    width:clamp(410-Math.abs(dy/norm)*45,330,410)
  }));
}

export function stagePrint(scene,site,variation) {
  const alternate=variation==='reply',fold=round(1080*site.split);
  const reflect=x=>site.reverse?1080-x:x;
  const panels=site.kind==='court'?courtPanels(site,alternate):null;
  const map=(x,y)=>{
    if(panels){
      const side=x<540?0:1,center=side?810:270,p=panels[side];
      return [p.center+(x-center)*.67,p.y+(y-540)*.52];
    }
    if(site.kind==='return')return [reflect(90+x*(alternate?.72:.82)),round(155+y*.67+Math.max(0,x-fold)*(alternate?-.60:.56))];
    if(site.kind==='slots'){
      const slots=site.geometry.slots;
      const idx=clamp(Math.round((x/1080)*(slots.length-1)),0,slots.length-1);
      const endpoint=alternate?slots[idx].a:slots[idx].b;
      return [lerp(60+x*.88,endpoint[0]*1080,.28),lerp(130+y*.73,endpoint[1]*1080,.27)];
    }
    if(site.kind==='line'){
      const route=site.geometry.route;
      const fraction=clamp(x/1080,0,1);
      const p=route[Math.round((alternate?1-fraction:fraction)*(route.length-1))];
      return [lerp(64+x*.86,p[0]*1080,.31),lerp(105+y*.78,p[1]*1080,.37)];
    }
    return alternate?[round(1006-x*.86),round(86+y*.83)]:[x,y];
  };
  for(const n of scene.nodes){
    [n.x,n.y]=map(n.x,n.y);
    if(n.type==='asset'){n.width=round(n.width*.84);n.height=round(n.height*.84);}
  }
  for(const s of scene.strokes){const p=[];for(let i=0;i<s.points.length;i+=2)p.push(...map(s.points[i],s.points[i+1]));s.points=p;}
  scene.strokes.unshift(...siteInk(site));
  return scene;
}
