import {pigmentForEdition} from './edition-pigments.mjs';

const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
const shores=[
  {name:'Foundry',x:0,z:0,url:'/field',kind:0},
  {name:'Observatory',x:-30,z:-26,url:'/atlas',kind:1},
  {name:'House of Experiments',x:30,z:-20,url:'#bench',kind:2},
  {name:'Archive',x:-22,z:25,url:'/field#archive',kind:3}
];
const labels=shores.map(s=>{const a=document.createElement('a');a.textContent=s.name;a.href=s.url;document.querySelector('.labels').append(a);return a});
let angle=.28,mesh,foundryFaces=[];

// Use the same height and pigment samples as the navigable Foundry table.
function surveyRelief(data, id) {
  const edition=data.editions.find(item=>item.id===id);
  const bytes=Uint8Array.from(atob(edition.rgba),char=>char.charCodeAt(0));
  const pigment=pigmentForEdition(id);
  const stride=1, pitch=data.step*stride*1.65, faces=[];
  const samples=new Map();
  for(let row=0;row<data.rows;row+=stride)for(let col=0;col<data.columns;col+=stride){
    const offset=(row*data.columns+col)*4;
    if(!bytes[offset])continue;
    const x=(col-(data.columns-1)/2)*data.step*1.65;
    const z=(row-(data.rows-1)/2)*data.step*1.65;
    const y=(bytes[offset]-1)/64*1.65;
    const rgb=Array.from(bytes.subarray(offset+1,offset+4));
    samples.set(row*data.columns+col,{row,col,x,y,z,rgb});
  }
  for(const {row,col,x,y,z,rgb} of samples.values()){
    const corners=[[x,y,z],[x+pitch,y,z],[x+pitch,y,z+pitch],[x,y,z+pitch]];
    faces.push([corners,'rgb('+rgb.join(',')+')']);
    for(const [side,[dx,dz]] of [[0,-stride],[stride,0],[0,stride],[-stride,0]].entries()){
      const nx=col+dx,nz=row+dz;
      const adjacent=nx>=0&&nx<data.columns&&nz>=0&&nz<data.rows?samples.get(nz*data.columns+nx):undefined;
      const bottom=adjacent?.y??0;
      if(bottom>=y)continue;
      const a=corners[side],b=corners[(side+1)%4];
      const edgeAt=h=>[[b[0],h,b[2]],[a[0],h,a[2]]];
      if(y-bottom>1){
        const high=y-(y-bottom)*.34,low=high-.13;
        faces.push([[a,b,...edgeAt(high)],pigment.floor],
          [[...edgeAt(high).reverse(),...edgeAt(low)],pigment.seam],
          [[...edgeAt(low).reverse(),...edgeAt(bottom)],pigment.ink]);
      }else faces.push([[a,b,...edgeAt(bottom)],pigment.floor]);
    }
  }
  return faces;
}
function draw(){
  if(!mesh)return;
  const w=canvas.clientWidth,h=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2),scale=Math.min(w/94,h/55);
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.scale(dpr,dpr);
  const c=Math.cos(angle),s=Math.sin(angle);
  const project=([x,y,z])=>[w*.5+(x*c-z*s)*scale,h*.52+((z*c+x*s)*.52-y*.86)*scale,z*c+x*s+y*.58];
  const poly=(points,color)=>{ctx.fillStyle=color;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill()};
  const gradient=ctx.createLinearGradient(0,0,w*.22,h);gradient.addColorStop(0,'#253636');gradient.addColorStop(.6,'#54635a');gradient.addColorStop(1,'#263d3e');ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
  for(let i=0;i<1400;i++){const u=(Math.sin(i*123.13)*43758.54)%1,v=(Math.cos(i*76.231)*17514)%1;ctx.fillStyle=i%8?'#c5d2bb19':'#d2dbbc48';ctx.fillRect(Math.abs(u)*w,Math.abs(v)*h,2+Math.abs(u*v)*18,.65)}
  const faces=[];
  shores.forEach(({x,z,kind},j)=>{
    const rings=mesh[j],top=rings[4][0][1],shoreDepth=z*c+x*s;
    let exhibit=false;
    function face(points,color){const p=points.map(([a,b,d])=>project([a+x,b,d+z]));faces.push({p,color,shoreDepth,exhibit,depth:p.reduce((a,v)=>a+v[2],0)/p.length})}
    for(let l=1;l<5;l++)for(let i=0;i<64;i++){let k=(i+1)%64;const light=Math.round(28+l*7+8*Math.cos(i/64*2*Math.PI+angle));face([rings[l-1][i],rings[l-1][k],rings[l][k],rings[l][i]],'hsl(43 12% '+light+'%)')}
    for(let i=0;i<64;i++)face([[0,top,0],rings[4][i],rings[4][(i+1)%64]],'hsl(44 18% '+(61+2*Math.cos(i*.4))+'%)');
    exhibit=true;
    function block(a,d,width,depth,height){
      const base=[[a,top,d],[a+width,top,d],[a+width,top,d+depth],[a,top,d+depth]],lid=base.map(([u,v,q])=>[u,v+height,q]);
      for(let k=0;k<4;k++){let n=(k+1)%4;face([base[k],base[n],lid[n],lid[k]],['#736e5b','#989079','#58594c','#857a63'][k])}face(lid,'#d7c9aa')
    }
    if(kind===0)for(const [points,color] of foundryFaces)face(points.map(([a,b,d])=>[a,top+b,d]),color);
    if(kind===1){block(-3,-1,1.4,2,5);block(2,-1,1.4,2,5);block(-1.6,-1,3.6,2,1)}
    if(kind===2){for(let i=0;i<3;i++)block(-4+i*3,-2,1.3,4,2+i*.8)}
    if(kind===3){for(let i=0;i<5;i++)block(-4+i*1.7,-2,.7,4,2+i*.6)}
    const [lx,ly]=project([x,top-1,z+6]);labels[j].style.left=Math.max(60,Math.min(w-60,lx))+'px';labels[j].style.top=ly+'px'
  });
  faces.sort((a,b)=>a.shoreDepth-b.shoreDepth||a.exhibit-b.exhibit||a.depth-b.depth).forEach(f=>poly(f.p,f.color));
}
document.querySelector('#left').onclick=()=>{angle-=.23;draw()};document.querySelector('#right').onclick=()=>{angle+=.23;draw()};
let drag=null;canvas.onpointerdown=e=>{drag=e.clientX;canvas.setPointerCapture(e.pointerId)};canvas.onpointermove=e=>{if(drag!==null){angle+=(e.clientX-drag)*.007;drag=e.clientX;draw()}};canvas.onlostpointercapture=()=>drag=null;
new ResizeObserver(draw).observe(canvas);
fetch('/trenchReliefs.json').then(r=>r.json()).then(data=>{foundryFaces=surveyRelief(data,3);draw()}).catch(()=>{});
fetch('/shore-mesh.json').then(r=>r.json()).then(data=>{mesh=data;draw()}).catch(()=>{canvas.setAttribute('aria-label','Use the shore directory below')});

