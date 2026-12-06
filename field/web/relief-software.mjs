import { propsFor } from './relief-render.mjs';

// The software edition draws the same triangles and uses the same projection as
// WebGL. Keep its working image independent of device pixel ratio on large screens.
const clamp = (v,a,b)=>Math.max(a,Math.min(v,b));
const SHADOW_SIZE=256;
const TEX_SIZE=512;
const TEX_MASK=TEX_SIZE-1;
const SUN=[-.531,.762,.370];
const SIDE=[.572,0,.820];
const UP=[.625,.647,-.436];

function indexed(mesh, interleaved=false) {
  const positions=interleaved?mesh:mesh.positions, stride=interleaved?10:3;
  const index=new Uint32Array(positions.length/stride), points=[], table=new Map();
  const count=index.length/3;
  const colors=new Uint8Array(count*3), plane=new Uint8Array(count), kind=new Uint8Array(count);
  const lights=new Uint8Array(count*4);
  for(let i=0;i<index.length;i++) {
    const j=i*stride,x=positions[j],y=positions[j+1],z=positions[j+2];
    const key=Math.round((x+4)*10000)+131072*Math.round((y+1)*10000)+4294967296*Math.round((z+3)*10000);
    let v=table.get(key);
    if(v===undefined){v=points.length/3;points.push(x,y,z);table.set(key,v);}
    index[i]=v;
  }
  const pos=new Float32Array(points), n=points.length/3;
  return {index,pos,kind,colors,lights,plane,count,sx:new Float32Array(n),sy:new Float32Array(n),iw:new Float32Array(n),nz:new Float32Array(n)};
}
function lightPoint(x,y,z) {
  return [(x*SIDE[0]+z*SIDE[2])*(SHADOW_SIZE/10.4)+128,
    (x*UP[0]+y*UP[1]+z*UP[2])*(SHADOW_SIZE/9.2)+128,x*SUN[0]+y*SUN[1]+z*SUN[2]];
}
function shadowAtlas(model) {
  const atlas=new Float32Array(SHADOW_SIZE*SHADOW_SIZE).fill(-100);
  const mapped=new Float32Array(model.pos.length);
  for(let i=0;i<mapped.length;i+=3) mapped.set(lightPoint(model.pos[i],model.pos[i+1],model.pos[i+2]),i);
  for(let i=0;i<model.index.length;i+=3) {
    const a=model.index[i]*3,b=model.index[i+1]*3,c=model.index[i+2]*3;
    const ax=mapped[a],ay=mapped[a+1],bx=mapped[b],by=mapped[b+1],cx=mapped[c],cy=mapped[c+1];
    const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);
    if(Math.abs(den)<.001)continue;
    const minX=Math.max(0,Math.ceil(Math.min(ax,bx,cx)-.5)),maxX=Math.min(255,Math.floor(Math.max(ax,bx,cx)-.5));
    const minY=Math.max(0,Math.ceil(Math.min(ay,by,cy)-.5)),maxY=Math.min(255,Math.floor(Math.max(ay,by,cy)-.5));
    for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
      const da=((by-cy)*(x+.5-cx)+(cx-bx)*(y+.5-cy))/den;
      const db=((cy-ay)*(x+.5-cx)+(ax-cx)*(y+.5-cy))/den;
      if(da<0||db<0||da+db>1)continue;
      const z=da*mapped[a+2]+db*mapped[b+2]+(1-da-db)*mapped[c+2];
      const k=(y<<8)+x;
      if(z>atlas[k])atlas[k]=z;
    }
  }
  return atlas;
}
function illuminate(model,mesh,atlas,lamps,interleaved=false) {
  const p=model.pos,o=model.index,normal=interleaved?mesh:mesh.normals,c=interleaved?mesh:mesh.colors;
  for(let t=0;t<model.count;t++){
    const a=o[t*3]*3,b=o[t*3+1]*3,d=o[t*3+2]*3;
    const x=(p[a]+p[b]+p[d])/3,y=(p[a+1]+p[b+1]+p[d+1])/3,z=(p[a+2]+p[b+2]+p[d+2])/3;
    const nk=interleaved?t*30+3:t*9,ck=interleaved?t*30+6:t*9;
    const nx=normal[nk],ny=normal[nk+1],nz=normal[nk+2];
    const k=model.kind[t]=interleaved?mesh[t*30+9]:mesh.materials[t*3];
    model.plane[t]=Math.abs(ny)>.54?0:Math.abs(nx)>Math.abs(nz)?1:2;
    const point=lightPoint(x,y,z),px=Math.floor(point[0]),py=Math.floor(point[1]),depth=point[2]+.068;
    let visibility=0;
    for (const offset of [-257,-1,0,1,257]) if((atlas[(py<<8)+px+offset]??-100)<=depth)visibility+=.2;
    const sun=Math.max(0,nx*SUN[0]+ny*SUN[1]+nz*SUN[2])*visibility;
    const fill=.31+.13*ny+(1-Math.abs(ny))*.055;
    const angle=[fill+1.03*sun,fill+.92*sun,fill+.79*sun];
    for(let j=0;j<3;j++)model.colors[t*3+j]=k===4?[255,170,65][j]:clamp(Math.round(c[ck+j]*Math.sqrt(Math.max(.13,angle[j]))*255),0,250);
    for(let j=0;j<lamps.length;j++){
      const l=lamps[j],dx=l.x-x,dy=l.y-y,dz=l.z-z,ds=dx*dx+dy*dy+dz*dz;
      const facing=Math.max(.14,(nx*dx+ny*dy+nz*dz)/Math.sqrt(Math.max(.005,ds)));
      model.lights[t*4+j]=Math.round(64*facing/(1+15*ds+32*ds*ds));
    }
  }
}
function proceduralTexture() {
  const image=new Uint16Array(TEX_SIZE*TEX_SIZE);
  let state=5316331;
  for(let i=0;i<image.length;i++) {
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    const x=(i&TEX_MASK)*.5,y=(i>>9)*.5;
    image[i]=244+(state>>>28)+8*Math.sin(x*.051+Math.sin(y*.11))+
      4*Math.cos(x*.183+y*.077)+3*Math.sin((x+1.3*y)*.37);
  }
  return image;
}
function loadMaterial(onLoad) {
  if (typeof Image==='undefined') return ()=>{};
  const image=new Image();
  image.onload=()=>{
    try {
      const tile=document.createElement('canvas');tile.width=tile.height=TEX_SIZE;
      const reader=tile.getContext('2d',{willReadFrequently:true});
      if(!reader)return;
      reader.drawImage(image,0,0,TEX_SIZE,TEX_SIZE);
      const pixels=reader.getImageData(0,0,TEX_SIZE,TEX_SIZE).data;
      const values=new Uint16Array(TEX_SIZE*TEX_SIZE);
      for(let k=0;k<values.length;k++){
        const i=k*4;
        const luminance=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];
        values[k]=clamp(Math.round(256*(1+.80*(luminance/127-1))),166,350);
      }
      onLoad(values);
    } catch { /* The procedural material survives a rejected image read. */ }
  };
  image.src=new URL('./stone-color.jpg',import.meta.url).href;
  return ()=>{image.onload=null;};
}
function transform(model,m,width,height) {
  const p=model.pos;
  for(let i=0,k=0;i<p.length;i+=3,k++) {
    const x=p[i],y=p[i+1],z=p[i+2];
    const w=m[3]*x+m[7]*y+m[11]*z+m[15];
    const inv=1/(Math.abs(w)<1e-8?1e-8:w);
    model.iw[k]=inv;model.nz[k]=m[2]*x+m[6]*y+m[10]*z+m[14]+w;
    model.sx[k]=(1+(m[0]*x+m[4]*y+m[8]*z+m[12])*inv)*width*.5;
    model.sy[k]=(1-(m[1]*x+m[5]*y+m[9]*z+m[13])*inv)*height*.5;
  }
}

