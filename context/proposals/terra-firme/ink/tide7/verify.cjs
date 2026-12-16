const assert=require('node:assert/strict'),{model}=require('./render.cjs')
module.exports=function verify(b,close){
 const {route,rooms,project,slice,r,scale,cx,cy}=model(b,close)
 let tests=0,inside=0
 for(let i=0;i<route.length;i++){
 const [x,y]=project(route[i])
 assert(slice(x).some(([a,z])=>a<=y&&y<=z))
 if(!close)assert(x>=r*scale*.866*Math.SQRT2&&x<=627-r*scale*.866*Math.SQRT2&&y>=r*scale*Math.SQRT1_2&&y<=627-r*scale*Math.SQRT1_2)
 }
 if(!close)for(const [[x,y],[w,h]] of rooms)for(let a of [-1,1])for(let c of [-1,1])assert(project([x+a*w/2,y+c*h/2]).every(v=>v>=0&&v<=627))
 for(let x=0;x<627;x+=3){
 const spans=slice(x)
 for(let y=.31;y<627;y+=3){
 const a=(x-cx)/(1.732*scale)+(y-cy)/scale,c=(y-cy)/scale-(x-cx)/(1.732*scale)
 const hit=rooms.some(([[u,v],[w,h]])=>Math.abs(a-u)<=w/2&&Math.abs(c-v)<=h/2)||route.some(([u,v],i)=>{
 if(!i)return false
 const dx=route[i-1][0]-u,dy=route[i-1][1]-v
 const t=Math.min(1,Math.max(0,((a-u)*dx+(c-v)*dy)/(dx*dx+dy*dy)))
 return (a-u-t*dx)**2+(c-v-t*dy)**2<=r*r})
 assert.equal(spans.some(([l,h])=>y>=l&&y<=h),hit)
 tests++;inside+=+hit}}
 assert(inside>0);console.log(b[4],close?'detail':'overview',tests,'checked',inside,'inside')
}
