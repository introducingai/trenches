// Witnessed raster press v1. No platform decoder, native fonts, or graphics surfaces.
import {applyStyle,encodePng} from './index.mjs';
import {unzlibSync} from './vendor/zlib.mjs';
import faces from './scene-fonts-v1.mjs';

const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
function dimension(n,max=2048){
  if(!Number.isFinite(n)||n<=0||n>max)throw Error('Invalid print dimension');
  return Math.max(1,Math.round(n));
}
function image(width,height){return {width,height,data:new Uint8ClampedArray(width*height*4)};}
function colour(value){
  let hex=String(value).replace(/^#/,'');
  if(hex.length===3)hex=hex.split('').map(c=>c+c).join('');
  if(!/^[0-9a-f]{6}$/i.test(hex))throw Error('Expected RGB print colour: '+value);
  const n=parseInt(hex,16);
  return [n>>16,(n>>8)&255,n&255];
}
async function fetchAsset(url){
  const response=await fetch(url);
  if(!response.ok)throw Error('Missing print asset: '+url);
  return new Uint8Array(await response.arrayBuffer());
}
const cacheByReader=new WeakMap();
async function texture(url,read){
  let cache=cacheByReader.get(read);
  if(!cache){cache={items:new Map()};cacheByReader.set(read,cache);}
  cache.manifest??=Promise.resolve().then(()=>read('/print-styles/scene-textures-v1.json'))
    .then(bytes=>JSON.parse(new TextDecoder().decode(bytes))).catch(error=>{delete cache.manifest;throw error;});
  const manifest=await cache.manifest;
  if(!Object.hasOwn(manifest,url))throw Error('Image has no registered v1 print master: '+url);
  if(!cache.items.has(url)){
    if(cache.items.size>=12)cache.items.delete(cache.items.keys().next().value);
    const load=async()=>{
      const plain=unzlibSync(await read('/print-styles/scene-kit-v1'+url+'.rgba'));
      const digest=await globalThis.crypto.subtle.digest('SHA-256',plain);
      const hex=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
      if(hex!==manifest[url].pixelsSha256)throw Error('Print master hash mismatch: '+url);
      const width=plain[0]*256+plain[1],height=plain[2]*256+plain[3];
      if(!width||!height||width>1080||height>1080||plain.length!==4+width*height*4)throw Error('Invalid v1 print master');
      return {width,height,data:plain.subarray(4)};
    };
    cache.items.set(url,load().catch(error=>{cache.items.delete(url);throw error;}));
  }
  return cache.items.get(url);
}
// Q8 bilinear interpolation in premultiplied RGBA avoids dark halos at cut edges.
function sample(src,x,y,out){
  const ix=Math.floor(x),iy=Math.floor(y),fx=Math.floor((x-ix)*256),fy=Math.floor((y-iy)*256);
  let alpha=0,r=0,g=0,b=0;
  for(let j=0;j<2;j++)for(let k=0;k<2;k++){
    const sx=ix+k,sy=iy+j;
    if(sx<0||sy<0||sx>=src.width||sy>=src.height)continue;
    const i=(sy*src.width+sx)*4,w=(k?fx:256-fx)*(j?fy:256-fy)*src.data[i+3];
    alpha+=w;r+=src.data[i]*w;g+=src.data[i+1]*w;b+=src.data[i+2]*w;
  }
  out[0]=alpha?Math.round(r/alpha):0;out[1]=alpha?Math.round(g/alpha):0;
  out[2]=alpha?Math.round(b/alpha):0;out[3]=Math.round(alpha/65536);
}
function over(dest,i,r,g,b,a){
  if(a<=0)return;
  const old=dest[i+3]*(255-a),total=a*255+old;
  dest[i]=Math.round((r*a*255+dest[i]*old)/total);
  dest[i+1]=Math.round((g*a*255+dest[i+1]*old)/total);
  dest[i+2]=Math.round((b*a*255+dest[i+2]*old)/total);
  dest[i+3]=Math.round(total/255);
}
function resize(src,w,h){
  if(src.width===w&&src.height===h)return {...src,data:new Uint8ClampedArray(src.data)};
  const dst=image(w,h),rgba=[0,0,0,0];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    sample(src,clamp((x+.5)*src.width/w-.5,0,src.width-1),clamp((y+.5)*src.height/h-.5,0,src.height-1),rgba);
    dst.data.set(rgba,(y*w+x)*4);
  }
  return dst;
}
function composite(dst,src,node,cx,cy){
  const theta=(node.rotation??0)*Math.PI/180, precision=1048576;
  const cos=Math.round(Math.cos(theta)*precision)/precision,sin=Math.round(Math.sin(theta)*precision)/precision;
  const sx=node.scaleX??1,sy=node.scaleY??1,opacity=clamp(node.opacity??1,0,1);
  if(!sx||!sy||!opacity)return;
  let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
  for(const x of [-.5,src.width+.5])for(const y of [-.5,src.height+.5]){
    const tx=node.x+(x-cx)*sx*cos-(y-cy)*sy*sin,ty=node.y+(x-cx)*sx*sin+(y-cy)*sy*cos;
    left=Math.min(left,tx);right=Math.max(right,tx);top=Math.min(top,ty);bottom=Math.max(bottom,ty);
  }
  const rgba=[0,0,0,0];
  for(let y=Math.max(0,Math.floor(top));y<Math.min(dst.height,Math.ceil(bottom));y++){
    for(let x=Math.max(0,Math.floor(left));x<Math.min(dst.width,Math.ceil(right));x++){
      const dx=x+.5-node.x,dy=y+.5-node.y;
      sample(src,(cos*dx+sin*dy)/sx+cx-.5,(-sin*dx+cos*dy)/sy+cy-.5,rgba);
      over(dst.data,(y*dst.width+x)*4,rgba[0],rgba[1],rgba[2],Math.round(rgba[3]*opacity));
    }
  }
}
const fontBitmaps=new Map();
function lettering(node){
  const font=faces[node.fontFamily??'Impact']??faces.Impact;
  if(!fontBitmaps.has(font))fontBitmaps.set(font,unzlibSync(Uint8Array.from(atob(font.bitmap),c=>c.charCodeAt(0))));
  const bitmap=fontBitmaps.get(font),glyph=ch=>font.glyphs[ch]??font.glyphs['□'];
  const fontSize=dimension(node.fontSize,512),scale=fontSize/48,width=720;
  const text=String(node.text).normalize('NFC').toUpperCase();
  if(text.length>4096)throw Error('Lettering exceeds print limit');
  const measure=text=>Array.from(text,ch=>glyph(ch)[5]*scale/64).reduce((a,b)=>a+b,0);
  const lines=[];
  for(const paragraph of text.split('\n')){
    let line='';
    for(const word of paragraph.split(/\s+/u)){
      const candidate=line?line+' '+word:word;
      if(line&&measure(candidate)>width){lines.push(line);line='';}
      if(line)line+=' ';
      for(const ch of word){
        if(line&&measure(line+ch)>width){lines.push(line);line='';}
        line+=ch;
      }
    }
    lines.push(line);
  }
  const height=dimension(Math.max(1,lines.length)*fontSize+4,4096),dst=image(width,height),coverage=new Uint8Array(width*height);
  lines.forEach((line,index)=>{
    let cursor=(width-measure(line))/2;
    for(const ch of line){
      const [start,w,h,left,top,advance]=glyph(ch),gx=cursor+left*scale,gy=(index+.82)*fontSize+top*scale;
      for(let y=Math.max(0,Math.ceil(gy-.5));y<Math.min(height,Math.ceil(gy+h*scale-.5));y++){
        for(let x=Math.max(0,Math.ceil(gx-.5));x<Math.min(width,Math.ceil(gx+w*scale-.5));x++){
          const value=bitmap[start+Math.floor((y+.5-gy)/scale)*w+Math.floor((x+.5-gx)/scale)];
          coverage[y*width+x]=Math.max(coverage[y*width+x],value);
        }
      }
      cursor+=advance*scale/64;
    }
  });
  const fill=colour(node.fill??'#ffffff');
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=y*width+x;
    if(node.strokeEnabled){
      let edge=coverage[i];
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++)
        if(x+dx>=0&&x+dx<width&&y+dy>=0&&y+dy<height)edge=Math.max(edge,coverage[i+dy*width+dx]);
      over(dst.data,i*4,16,11,14,edge);
    }
    over(dst.data,i*4,...fill,coverage[i]);
  }
  return dst;
}
function stroke(dst,mark){
  const points=[];
  for(let i=0;i+1<mark.points.length;i+=2){
    const x=mark.points[i],y=mark.points[i+1],last=points.at(-1);
    if(!Number.isFinite(x)||!Number.isFinite(y))throw Error('Invalid brush point');
    if(!last||x!==last[0]||y!==last[1])points.push([x,y]);
  }
  if(!points.length)return;
  const radius=dimension(mark.size,256)/2,rgb=colour(mark.color);
  // Rounded covers share a max-coverage mask so joins cannot darken their own edge.
  const mask=new Uint8Array(dst.width*dst.height);
  let xmin=dst.width,xmax=0,ymin=dst.height,ymax=0;
  function segment(p,q){
    const vx=q[0]-p[0],vy=q[1]-p[1],len=vx*vx+vy*vy;
    const left=Math.max(0,Math.floor(Math.min(p[0],q[0])-radius-1));
    const right=Math.min(dst.width,Math.ceil(Math.max(p[0],q[0])+radius+1));
    const top=Math.max(0,Math.floor(Math.min(p[1],q[1])-radius-1));
    const bottom=Math.min(dst.height,Math.ceil(Math.max(p[1],q[1])+radius+1));
    xmin=Math.min(xmin,left);xmax=Math.max(xmax,right);ymin=Math.min(ymin,top);ymax=Math.max(ymax,bottom);
    for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
      const dx=x+.5-p[0],dy=y+.5-p[1],t=len?clamp((dx*vx+dy*vy)/len,0,1):0;
      const alpha=Math.round(255*clamp(radius+.5-Math.hypot(dx-t*vx,dy-t*vy),0,1));
      const i=y*dst.width+x;mask[i]=Math.max(mask[i],alpha);
    }
  }
  // Tension .35, quadratic end caps and cubic interior segments match the editor path.
  const controls=points.map((p,i)=>{
    if(!i||i===points.length-1)return [p,p];
    const a=points[i-1],b=points[i+1],d=Math.hypot(a[0]-p[0],a[1]-p[1]),e=Math.hypot(b[0]-p[0],b[1]-p[1]);
    return [-d,e].map(distance=>[0,1].map(k=>p[k]+(b[k]-a[k])*.35*distance/(d+e)));
  });
  if(points.length===1)segment(points[0],points[0]);
  for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],c=controls[i-1][1],d=controls[i][0];
    if(points.length===2){segment(a,b);continue;}
    const steps=Math.min(1024,Math.ceil((Math.hypot(b[0]-a[0],b[1]-a[1])+20)/4));
    let prev=a;
    for(let j=1;j<=steps;j++){
      const t=j/steps,u=1-t;
      const next=[0,1].map(k=>i===1?u*u*a[k]+2*u*t*d[k]+t*t*b[k]
        :i===points.length-1?u*u*a[k]+2*u*t*c[k]+t*t*b[k]
        :u*u*u*a[k]+3*u*u*t*c[k]+3*u*t*t*d[k]+t*t*t*b[k]);
      segment(prev,next);prev=next;
    }
  }
  for(let y=ymin;y<ymax;y++)for(let x=xmin;x<xmax;x++){
    const i=y*dst.width+x;
    if(mask[i])over(dst.data,i*4,rgb[0],rgb[1],rgb[2],mask[i]);
  }
}
export async function renderScenePixels(scene,{readAsset=fetchAsset}={}){
  if(scene?.version!==1||!Array.isArray(scene.nodes))throw Error('Expected v1 canvas scene');
  let sheet=image(dimension(scene.width),dimension(scene.height));
  const bg=colour(scene.background??'#ffffff');
  for(let i=0;i<sheet.data.length;i+=4){sheet.data[i]=bg[0];sheet.data[i+1]=bg[1];sheet.data[i+2]=bg[2];sheet.data[i+3]=255;}
  async function paint(node){
    let layer,cx,cy;
    if(node.type==='text'){
      layer=lettering(node);cx=360;cy=20;
    }else if(node.type==='asset'){
      layer=resize(await texture(node.assetUrl,readAsset),dimension(node.width),dimension(node.height));
      cx=layer.width/2;cy=layer.height/2;
    }else throw Error('Unknown print layer type');
    if(node.inverted||node.grayscale){
      const data=layer.data;
      for(let i=0;i<data.length;i+=4){
        if(node.inverted){data[i]=255-data[i];data[i+1]=255-data[i+1];data[i+2]=255-data[i+2];}
        if(node.grayscale){const y=Math.round(data[i]*.34+data[i+1]*.5+data[i+2]*.16);data[i]=data[i+1]=data[i+2]=y;}
      }
    }
    if(node.style)layer=applyStyle(layer,node.style,{scope:'layer',text:node.text??''});
    composite(sheet,layer,node,cx,cy);
  }
  const back=node=>node.type==='asset'&&node.category==='backgrounds';
  for(const node of scene.nodes.filter(back))await paint(node);
  for(const mark of scene.strokes??[])stroke(sheet,mark);
  for(const node of scene.nodes.filter(node=>!back(node)))await paint(node);
  if(scene.deepFryLevel)sheet=applyStyle(sheet,{id:'deep-fry',version:1,seed:0,params:{level:scene.deepFryLevel}},{scope:'sheet'});
  if(scene.style)sheet=applyStyle(sheet,scene.style,{scope:'sheet',text:scene.nodes.filter(n=>n.type==='text').map(n=>n.text).join(' ')});
  return sheet;
}
export async function renderScenePng(scene,options){
  return encodePng(await renderScenePixels(scene,options));
}