// Screen-space barycentric gradients. Interpolating 1/w, u/w and v/w keeps
// stone grain fixed to its surface when standing right beside a recessed wall.
function raster(buf,x0,y0,w0,u0,v0,x1,y1,w1,u1,v1,x2,y2,w2,u2,v2,red,green,blue,tex) {
  const {width,height,pixel,depth}=buf;
  const art=tex?.pixels;
  const l=Math.max(0,Math.ceil(Math.min(x0,x1,x2)-.5)),r=Math.min(width-1,Math.floor(Math.max(x0,x1,x2)-.5));
  const t=Math.max(0,Math.ceil(Math.min(y0,y1,y2)-.5)),b=Math.min(height-1,Math.floor(Math.max(y0,y1,y2)-.5));
  if(l>r||t>b)return;
  const ax=y1-y2,ay=x2-x1,bx=y2-y0,by=x0-x2;
  const det=ax*(x0-x2)+ay*(y0-y2);
  if(Math.abs(det)<.0001)return;
  const axd=ax/det,ayd=ay/det,bxd=bx/det,byd=by/det;
  const aStart=axd*(l+.5-x2)+ayd*(t+.5-y2),bStart=bxd*(l+.5-x2)+byd*(t+.5-y2);
  const dw0=w0-w2,dw1=w1-w2,du0=u0-u2,du1=u1-u2,dv0=v0-v2,dv1=v1-v2;
  const dw=axd*dw0+bxd*dw1,du=axd*du0+bxd*du1,dv=axd*dv0+bxd*dv1;
  const color=(255<<24)|(blue<<16)|(green<<8)|red;
  let ar=aStart,br=bStart;
  for(let y=t;y<=b;y++,ar+=ayd,br+=byd) {
    let a=ar,beta=br,inv=w2+a*dw0+beta*dw1,u=u2+a*du0+beta*du1,v=v2+a*dv0+beta*dv1;
    let i=y*width+l;
    for(let x=l;x<=r;x++,i++,a+=axd,beta+=bxd,inv+=dw,u+=du,v+=dv) {
      if(a<-.00001||beta<-.00001||a+beta>1.00001||inv<=depth[i])continue;
      depth[i]=inv;
      if(art){
        const fx=clamp(u/inv,0,tex.width-1),fy=clamp(v/inv,0,tex.height-1);
        const ix=fx|0,iy=fy|0,dx=fx-ix,dy=fy-iy;
        const a=(iy*tex.width+ix)*4,b=(iy*tex.width+Math.min(ix+1,tex.width-1))*4;
        const stride=iy+1<tex.height?tex.width*4:0;
        const mix=(channel)=>((1-dx)*art[a+channel]+dx*art[b+channel])*(1-dy)
          +((1-dx)*art[a+stride+channel]+dx*art[b+stride+channel])*dy;
        const exposure=(.89+.085*fx/Math.max(1,tex.width-1)-.025*fy/Math.max(1,tex.height-1))*buf.printLight;
        pixel[i]=(255<<24)|((mix(2)*exposure*.80|0)<<16)|((mix(1)*exposure*.88|0)<<8)|(mix(0)*exposure*.94|0);
      }else if(tex){
        const z=1/inv;
        const uu=u*z,vv=v*z,iu=uu|0,iv=vv|0;
        const row=(iv&TEX_MASK)<<9,col=iu&TEX_MASK;
        let shade=tex[row+col];
        if(buf.smoothGrain){
          const next=(col+1)&TEX_MASK, row2=((iv+1)&TEX_MASK)<<9;
          const du=uu-iu,dv=vv-iv;
          shade=(shade+(tex[row+next]-shade)*du)*(1-dv)+(tex[row2+col]+(tex[row2+next]-tex[row2+col])*du)*dv;
        }
        pixel[i]=(255<<24)|(Math.min(255,blue*shade>>8)<<16)|(Math.min(255,green*shade>>8)<<8)|Math.min(255,red*shade>>8);
      }else pixel[i]=color;
    }
  }
}
function drawModel(model,camera,buf,texture,weights) {
  const {pos:p,index,sx,sy,iw,nz,colors,lights}=model;
  transform(model,camera.viewProjection,buf.width,buf.height);
  for(let t=0;t<model.count;t++){
    const p0=index[t*3],p1=index[t*3+1],p2=index[t*3+2];
    if(nz[p0]<0&&nz[p1]<0&&nz[p2]<0) continue;
    const whole=nz[p0]>=0&&nz[p1]>=0&&nz[p2]>=0;
    if(whole&&((sx[p0]<0&&sx[p1]<0&&sx[p2]<0)||(sy[p0]<0&&sy[p1]<0&&sy[p2]<0)||
      (sx[p0]>=buf.width&&sx[p1]>=buf.width&&sx[p2]>=buf.width)||(sy[p0]>=buf.height&&sy[p1]>=buf.height&&sy[p2]>=buf.height)))continue;
    const k=model.kind[t],q=t*4,offset=t*3;
    const glow=lights[q]*weights[0]+lights[q+1]*weights[1]+lights[q+2]*weights[2]+lights[q+3]*weights[3];
    const red=Math.min(255,colors[offset]+glow)|0,green=Math.min(255,colors[offset+1]+glow*.47)|0,blue=Math.min(255,colors[offset+2]+glow*.13)|0;
    const art=model.art;
    const tex=art|| (k<=2?texture:null);
    const plane=model.plane[t],uAxis=plane===1?2:0,vAxis=plane===0?2:1;
    const scale=k===2?578:280;
    const u0=art?model.uv[p0*2]:p[p0*3+uAxis]*scale+1024,v0=art?model.uv[p0*2+1]:p[p0*3+vAxis]*scale+1024;
    const u1=art?model.uv[p1*2]:p[p1*3+uAxis]*scale+1024,v1=art?model.uv[p1*2+1]:p[p1*3+vAxis]*scale+1024;
    const u2=art?model.uv[p2*2]:p[p2*3+uAxis]*scale+1024,v2=art?model.uv[p2*2+1]:p[p2*3+vAxis]*scale+1024;
    if(whole) {
      raster(buf,sx[p0],sy[p0],iw[p0],u0*iw[p0],v0*iw[p0],sx[p1],sy[p1],iw[p1],u1*iw[p1],v1*iw[p1],
        sx[p2],sy[p2],iw[p2],u2*iw[p2],v2*iw[p2],red,green,blue,tex);
    }else {
      // Rebuild homogeneous coordinates only for the small fraction intersecting
      // the near plane. Clipping in homogeneous space preserves texture continuity.
      const face=[p0,p1,p2],us=[u0,u1,u2],vs=[v0,v1,v2],poly=[];
      for(let j=0;j<3;j++){
        const next=(j+1)%3,a=face[j],b=face[next];
        if(nz[a]>=0)poly.push([sx[a],sy[a],iw[a],us[j]*iw[a],vs[j]*iw[a]]);
        if((nz[a]>=0)===(nz[b]>=0))continue;
        const f=nz[a]/(nz[a]-nz[b]),wa=1/iw[a],wb=1/iw[b],w=wa+(wb-wa)*f,ip=1/w;
        poly.push([(sx[a]*wa*(1-f)+sx[b]*wb*f)*ip,(sy[a]*wa*(1-f)+sy[b]*wb*f)*ip,ip,
          (us[j]+(us[next]-us[j])*f)*ip,(vs[j]+(vs[next]-vs[j])*f)*ip]);
      }
      for(let j=1;j+1<poly.length;j++)raster(buf,...poly[0],...poly[j],...poly[j+1],red,green,blue,tex);
    }
  }
}
// Index the two picture triangles once per edition and give their vertices
// explicit crop coordinates. They use the stone's near-plane clip and depth buffer.
function pictureModel(print){
  const model=indexed(print.vertices,true);
  model.art=print.image;
  model.uv=new Float32Array(model.pos.length/3*2);
  for (let i=0;i<model.index.length;i++){
    const j=model.index[i]*2;
    model.uv[j]=print.vertices[i*10+6]*(print.image.width-1);
    model.uv[j+1]=print.vertices[i*10+7]*(print.image.height-1);
  }
  return model;
}
function studioFloor(buf,camera,shadow) {
  const m=camera.viewProjection,p=buf.pixel,w=buf.width,h=buf.height,fy=-.944;
  const depthOffset=m[7]*fy+m[15],screenX=m[4]*fy+m[12],screenY=m[5]*fy+m[13];
  const eyeY=camera.eye[1];
  for(let j=0;j<h;j++){
    const sy=1-2*(j+.5)/h;
    const y0=m[1]-sy*m[3],y1=m[9]-sy*m[11],y2=sy*depthOffset-screenY;
    for(let i=0;i<w;i++){
      const sx=2*(i+.5)/w-1,x0=m[0]-sx*m[3],x1=m[8]-sx*m[11],x2=sx*depthOffset-screenX;
      const det=x0*y1-y0*x1;
      const x=(x2*y1-y2*x1)/det,z=(x0*y2-y0*x2)/det;
      const inFront=m[3]*x+m[11]*z+depthOffset>0 && eyeY>fy;
      const floor=inFront && Math.abs(x)+Math.abs(z)<32;
      let glow=floor?1/(1+(.052*((x+3.8)**2+(z+.25)**2))):0;
      let shade=1;
      if(floor && Math.abs(x)<5 && Math.abs(z)<4) {
        const px=((x*SIDE[0]+z*SIDE[2])*(256/10.4)+128)|0,py=((x*UP[0]+fy*UP[1]+z*UP[2])*(256/9.2)+128)|0;
        const q=(py<<8)+px,d=x*SUN[0]+fy*SUN[1]+z*SUN[2]+.07;
        let dark=0;for(const o of [-513,-255,-2,0,2,255,513])if(shadow[q+o]>d)dark++;
        shade=1-dark*.068;
      }
      const grain=(((Math.imul(i+13,1597)^Math.imul(j+3,811))>>>2)&3)*.48;
      const vignette=1-.14*(sx*sx+sy*sy),v=(18+43*glow)*shade*vignette+grain;
      p[j*w+i]=(255<<24)|((v*.80|0)<<16)|((v*.90|0)<<8)|(v|0);
    }
  }
}

