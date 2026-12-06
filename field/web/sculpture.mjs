import { buildRelief } from './relief-geometry.mjs';
import { createReliefRenderer } from './relief-render.mjs';
import { createSoftwareRelief } from './relief-software.mjs';
import { wallMount, mountPrint, readWallImage, hitsPrint, editionUrls, contactSheet } from './wall-mount.mjs';

// Look into the open western end; its floor and returning bend read at once.
const HOME_YAW = -1.03;
const HOME_ELEVATION = 0.86;
const HOME_FOV = Math.PI / 5;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = v => {
  const length = Math.hypot(...v) || 1;
  return v.map(n => n / length);
};
const cross = (a,b) => [a[1]*b[2] - a[2]*b[1], a[2]*b[0] - a[0]*b[2], a[0]*b[1] - a[1]*b[0]];

function orbitDirection(yaw, elevation) {
  const ring = Math.cos(elevation);
  return [ring*Math.sin(yaw), Math.sin(elevation), ring*Math.cos(yaw)];
}

// Column-major projection * view. Perspective and picking use the same matrix.
function viewProjection(eye, target, fov, aspect, near, far) {
  const back = unit(eye.map((n,i) => n - target[i]));
  const right = unit(cross([0,1,0],back));
  const up = cross(back,right);
  const v = [
    right[0],up[0],back[0],0, right[1],up[1],back[1],0,
    right[2],up[2],back[2],0, -dot(right,eye),-dot(up,eye),-dot(back,eye),1
  ];
  const f = 1 / Math.tan(fov/2);
  const depth = (far + near) / (near - far);
  const bias = 2 * far * near / (near - far);
  const m = new Float32Array(16);
  for (let i = 0; i < 16; i += 4) {
    m[i] = f / aspect * v[i];
    m[i+1] = f * v[i+1];
    m[i+2] = depth * v[i+2] + bias * v[i+3];
    m[i+3] = -v[i+2];
  }
  return m;
}

// Fit the whole solid, accounting for the near edge appearing larger. Centre its
// projected outline in the image, as a gallery photographer would frame a slab.
let lastAspect=0, lastFrameFit;
function galleryFit(aspect) {
  if (aspect===lastAspect) return lastFrameFit;
  const back=orbitDirection(HOME_YAW,HOME_ELEVATION);
  const right=unit(cross([0,1,0],back)), up=cross(back,right);
  const corners=[];
  for (const x of [-3.21,3.21]) for (const y of [-.91,.95]) for (const z of [-2.31,2.31]) {
    const p=[x,y,z];
    corners.push([dot(p,right),dot(p,up),dot(p,back)]);
  }
  const tangent=Math.tan(HOME_FOV/2);
  let low=4.5, high=80, shiftY=0;
  for (let i=0;i<20;i++) {
    const d=(low+high)/2;
    let maxX=0, minY=Infinity, maxY=-Infinity;
    for (const [x,y,z] of corners) {
      const scale=tangent*(d-z);
      maxX=Math.max(maxX,Math.abs(x)/(aspect*scale));
      minY=Math.min(minY,y/scale);maxY=Math.max(maxY,y/scale);
    }
    if (maxX>.92 || maxY-minY>1.83) low=d;
    else {high=d;shiftY=-(minY+maxY)/2;}
  }
  lastAspect=aspect;lastFrameFit={distance:high,shiftY};
  return lastFrameFit;
}

