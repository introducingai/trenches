const assert=require('node:assert/strict')
module.exports=function model(b){
 const id=b.readUInt16LE(4),family=b[6],r=b.readInt16LE(13)
 assert(b.toString('ascii',0,4)==='STP1'&&id>=1&&id<=4000&&family<4&&b.length<=512&&r>0&&b[8]>=2)
 let at=17
 function num(){at+=2;return b.readInt16LE(at-2)}
 const point=()=>[num(),num()],take=(n,read)=>Array.from({length:n},read)
 const hull=take(b[7],point),route=take(b[8],point),slots=take(b[9],()=>[point(),point(),num()]),rooms=take(b[10],()=>[point(),point()])
 assert.equal(at,b.length)
 const polys=[],circles=[]
 const iso=([x,z])=>[.866*(x-z),(x+z)/2]
 for(const [[x,z],[w,h]] of rooms){
  assert(w>0&&h>0)
  polys.push([[-1,-1],[-1,1],[1,1],[1,-1]].map(([i,j])=>iso([x+i*w/2,z+j*h/2])))
 }
 for(const [a,b,width] of [...route.slice(1).map((p,i)=>[route[i],p,r]),...slots]){
  assert(width>0)
  for(const p of [a,b])circles.push([...iso(p),width*.866*Math.SQRT2,width*Math.SQRT1_2])
  const x=b[0]-a[0],z=b[1]-a[1],length=Math.hypot(x,z)
  if(length)polys.push([[a,1],[a,-1],[b,-1],[b,1]].map(([[u,v],d])=>iso([u+d*z*width/length,v-d*x*width/length])))
 }
 const extrema=polys.flat().concat(circles.flatMap(([x,y,w,h])=>[[x-w,y-h],[x+w,y+h]]))
 const bounds=[0,1].map(i=>{const p=extrema.map(a=>a[i]);return [Math.min(...p),Math.max(...p)]})
 const [[l,h],[t,u]]=bounds
 const scale=Math.min(492/(h-l),314/(u-t)),cx=307-scale*(l+h)/2,cy=431-scale*(t+u)/2
 const screen=([x,y])=>[cx+x*scale,cy+y*scale],project=p=>screen(iso(p))
 function slice(column){
  const x=(column-cx)/scale,spans=[]
  for(const [a,b,w,h] of circles){
   const q=1-((x-a)/w)**2
   if(q>=0){const d=h*Math.sqrt(q);spans.push([b-d,b+d])}
  }
  for(const poly of polys){
   const ys=[]
   for(let i=0;i<4;i++){
    const [a,b]=poly[i],[c,d]=poly[(i+1)%4]
    if(x===a)ys.push(b)
    if((a<x)!==(c<x))ys.push(b+(x-a)*(d-b)/(c-a))
   }
   if(ys.length)spans.push([Math.min(...ys),Math.max(...ys)])
  }
  const out=[]
  for(const [a,b] of spans.sort((p,q)=>p[0]-q[0])){
   const y=cy+scale*a,z=cy+scale*b,last=out.at(-1)
   if(last&&last[1]>=y-1e-7)last[1]=Math.max(last[1],z)
   else out.push([y,z])
  }
  return out
 }
 return {id,family,g:family===0||family===3,scale,cx,cy,hull,route,r,rooms,slots,project,slice,depth:b.readInt16LE(15)*scale*1.25}
}