export function createSoftwareRelief(canvas,mesh) {
  let overlay=null,display=null;
  try {display=canvas.getContext('2d',{alpha:false});} catch { /* Some clients lock a failed WebGL context. */ }
  if(!display) {
    overlay=document.createElement('canvas');
    overlay.style.cssText='position:absolute;inset:0;width:100%;height:100%;pointer-events:none;';
    overlay.setAttribute('aria-hidden','true');
    display=overlay.getContext('2d',{alpha:false});
    if(!display)throw new Error('This device has no canvas drawing surface.');
    canvas.after(overlay);
  }
  const work=document.createElement('canvas'),rasterContext=work.getContext('2d',{alpha:false});
  if(!rasterContext){overlay?.remove();throw new Error('The software drawing surface could not be allocated.');}
  const model=indexed(mesh), atlas=shadowAtlas(model);
  illuminate(model,mesh,atlas,mesh.lamps);
  let texture=proceduralTexture(),disposed=false,last=null,props=null,signature='',buf=null,visible=true;
  const offTexture=loadMaterial(value=>{texture=value;if(last&&visible&&!disposed)draw(...last);});
  function adjustVisibility(){if(overlay)overlay.hidden=!visible||canvas.hidden;}
  let observer=null;
  if(overlay&&typeof MutationObserver!=='undefined'){
    observer=new MutationObserver(adjustVisibility);observer.observe(canvas,{attributes:true,attributeFilter:['hidden']});adjustVisibility();
  }
  let currentPrint=null,picture=null;
  function draw(camera,state,selected,print=null) {
    if(disposed||!visible||canvas.hidden)return;
    last=[camera,state,selected,print];
    const w=canvas.width,h=canvas.height;
    if(!w||!h)return;
    const ratio=Math.min(1,Math.sqrt((camera.moving?125000:340000)/(w*h)));
    const width=Math.max(2,Math.round(w*ratio)),height=Math.max(2,Math.round(h*ratio));
    if(!buf||width!==buf.width||height!==buf.height){
      work.width=width;work.height=height;
      const frame=rasterContext.createImageData(width,height);
      buf={frame,width,height,pixel:new Uint32Array(frame.data.buffer),depth:new Float32Array(width*height)};
    }
    const weights=mesh.stations.map(s=>state?.roster?.find(r=>r.id===s.id)?.active===false?.18:1);
    const key=(selected||'')+'|'+(state?.recent?.[0]?.round??0)+'|'+(state?.scene||[]).map(s=>(s.slotId??s.position)+s.motif).join('|');
    if(key!==signature) {
      signature=key;
      const geometry=propsFor(mesh,state,selected);
      props=indexed(geometry,true);
      illuminate(props,geometry,atlas,mesh.lamps,true);
    }
    buf.smoothGrain=camera.mode==='inside';
    studioFloor(buf,camera,atlas);buf.depth.fill(0);
    drawModel(model,camera,buf,texture,weights);
    if(props) drawModel(props,camera,buf,texture,weights);
    if(print!==currentPrint){
      currentPrint=print;
      picture=print ? pictureModel(print) : null;
    }
    if(picture){
      buf.printLight=.80+.20*weights[0];
      drawModel(picture,camera,buf,texture,weights);
    }
    rasterContext.putImageData(buf.frame,0,0);
    const surface=overlay||canvas;
    if(overlay){overlay.width=width;overlay.height=height;adjustVisibility();}
    display.drawImage(work,0,0,surface.width,surface.height);
  }
  function dispose() {
    disposed=true;last=null;offTexture();observer?.disconnect();overlay?.remove();work.width=work.height=1;
  }
  return {draw,dispose,setVisible(on){visible=Boolean(on);adjustVisibility();}};
}

// Render one still without a DOM, animation loop, GPU context or texture fetch.
let galleryGrain;
export function galleryPixels(mesh,camera) {
  const {width,height}=camera;
  const model=indexed(mesh),atlas=shadowAtlas(model);
  const buf={width,height,pixel:new Uint32Array(width*height),depth:new Float32Array(width*height)};
  galleryGrain??=proceduralTexture();
  illuminate(model,mesh,atlas,mesh.lamps);
  studioFloor(buf,camera,atlas);
  const weights=[1,1,1,1];
  drawModel(model,camera,buf,galleryGrain,weights);
  const fittings=propsFor(mesh,null,null),props=indexed(fittings,true);
  illuminate(props,fittings,atlas,mesh.lamps,true);
  drawModel(props,camera,buf,galleryGrain,weights);
  return new Uint8ClampedArray(buf.pixel.buffer);
}