function routeSampler(points) {
  if (!points || points.length < 2) throw new Error('The sculpture is missing its floor path.');
  const distances = [0];
  for (let i=1; i<points.length; i++) {
    const a = points[i-1], b = points[i];
    distances.push(distances[i-1]+Math.hypot(b.x-a.x, b.z-a.z, b.y-a.y));
  }
  const length = distances.at(-1);
  function sample(fraction) {
    const d = clamp(fraction,0,1)*length;
    let low=1, high=distances.length-1;
    while (low < high) {
      const mid = (low+high) >> 1;
      if (distances[mid] < d) low=mid+1;
      else high=mid;
    }
    const a=points[low-1], b=points[low];
    const t=(d-distances[low-1]) / (distances[low]-distances[low-1] || 1);
    return [lerp(a.x,b.x,t), lerp(a.y,b.y,t), lerp(a.z,b.z,t)];
  }
  function closest(station) {
    let best = Infinity, fraction=0;
    for (let i=1; i<points.length; i++) {
      const a=points[i-1], b=points[i], dx=b.x-a.x, dz=b.z-a.z;
      const t=clamp(((station.x-a.x)*dx+(station.z-a.z)*dz)/(dx*dx+dz*dz || 1),0,1);
      const d=(lerp(a.x,b.x,t)-station.x)**2 + (lerp(a.z,b.z,t)-station.z)**2;
      if (d < best) {
        best=d;
        fraction=lerp(distances[i-1],distances[i],t)/length;
      }
    }
    return fraction;
  }
  function bearing(fraction) {
    // Look across several small archival vertices so ink serrations do not shake the eye.
    const delta = .37/length;
    const a=sample(fraction-delta), b=sample(fraction+delta);
    return Math.atan2(b[0]-a[0], b[2]-a[2]);
  }
  return {sample,closest,bearing};
}

const homeOrbit = () => ({ yaw:HOME_YAW, elevation:HOME_ELEVATION, zoom:1, x:0, y:0, z:0 });

