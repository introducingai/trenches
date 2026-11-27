// Cut Room uses centered image transforms and a 720px Konva text frame with
// offsetY 20. Reserve the ink itself, including descenders and emoji fallback.
export class UnreadablePrint extends Error {}
const edge = 14, gap = 9, side = 1080;
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const printedSlip = n => n.type === 'asset' &&
  /\/caption_grafts\/|\/dead-internet-office\/text\//.test(n.assetUrl);
function emWidth(text, mono) {
  let width=0;
  for (const c of text) {
    if (/[\uFE0E\uFE0F\u200D]/u.test(c)) continue;
    if (c.codePointAt(0)>126) width+=1.35;
    else if (mono) width+=.65;
    else if (/[MW@%]/.test(c)) width+=1.04;
    else if (/[Iijl.,:;'!| ]/.test(c)) width+=.44;
    else if (/[mw]/.test(c)) width+=.94;
    else width+=.84;
  }
  return Math.max(width,.35);
}
export function inkBounds(n) {
  let cx=n.x,cy=n.y,w,h;
  if (n.type==='asset') { w=n.width; h=n.height; }
  else {
    w=n.fontSize*emWidth(n.text,n.fontFamily!=='Arial')+4;
    h=n.fontSize*1.5+6;
    cy=cy-20+n.fontSize*.5;
  }
  w*=Math.abs(n.scaleX??1); h*=Math.abs(n.scaleY??1);
  const angle=(n.rotation??0)*Math.PI/180;
  const dx=(w*Math.abs(Math.cos(angle))+h*Math.abs(Math.sin(angle)))/2;
  const dy=(w*Math.abs(Math.sin(angle))+h*Math.abs(Math.cos(angle)))/2;
  return {l:cx-dx,r:cx+dx,t:cy-dy,b:cy+dy};
}
const overlaps=(a,b)=>a.l<b.r+gap && b.l<a.r+gap && a.t<b.b+gap && b.t<a.b+gap;
function position(n,obstacles) {
  const box=inkBounds(n), left=n.x-box.l, right=box.r-n.x, top=n.y-box.t, bottom=box.b-n.y;
  const limits=[edge+left,side-edge-right,edge+top,side-edge-bottom];
  if(limits[0]>limits[1] || limits[2]>limits[3]) return false;
  const x0=n.x,y0=n.y;
  const xs=[x0,limits[0],limits[1]],ys=[y0,limits[2],limits[3]];
  for(const b of obstacles) {
    xs.push(Math.floor(b.l-right-gap-1),Math.ceil(b.r+left+gap+1));
    ys.push(Math.floor(b.t-bottom-gap-1),Math.ceil(b.b+top+gap+1));
  }
  let best=null,distance=Infinity;
  for(const xx of xs) for(const yy of ys) {
    const x=clamp(xx,limits[0],limits[1]), y=clamp(yy,limits[2],limits[3]);
    const d=(x-x0)**2+(y-y0)**2;
    if(d>=distance)continue;
    const candidate={l:x-left,r:x+right,t:y-top,b:y+bottom};
    if(obstacles.every(b=>!overlaps(candidate,b))){best={x,y};distance=d;}
  }
  if(!best)return false;
  Object.assign(n,best);obstacles.push(inkBounds(n));return true;
}
function wrap(n) {
  // Keep long custom recipes above 24px and below the native one-line width.
  const rows=[],lineLimit=27; let line='';
  for(const c of n.text.toUpperCase()) {
    if(c==='\n' || emWidth(line+c,n.fontFamily!=='Arial')>lineLimit){
      const split=c==='\n'?-1:line.lastIndexOf(' ');
      if(split>0){rows.push(line.slice(0,split));line=line.slice(split+1);}
      else {rows.push(line);line='';}
    }
    if(c!=='\n')line+=c;
  }
  rows.push(line);
  return rows.map((text,i)=>({...n,id:i?crypto.randomUUID():n.id,text,y:n.y+i*34}));
}
// Wide flat brush marks are solid printed panels (the spliced market strip).
// Native rooms already serialize these as ordinary brush strokes.
function panelBounds(strokes) {
  return strokes.filter(s=>s.size>=64).map(s=>{
    const xs=s.points.filter((_,i)=>i%2===0),ys=s.points.filter((_,i)=>i%2===1),pad=s.size/2;
    return {l:Math.min(...xs)-pad,r:Math.max(...xs)+pad,t:Math.min(...ys)-pad,b:Math.max(...ys)+pad};
  });
}
export function placePanel(scene,x,y,width,height) {
  const panel={type:'asset',rotation:0,x,y,width,height};
  const occupied=scene.nodes.filter(n=>n.type==='asset'&&!printedSlip(n)).map(inkBounds);
  return position(panel,occupied)?panel:null;
}
function tryPlace(nodes,strokes) {
  const fixed=nodes.filter(n=>n.type==='asset'&&!printedSlip(n)).map(inkBounds).concat(panelBounds(strokes));
  for(const n of nodes.filter(n=>n.type==='text'||printedSlip(n))){
    if(n.type==='text'){
      const maxSize=Math.floor(695/emWidth(n.text,n.fontFamily!=='Arial'));
      const start=Math.min(n.fontSize,maxSize),min=Math.min(24,start);
      let ok=false;
      for(let size=start;;size=Math.max(min,size-4)){
        n.fontSize=size;
        if(position(n,fixed)){ok=true;break;}
        if(size===min)break;
      }
      if(!ok)return false;
    }else{
      const w=n.width,h=n.height;let ok=false;
      for(const scale of [1,.85,.70,.55]){
        n.width=Math.round(w*scale);n.height=Math.round(h*scale);
        if(position(n,fixed)){ok=true;break;}
      }
      if(!ok)return false;
    }
  }
  return true;
}
export function fitPrint(scene) {
  const source=scene.nodes.flatMap(n=>n.type==='text'?wrap(n):[n]);
  for(const scale of [1,.78,.56]){
    const nodes=source.map(n=>({...n}));
    if(scale<1)for(const n of nodes)if(n.type==='asset'&&!printedSlip(n)){
      n.x=540+(n.x-540)*scale;n.y=540+(n.y-540)*scale;
      n.width=Math.max(1,Math.round(n.width*scale));n.height=Math.max(1,Math.round(n.height*scale));
    }
    const strokes=scale===1?scene.strokes:scene.strokes.map(s=>({...s,
      size:s.size>=64?s.size:s.size*scale,points:s.points.map(p=>540+(p-540)*scale)}));
    if(tryPlace(nodes,strokes)){
      scene.nodes=nodes;scene.strokes=strokes;
      return scene;
    }
  }
  throw new UnreadablePrint('No readable layout for this print.');
}
