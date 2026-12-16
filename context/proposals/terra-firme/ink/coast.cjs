// Studio contours, no raster elements in the SVG. Node 24 + sharp.
const sharp=require("sharp"),fs=require("node:fs"),crypto=require("node:crypto")
const [source,out]=process.argv.slice(2), W=627
const hash=['a718718368737f921c234bd9a2803476123ddbbe8efe07c74ce24a69ad08d70c','bf91198047c7cb50603f70c269c6635acfb15d7d1a70ffd9f7da13d87cbe6b0e']
async function vector(input,x,y,name){
 const raw=await sharp(input).extract({left:x*W,top:y*W,width:W,height:W}).removeAlpha().median(x?2:3).blur(x?.62:1.1).raw().toBuffer()
 const colors=new Map(),S=W+1,buf=new Uint32Array(W*W)
 const histogram=new Map()
 for(let i=0;i<raw.length;i+=3){
  const c=raw.readUIntBE(i,3)&0xf8f8f8
  histogram.set(c,(histogram.get(c)||0)+1)
 }
 const rgb=c=>[c>>16,(c>>8)&255,c&255]
 const palette=[],cache=new Map()
 function nearest(r,g,b){
  let best=1e9,j=0
  for(let i=0;i<palette.length;i++){
   const t=palette[i],d=(r-t[0])**2+(g-t[1])**2+(b-t[2])**2
   if(d<best){best=d;j=i}
  }
  return [j,best]
 }
 for(const [c] of [...histogram].sort((a,b)=>b[1]-a[1])){
  const p=rgb(c).map(n=>n+4)
  if(nearest(...p)[1]>180)palette.push(p)
  if(palette.length>=(x?128:80))break
 }
 for(let pass=0;pass<4;pass++){
  let sums=palette.map(()=>[0,0,0,0])
  for(let i=0;i<buf.length;i++){
   const k=i*3,r=raw[k],g=raw[k+1],b=raw[k+2],idx=nearest(r,g,b)[0],a=sums[idx]
   a[0]+=r;a[1]+=g;a[2]+=b;a[3]++
   buf[i]=palette[idx].reduce((v,n)=>v*256+n,0)
  }
  sums.forEach((a,i)=>{if(a[3])palette[i]=a.slice(0,3).map(n=>Math.round(n/a[3]))})
 }
 const color=i=>buf[i]
 function edge(c,a,b){
   let g=colors.get(c);if(!g)colors.set(c,g=new Map())
   if(!g.has(a))g.set(a,[b]);else g.get(a).push(b)
 }
 for(let j=0;j<W;j++)for(let i=0;i<W;i++){
   let k=j*W+i,a=j*S+i,c=color(k)
   if(!j||c!==color(k-W))edge(c,a,a+1)
   if(i===W-1||c!==color(k+1))edge(c,a+1,a+1+S)
   if(j===W-1||c!==color(k+W))edge(c,a+1+S,a+S)
   if(!i||c!==color(k-1))edge(c,a+S,a)
 }
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 627 627" width="1024" height="1024"><rect width="627" height="627" fill="#CAB394"/>'
 for(const [c,g] of colors){
   let d=''
   for(let start of g.keys())while(g.has(start)){
     let a=start,p=[],last=0
     do{
       let edges=g.get(a),b=edges.pop();if(!edges.length)g.delete(a)
       if(b-a!==last)p.push(a)
       last=b-a;a=b
     }while(a!==start)
     d+='M'+(start%S)+' '+Math.floor(start/S)
     for(let i=1;i<p.length;i++){let v=p[i]-p[i-1];d+=v%S?'h'+v:'v'+v/S}
     d+='z'
   }
   let ink='#'+c.toString(16).padStart(6,'0')
   svg+='<path fill="'+ink+'" stroke="'+ink+'" stroke-width=".48" fill-rule="evenodd" d="'+d+'"/>'
 }
 svg+='</svg>'
 fs.writeFileSync(out+'/'+name+'.svg',svg)
 console.log(name,colors.size,svg.length)
}
;(async()=>{fs.mkdirSync(out,{recursive:true});for(const [k,file] of ['north','south'].entries()){
 const b=fs.readFileSync(source+'/'+file+'.webp')
 if(crypto.createHash('sha256').update(b).digest('hex')!==hash[k])throw Error('wrong source')
 for(let j=0;j<2;j++)for(let i=0;i<2;i++)await vector(b,i,j,[6,9,3132,43][k*2+j]+'-'+(i?'trench':'resident'))
}})()