export function createSculpture(canvas, callbacks = {}) {
  const mesh=buildRelief(callbacks.edition);
  const wallStation=callbacks.edition?.resident.slot??wallMount.stationId;
  const route=routeSampler(mesh.path);
  const stationFractions=new Map(mesh.stations.map(s=>[s.id,route.closest(s)]));
  let renderer, backend='webgl';
  try {
    renderer=createReliefRenderer(canvas,mesh);
    if (!renderer) throw new Error('The GPU renderer is unavailable.');
  } catch {
    renderer=createSoftwareRelief(canvas,mesh);
    backend='software';
  }
  if (!renderer) throw new Error('This device could not start the sculpture renderer.');
  callbacks.onBackendChange?.(backend);
  let state=null, selected=null, visualKey='', visible=true, disposed=false, lost=false;
  let mode='orbit', orbit=homeOrbit(), goal={...orbit}, travel=.12, travelGoal=travel;
  let look=0, tilt=.04, chamberView=null, pickingCamera=null, frame=0, lastFrame=0;
  let gesture=null, blockedTap=false, lastTravelSent=-1, nearbyId;
  const points=new Map();
  const subscriptions=[];
  const motion=window.matchMedia?.('(prefers-reduced-motion: reduce)');
  const coarse=window.matchMedia?.('(pointer: coarse)');

  function listen(target,event,fn,opts) {
    target.addEventListener(event,fn,opts);
    subscriptions.push(() => target.removeEventListener(event,fn,opts));
  }
  function invalidate() {
    if (!frame && visible && !lost && !disposed && !document.hidden) frame=requestAnimationFrame(paint);
  }
  let wallWork=null, print=null, wallKey='', loadNumber=0, retryAt=0, retryDelay=30000, retryTimer=0;
  const loadedImages=new Map();
  function retryWall(){
    if (wallWork && visible && !document.hidden && retryAt && Date.now()>=retryAt) setWallWork(wallWork);
  }
  function setWallWork(work){
    const urls=editionUrls(work);
    const key=urls.length ? JSON.stringify([work.id,urls]) : '';
    if (key===wallKey && (!retryAt || Date.now()<retryAt)) return;
    const generation=++loadNumber;
    clearTimeout(retryTimer);
    if (key!==wallKey){
      retryDelay=30000;
      print=null;loadedImages.clear();
      invalidate();
    }
    wallKey=key;wallWork=key?work:null;retryAt=0;
    if (!wallWork) return;
    Promise.all(urls.map(async url=>{
      if (!url) return null;
      if (loadedImages.has(url)) return loadedImages.get(url);
      try {
        const image=await readWallImage(url);
        if (!disposed && generation===loadNumber) loadedImages.set(url,image);
        return image;
      } catch {return null;}
    })).then(images=>{
      if (disposed || generation!==loadNumber) return;
      try {
        const sheet=contactSheet(images);
        print=sheet ? mountPrint(mesh,sheet,wallStation) : null;
        invalidate();
        if (images.every(Boolean)) return;
      } catch { /* Direct inspection remains available when pixels can't be read. */ }
      if (urls.some(Boolean)) {
        retryAt=Date.now()+retryDelay;
        retryTimer=setTimeout(retryWall,retryDelay+20);
        retryDelay=Math.min(retryDelay*2,240000);
      }
      callbacks.onWallImageError?.(work.id);
    });
  }
  function notifyTravel() {
    if (Math.abs(travel-lastTravelSent) > .0005 || travel === 0 || travel === 1) {
      callbacks.onTravel?.(travel);
      lastTravelSent=travel;
    }
  }
  function camera(w,h) {
    const aspect=w/h;
    let eye, target, fov=HOME_FOV, near=.045;
    if (mode==='orbit') {
      const d=galleryFit(aspect).distance/orbit.zoom;
      target=[orbit.x,orbit.y,orbit.z];
      const direction=orbitDirection(orbit.yaw,orbit.elevation);
      eye=target.map((n,i)=>n+direction[i]*d);
    } else {
      const point=route.sample(travel);
      const fade=chamberView ? clamp(1-Math.abs(travel-chamberView.stop)/.042,0,1) : 0;
      const standOff=.105*fade;
      eye=[point[0]-(chamberView?.station.nx || 0)*standOff,point[1]+.48,point[2]-(chamberView?.station.nz || 0)*standOff];
      const angle=route.bearing(travel)+look+(chamberView?.head || 0)*fade;
      const vertical=tilt+(chamberView?.pitch || 0)*fade;
      target=[eye[0]+Math.sin(angle)*Math.cos(vertical),eye[1]+Math.sin(vertical),eye[2]+Math.cos(angle)*Math.cos(vertical)];
      fov=aspect < 1 ? 1.25 : 1.08;
      near=.018;
    }
    const matrix=viewProjection(eye,target,fov,aspect,near,90);
    if (mode==='orbit') {
      const shift=galleryFit(aspect).shiftY*clamp(2-orbit.zoom,0,1);
      for (let i=0;i<16;i+=4) matrix[i+1]+=shift*matrix[i+3];
    }
    return {eye,target,viewProjection:matrix,width:w,height:h,mode};
  }
  function paint(time) {
    frame=0;
    if (!visible || disposed || lost) return;
    const w=canvas.clientWidth, h=canvas.clientHeight;
    if (w < 2 || h < 2) return;
    const elapsed=lastFrame ? clamp(time-lastFrame,1,50) : 32;
    lastFrame=time;
    const alpha=motion?.matches ? 1 : 1-Math.exp(-elapsed/65);
    let moving=false;
    for (const key of Object.keys(goal)) {
      if (Math.abs(orbit[key]-goal[key])<.0004) orbit[key]=goal[key];
      else {orbit[key]=lerp(orbit[key],goal[key],alpha); moving=true;}
    }
    if (Math.abs(travel-travelGoal)<.0001) travel=travelGoal;
    else {travel=lerp(travel,travelGoal,alpha); moving=true;}
    if (mode==='inside') {
      notifyTravel();
      const nearest=mesh.stations.reduce((result,s)=>{
        const offset=Math.abs(stationFractions.get(s.id)-travel);
        return offset < result.offset ? {id:s.id,offset} : result;
      }, {id:null,offset:Infinity});
      const id=nearest.offset <= .035 ? nearest.id : null;
      if (id!==nearbyId) {nearbyId=id;callbacks.onSelect?.(id);}
    }
    const interacting=moving || points.size>0;
    const budget=backend==='webgl' ? 1100000 : (interacting ? 180000 : 460000);
    const pixelRatio=Math.min(window.devicePixelRatio || 1, coarse?.matches ? 1.6 : 1.8, Math.sqrt(budget/(w*h)));
    const width=Math.max(1,Math.round(w*pixelRatio)), height=Math.max(1,Math.round(h*pixelRatio));
    if (canvas.width!==width || canvas.height!==height) {canvas.width=width;canvas.height=height;}
    pickingCamera=camera(width,height);
    pickingCamera.moving=interacting;
    try {renderer.draw(pickingCamera,state,selected,print);}
    catch (error) {rendererFailed(error);return;}
    if (moving) invalidate();
  }
  function setMode(next) {
    if (mode===next) return;
    mode=next; nearbyId=undefined;
    callbacks.onViewChange?.(mode);
    invalidate();
  }
  function home() {
    goal=homeOrbit();
    if (mode==='inside') orbit={...goal};
    // Match the nearest full rotation for a short return after long free orbits.
    goal.yaw+=Math.round((orbit.yaw-goal.yaw)/(2*Math.PI))*2*Math.PI;
    setMode('orbit');
    invalidate();
  }
  function step(delta) {
    if (mode!=='inside' || !Number.isFinite(delta)) return;
    travelGoal=clamp(travelGoal+delta,0,1);
    invalidate();
  }
  function zoomBy(factor) {
    if (!(factor>0) || !Number.isFinite(factor)) return;
    if (mode==='inside') step(Math.log(factor)*.12);
    else {
      goal.zoom=clamp(goal.zoom*factor,.54,5.5);
      invalidate();
    }
  }
  function enter() {
    if (mode==='inside') return;
    const station=mesh.stations.find(s=>s.id===selected) || mesh.stations.find(s=>s.id==='avo') || mesh.stations[0];
    lookAtStation(station);
    setMode('inside'); notifyTravel(); invalidate();
  }
  function exit() {setMode('orbit');invalidate();}
  function lookAtStation(station) {
    // Stop a short distance up the passage, across from the working recess.
    // As the visitor moves on, the view blends back to the passage bearing.
    const stationT=stationFractions.get(station.id);
    travel=travelGoal=clamp(stationT-.014,0,1);
    const p=route.sample(travel);
    const dx=station.wallX+station.nx*.17-(p[0]-station.nx*.105);
    const dz=station.wallZ+station.nz*.17-(p[2]-station.nz*.105);
    const heading=Math.atan2(dx,dz)-route.bearing(travel);
    const head=Math.atan2(Math.sin(heading),Math.cos(heading));
    const pitch=Math.atan2(station.y+.33-(p[1]+.48),Math.hypot(dx,dz));
    chamberView={station,stop:travel,head,pitch};
    look=0; tilt=0;
  }
  function focus(id) {
    const s=mesh.stations.find(station=>station.id===id);
    if (!s) return;
    selected=id;
    if (mode==='inside') {
      lookAtStation(s);
      notifyTravel();
    } else {
      goal.x=s.x; goal.y=s.y+.31; goal.z=s.z;
      goal.elevation=Math.max(goal.elevation,.83);
      goal.zoom=2.05;
    }
    invalidate();
  }
  function pan(dx,dy) {
    const rect=canvas.getBoundingClientRect();
    if (!rect.height) return;
    const scale=2*galleryFit(rect.width/rect.height).distance*Math.tan(HOME_FOV/2)/(goal.zoom*rect.height);
    const sin=Math.sin(goal.yaw), cos=Math.cos(goal.yaw);
    goal.x=clamp(goal.x+scale*(-dx*cos-dy*sin),-3.55,3.55);
    goal.z=clamp(goal.z+scale*(dx*sin-dy*cos),-2.65,2.65);
  }
  function pick(clientX,clientY) {
    if (!pickingCamera) return;
    const rect=canvas.getBoundingClientRect();
    const clickX=clientX-rect.left, clickY=clientY-rect.top, m=pickingCamera.viewProjection;
    if (mode==='inside' && nearbyId===wallStation && wallWork &&
        hitsPrint(print,pickingCamera,clickX,clickY,rect.width,rect.height)) {
      callbacks.onInspectWork?.(wallWork.id);
      return;
    }
    let hit=null, nearest=Infinity;
    const radius=coarse?.matches ? 33 : 26;
    for (const s of mesh.stations) {
      const inside=mode==='inside';
      const x=inside ? s.wallX+s.nx*.10 : (s.wallX+s.x)/2;
      const z=inside ? s.wallZ+s.nz*.10 : (s.wallZ+s.z)/2;
      const y=s.y+(inside ? .36 : .4);
      const w=m[3]*x+m[7]*y+m[11]*z+m[15];
      if (w<=0) continue;
      const ndcZ=(m[2]*x+m[6]*y+m[10]*z+m[14])/w;
      if (ndcZ < -1 || ndcZ > 1) continue;
      const px=((m[0]*x+m[4]*y+m[8]*z+m[12])/w+1)*rect.width*.5;
      const py=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/w)*rect.height*.5;
      const d=Math.hypot(clickX-px,clickY-py);
      if (d<radius && d<nearest) {hit=s.id;nearest=d;}
    }
    if (hit) callbacks.onSelect?.(hit);
  }
  function pair() {
    const [a,b]=[...points.values()];
    return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, distance:Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))};
  }
  function down(e) {
    if (!visible || lost || points.size>=2 || e.button>2) return;
    if (!points.size) blockedTap=false;
    canvas.focus({preventScroll:true});
    const point={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY,pan:e.button===1 || e.button===2 || e.shiftKey};
    points.set(e.pointerId,point);
    canvas.setPointerCapture(e.pointerId);
    if (points.size===2) {gesture=pair(); blockedTap=true;}
    if (e.button!==0) e.preventDefault();
  }
  function move(e) {
    const p=points.get(e.pointerId);
    if (!p) return;
    const dx=e.clientX-p.x, dy=e.clientY-p.y;
    p.x=e.clientX; p.y=e.clientY;
    if (points.size===2) {
      const g=pair(), factor=g.distance/gesture.distance;
      if (mode==='orbit') {
        pan(g.x-gesture.x,g.y-gesture.y);
        zoomBy(factor);
      } else step((gesture.y-g.y)/Math.max(200,canvas.clientHeight)*.4 + Math.log(factor)*.09);
      gesture=g;
    } else if (Math.hypot(p.x-p.startX,p.y-p.startY)>3 || blockedTap) {
      blockedTap=true;
      if (mode==='inside') {
        look-=dx*.006;
        tilt=clamp(tilt+dy*.004,-.88,.99);
      } else if (p.pan || e.shiftKey) pan(dx,dy);
      else {
        goal.yaw-=dx*.006;
        goal.elevation=clamp(goal.elevation+dy*.005,.12,1.47);
      }
    }
    invalidate();
  }
  function end(e) {
    const p=points.get(e.pointerId);
    if (!p) return;
    if (e.type==='pointerup' && !blockedTap && !p.pan && points.size===1 && Math.hypot(e.clientX-p.startX,e.clientY-p.startY)<7) pick(e.clientX,e.clientY);
    points.delete(e.pointerId);
    if (points.size<2) gesture=null;
    if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    if (!points.size) invalidate();
  }
  function wheel(e) {
    if (!visible || lost) return;
    e.preventDefault();
    const amount=clamp(e.deltaY*(e.deltaMode===1 ? 16 : e.deltaMode===2 ? canvas.clientHeight : 1),-240,240);
    if (mode==='inside') step(-amount*.0003);
    else zoomBy(Math.exp(-amount*(e.ctrlKey ? .006 : .0015)));
  }
  function key(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || !visible || lost) return;
    const amount=e.shiftKey ? .18 : .085;
    if (e.key==='Home') home();
    else if (e.key==='Escape' && mode==='inside') exit();
    else if (e.key==='+' || e.key==='=') zoomBy(1.18);
    else if (e.key==='-') zoomBy(1/1.18);
    else if (['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)) {
      const sign=e.key==='ArrowLeft' || e.key==='ArrowDown' ? -1 : 1;
      const horizontal=e.key==='ArrowLeft' || e.key==='ArrowRight';
      if (mode==='inside') {
        if (horizontal) look+=sign*amount*1.6;
        else step(sign*.027);
      } else if (e.shiftKey) pan(horizontal ? -sign*30 : 0, horizontal ? 0 : sign*30);
      else if (horizontal) goal.yaw+=sign*amount;
      else goal.elevation=clamp(goal.elevation+sign*amount,.12,1.47);
    } else return;
    e.preventDefault();invalidate();
  }
  function setVisible(on) {
    visible=Boolean(on);
    renderer.setVisible?.(visible);
    if (!visible && frame) {cancelAnimationFrame(frame);frame=0;}
    if (visible) {retryWall();invalidate();}
  }
  function rendererFailed(error) {
    if (backend==='webgl') {
      renderer.dispose();
      try {
        renderer=createSoftwareRelief(canvas,mesh);
        if (!renderer) throw new Error('The software renderer is unavailable.');
        backend='software';
        renderer.setVisible?.(visible);
        callbacks.onBackendChange?.(backend);
        invalidate();
        return;
      } catch (fallbackError) {error=fallbackError;}
    }
    lost=true;
    callbacks.onFailure?.(error);
  }
  function contextLost(e) {
    e.preventDefault();
    points.clear();gesture=null;
    if (backend==='webgl' && !disposed) rendererFailed(new Error('The graphics context was interrupted.'));
  }
  function contextRestored() {
    // Keep a working software view in place. Retry a recovered GPU only when
    // both paths had previously failed and the print was shown.
    if (disposed || !lost) return;
    try {
      renderer=createReliefRenderer(canvas,mesh);
      if (!renderer) return;
      backend='webgl';lost=false;
      callbacks.onBackendChange?.(backend);callbacks.onRestore?.();
      invalidate();
    } catch (error) {callbacks.onFailure?.(error);}
  }
  listen(canvas,'pointerdown',down);listen(canvas,'pointermove',move);
  for (const type of ['pointerup','pointercancel','lostpointercapture']) listen(canvas,type,end);
  listen(canvas,'wheel',wheel,{passive:false});listen(canvas,'keydown',key);
  listen(canvas,'contextmenu',e=>e.preventDefault());
  listen(canvas,'webglcontextlost',contextLost);listen(canvas,'webglcontextrestored',contextRestored);
  listen(document,'visibilitychange',()=>{retryWall();invalidate();});
  const observer=typeof ResizeObserver==='function' ? new ResizeObserver(invalidate) : null;
  if (observer) observer.observe(canvas);
  else listen(window,'resize',invalidate);
  invalidate();
  return {
    get backend() {return backend;},
    get geometry() {return mesh;},
    update(next,station) {
      state=next;
      selected=station ?? null;
      // Polls also update the clock. A stationary stone needs a frame only when
      // something visibly changes on it.
      const key=JSON.stringify([selected,next?.round,next?.scene,next?.roster?.map(r=>r.active),next?.workbench]);
      if (key!==visualKey) {visualKey=key;invalidate();}
    },
    setWallWork,setVisible,home,zoomBy,enter,exit,step,focus,
    dispose() {
      disposed=true;
      clearTimeout(retryTimer);loadedImages.clear();
      if (frame) cancelAnimationFrame(frame);
      observer?.disconnect();
      subscriptions.forEach(remove=>remove());
      points.clear();
      renderer.dispose();
    }
  };
}

// Catalogue stills use the same home orbit and framing as the navigable sculpture.
export function galleryCamera(width,height) {
  const fit=galleryFit(width/height);
  const eye=orbitDirection(HOME_YAW,HOME_ELEVATION).map(n=>n*fit.distance);
  const matrix=viewProjection(eye,[0,0,0],HOME_FOV,width/height,.045,90);
  for(let i=0;i<16;i+=4) matrix[i+1]+=fit.shiftY*matrix[i+3];
  return {eye,viewProjection:matrix,width,height,mode:'orbit'};
}
