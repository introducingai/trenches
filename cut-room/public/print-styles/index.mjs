import {normalizeStyle,styleDefinitions} from './recipe.mjs';
import {checkImage} from './png.mjs';
import {drawSlogan} from './slogan.mjs';
export {styleIds,styleDefinitions,normalizeStyle} from './recipe.mjs';
export {encodePng} from './png.mjs';

const clip=(v,min,max)=>Math.max(min,Math.min(v,max));
const rgb=hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16));
const lum=(r,g,b)=>(77*r+150*g+29*b+128)>>8;
// Coordinate-addressed integer avalanche. Tiling or reordering rows cannot change a sample.
function noise(seed,x,y,salt=0){
  let h=(seed ^ Math.imul(x+1,0x9e3779b1) ^ Math.imul(y+1,0x85ebca77) ^ Math.imul(salt+1,0xc2b2ae3d))>>>0;
  h=Math.imul(h^(h>>>16),0x7feb352d);
  h=Math.imul(h^(h>>>15),0x846ca68b);
  return (h^(h>>>16))>>>24;
}
function rgbaStyle(image,recipe,context){
  const {width:w,height:h,data}=image,{id,params:p,seed}=recipe,k=styleDefinitions[id].constants;
  const out=new Uint8ClampedArray(data.length),luma=new Uint8Array(w*h);
  let minX=w,minY=h,maxX=-1,maxY=-1;
  for(let i=0,n=0;i<data.length;i+=4,n++){
    const a=data[i+3];out[i+3]=a;
    luma[n]=255-Math.floor((255-lum(data[i],data[i+1],data[i+2]))*a/255);
    if(a){const x=n%w,y=Math.floor(n/w);minX=Math.min(minX,x);maxX=Math.max(maxX,x);minY=Math.min(minY,y);maxY=Math.max(maxY,y);}
  }
  if(maxX<minX)return {width:w,height:h,data:out};
  const sample=(x,y)=>luma[clip(y,0,h-1)*w+clip(x,0,w-1)];
  const stock=k.stock&&rgb(k.stock),ink=k.ink&&rgb(k.ink),inks=(k.inks??k.threads??k.plate)?.map(rgb);
  const blend=(i,base,colour,t=255,shade=0)=>{
    for(let c=0;c<3;c++)out[i+c]=Math.floor((base[c]*(255-t)+colour[c]*t+127)/255)+shade;
  };
  const offset=p.offset??0,dx=noise(seed,0,0,1)&1?offset:-offset;
  const dy=(noise(seed,0,0,2)&1?1:-1)*Math.floor(offset/2);
  const seedX=noise(seed,0,0,3),seedY=noise(seed,0,0,4);
  const band=k.bands?rgb(k.bands[noise(seed,0,0,5)%k.bands.length]):null;
  const bounds=context.scope==='layer'?{x:minX,y:minY,w:maxX-minX+1,h:maxY-minY+1}:{x:0,y:0,w,h};
  const panelW=Math.max(1,Math.floor(bounds.w*(p.column??100)/100));
  const panelX=p.side==='right'?bounds.x+bounds.w-panelW:bounds.x;
  const text=id==='slogan-block'?String(p.text||context.text||'').slice(0,160).trim():'';
  const fry=id==='deep-fry'?k.levels[p.level-1]:null;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const n=y*w+x,i=n*4;
    const insideBand=band&&text&&x>=panelX&&x<panelX+panelW&&y>=bounds.y&&y<bounds.y+bounds.h;
    if(!data[i+3]&&!insideBand)continue;
    const value=luma[n],grain=noise(seed,x,y);
    if(id==='spot-ink'){
      const fibre=(grain%k.fibre)-Math.floor(k.fibre/2);
      const second=sample(x-dx,y-dy)<k.edges[1]+fibre;
      const dark=value<(p.inks===1?k.edges[1]:k.edges[0])+fibre;
      if(dark)blend(i,stock,inks[0],255,fibre>>1);
      else if(p.inks===2&&second)blend(i,stock,inks[1],245,fibre);
      else blend(i,stock,stock,0,fibre>>1);
    }else if(id==='line-pull'){
      const r=p.weight;
      const grad=Math.max(Math.abs(sample(x+r,y)-sample(x-r,y)),Math.abs(sample(x,y+r)-sample(x,y-r)),
        Math.abs(sample(x+r,y+r)-sample(x-r,y-r)));
      const outline=clip(Math.floor((grad-k.edgeLow)*255/(k.edgeHigh-k.edgeLow)),0,255);
      const fill=value<k.solidBelow?96:0;
      blend(i,stock,ink,Math.max(fill,outline),((grain%7)-3));
    }else if(id==='stencil-spray'){
      const jx=Math.floor(noise(seed,x,y,11)*(2*k.radius+1)/256)-k.radius;
      const jy=Math.floor(noise(seed,x,y,12)*(2*k.radius+1)/256)-k.radius;
      const density=255-sample(x+jx,y+jy);
      const cloud=noise(seed,Math.floor(x/7),Math.floor(y/7),13)-128;
      const strength=density+Math.floor(cloud*k.mottle/128);
      const soft=clip((strength-(255-k.threshold))*3+128,0,255);
      const mask=grain<soft;
      const speck=noise(seed,x,y,14)<p.grain/3;
      const tone=mask?(speck?130:240):(speck?44:0);
      blend(i,stock,strength<124?inks[1]:inks[0],tone,(grain%7)-3);
    }else if(id==='stitch'){
      const step=p.cell,xx=(x+seedX)%step,yy=(y+seedY)%step;
      const cx=Math.floor(step/2),s=sample(x-xx+cx,y-yy+cx);
      const index=k.thresholds.findIndex(c=>s<c);
      const ribbon=Math.max(1,Math.floor(step/6));
      const slash=Math.abs(xx-yy),back=Math.abs(xx+yy-(step-1));
      const on=Math.min(slash,back)<ribbon&&xx>0&&xx<step-1;
      const weave=((x+seedX)%3===0?-k.weave:0)+((y+seedY)%4===0?6:0)+(grain%5);
      if(index>=0&&on)blend(i,stock,inks[index],255,(slash===0?14:-7)+(grain%9));
      else blend(i,stock,stock,0,weave);
    }else if(id==='slogan-block'){
      if(insideBand){
        // The label is itself printable stock; fill holes inside the fitted column only.
        out[i+3]=255;
        blend(i,band,band,255,(grain%7)-3);
      }else blend(i,stock,ink,clip((198-value)*2,0,255),(grain%7)-3);
    }else{
      const [block,shift,saturation,contrast,quantum]=fry;
      const rowNoise=noise(seed,0,Math.floor(y/11),17);
      const tear=rowNoise<15?-block:rowNoise>240?block:0;
      const bx=Math.floor((x+tear)/block)*block,by=Math.floor(y/block)*block;
      const at=(xx,ch)=>data[(clip(by,0,h-1)*w+clip(xx,0,w-1))*4+ch];
      const r=at(bx+shift,0),g=at(bx,1),b=at(bx-shift,2);
      const gray=(r*k.luma[0]+g*k.luma[1]+b*k.luma[2]+128)>>8;
      for(let c=0;c<3;c++){
        const colour=c===0?r:c===1?g:b;
        const sat=gray+(colour-gray)*saturation;
        const hot=128+Math.floor((sat-128)*(128+contrast)/128)+Math.floor((grain-128)*contrast/128);
        out[i+c]=clip(Math.round(hot/quantum)*quantum,0,255);
      }
    }
  }
  if(text){
    const pad=Math.max(1,Math.floor(Math.min(panelW,bounds.h)*k.marginPct/100));
    drawSlogan(out,w,h,text,{x:panelX+pad,y:bounds.y+pad,w:panelW-2*pad,h:bounds.h-2*pad},stock,k.lineHeight,k.baseline);
  }
  return {width:w,height:h,data:out};
}
export function applyStyle(image,style,context={}) {
  checkImage(image);
  return rgbaStyle(image,normalizeStyle(style),context);
}