const key='trenches-shore-bench-v1',kit=['printer','coffee-cup','cracked-glass','loading-bar'];
let history=[];try{const data=JSON.parse(localStorage.getItem(key));if(Array.isArray(data))history=data.filter(r=>Number.isSafeInteger(r.id)&&kit.includes(r.paste)&&kit.includes(r.splice)&&typeof r.narrow==='boolean'&&(!r.parent||kit.includes(r.parent)))}catch{}
function plate(r,paste){
  const icon=(asset,x,y,size)=>'<image href="/kit-'+asset+'.svg" x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'"/>';
  const cut=r.narrow?65:122;
  const under=r.parent?icon(r.parent,12,4,95):'';
  const paper='<path fill="#b76643" d="M'+cut+' 12l102 3 -4 84 -18 -3 -12 4 -24 -5 -13 4 -32 -4Z"/>';
  const frames='<path fill="#292a25" d="M7 7h226v98H7z"/><path fill="#b8b59a" d="M14 18h'+(cut-17)+'v75H14z M'+(cut+3)+' 18H226v75H'+(cut+3)+'z"/>';
  return '<svg role="img" aria-label="'+(paste?'Layered paste print':'Two-frame splice')+'" viewBox="0 0 240 112">'+(paste?under+paper+icon(r.paste,cut+6,22,69):frames+icon(r.parent||r.paste,14,24,56)+icon(r.splice,cut+8,21,62))+'</svg>'
}
function render(r){
 const area=document.querySelector('#prints');area.replaceChildren();
 for(const paste of [true,false]){const f=document.createElement('figure');f.innerHTML=plate(r,paste);const cap=document.createElement('figcaption');cap.textContent='Shift '+r.id+' · '+(paste?'Avózinha covered '+(r.parent||'bare paper')+' with '+r.paste:'Lobo paired '+(r.parent||r.paste)+' with '+r.splice)+'. '+(r.narrow?'The opening pulled the join left.':'The passage left room for a wide first frame.');f.append(cap);area.append(f)}
}
document.querySelector('#shift').onclick=()=>{
 const last=history.at(-1),narrow=document.querySelector('#room').selectedIndex===1;
 const unused=kit.filter(asset=>asset!==last?.paste&&asset!==last?.splice);
 const paste=unused[narrow?unused.length-1:0],splice=kit.findLast(asset=>asset!==paste&&asset!==last?.splice);
 const round={id:(last?.id||0)+1,narrow,paste,splice,parent:last?.paste||null};history=[...history.slice(-15),round];try{localStorage.setItem(key,JSON.stringify(history))}catch{}render(round)
};
if(history.length)render(history.at(-1));
