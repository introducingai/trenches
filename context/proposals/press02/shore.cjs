module.exports=function shore(m){
 const warm=m.family===3
 let n=m.id+871,R=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)
 const ink=warm?'251b31':'0c2032',cream='ffdfaa',gold='ffad4a',wall=warm?'9d5c56':'c4a67e'
 let s=''
 const path=(c,d,w=0)=>s+='<path '+(w?'fill="none" stroke="#'+c+'" stroke-width="'+w+'"':'fill="#'+c+'"')+' d="'+d+'"/>'
 const box=(c,x,y,w,h)=>path(c,'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')
 const line=(c,x,y,u,v,w=1)=>path(c,'M'+[x,y]+'L'+[u,v],w)
 const glow=(x,y)=>s+='<use xlink:href="#ember" transform="translate('+x+' '+y+')"/>'
 const dot=(c,x,y,r)=>s+='<circle fill="#'+c+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
 box(wall,0,0,627,627)
 const sky=warm?['743453','9f475d','c65a62','de7066','f79372','ffb479']:['07182b','11283e','163550','1b4158','295469','456b72']
 sky.forEach((c,i)=>box(c,0,i*27,627,28))
 dot(warm?'ffdf98':'fff0cb',454,65,32)
 for(let i=0;i<105;i++){
  let y=R()*124|0,x=R()*627|0
  path(sky[Math.max(0,(y/27|0)-1)],'M'+[x,y]+'l32 -4 15 2 6 -1 38 4Z')
 }
 for(let j=0;j<3;j++){
  let d='M0 180'
  for(let x=0;x<=640;x+=8)d+='L'+[x,Math.round(112+j*15+Math.sin(x/62+j)*21+Math.sin(x/26)*9+R()*7)]
  path((warm?['a04c57','733648',ink]:['244257','182e44',ink])[j],d+'V200H0Z')
 }
 if(warm){
  for(let j=0;j<3;j++)for(let x=-24;x<627;){
   let w=28+(R()*39|0),y=114+j*32+(R()*30|0)-Math.round(20*Math.sin(x/85))
   box(['493047','724052','9c5251','52354a','a15952'][R()*5|0],x,y,w,70)
   box(ink,x+w-10,y,10,70)
   path(ink,'M'+[x-3,y]+'l'+[w-10,-9]+'l16 9v4h-'+(w+6)+'Z')
   for(let u=x+5;u<x+w-15;u+=12){
    box(ink,u,y+9,8,13)
    if(R()<.58)box(R()<.6?cream:gold,u+1,y+10,5,8)
   }
   x+=w
  }
 }else{
  box('0b3043',0,172,627,72)
  for(let j=0;j<480;j++){
   let x=R()*627|0,y=174+(R()*67|0)
   line(Math.abs(x-454)<(y-168)*.56?cream:'23566a',x,y,x+(R()*20|0),y,1)
  }
  for(let x=0;x<627;x+=4)if(R()<.8){
   dot(gold,x,168-R()*9|0,1.4)
   for(let j=0;j<7;j++)line('cd9360',x,174+j*3,x+3,174+j*3,.8)
  }
 }
 for(let [x,y] of [[56,34],[110,66],[582,85]]){
  path(ink,'M'+[x,y]+'q-24 52 -8 150h9q-20 -84 -1 -150')
  for(let i=-3;i<=3;i++){
   let u=i*22,v=24-Math.abs(i)*7
   path(ink,'M'+[x,y]+'q'+[u/2,-40,u,v]+'q'+[-u/2,-28,-u,7-v])
   for(let k=1;k<12;k++){
    let t=k/12,a=x+t*u,b=y-80*t*(1-t)+v*t*t
    line(ink,a|0,b|0,(a+u*.13)|0,(b+10+R()*9)|0,2)
   }
  }
 }
 box(warm?'bf7966':'dfc197',0,241,627,386)
 for(let y=242;y<627;y+=14){
  line(warm?'97575b':'b59676',0,y,627,y,.8)
  for(let x=(y%4)*13;x<627;x+=52)line(wall,x,y,x+19,y+14,1)
 }
 // Torn poster wall and lamp reflections.
 for(let x=-10;x<320;x+=42){
  box(ink,x,149,43,98);box('d4b18a',x+2,151,39,86)
  for(let j=0;j<32;j++){
   let a=x+3+(R()*24|0),b=152+(R()*63|0)
   path([ink,'ba584a','f8d59e','326270'][R()*4|0],'M'+[a,b]+'l11 -2 -1 14 -4 -2 -7 8Z')
  }
 }
 for(let x=324;x<630;x+=32){
  line(ink,x,220,x,244,3);dot(cream,x,220,2)
  path(ink,'M'+[x,224]+'q16 10 32 0',2)
 }
 for(let x of [36,281,539]){
  line(ink,x,242,x,114,4)
  path(ink,'M'+[x,116]+'q12 -31 34 0',4)
  path(ink,'M'+[x+20,119]+'l14 -10 14 10Z')
  glow(x+34,121);dot(cream,x+34,121,4)
  s+='<use xlink:href="#gleam" transform="translate('+(x+34)+' 244) scale(1.3 .63)"/>'
 }
 if(!warm)for(let x of [32,602])for(let y=286;y<625;y+=40){
  dot(ink,x,y,13);dot(cream,x,y,10)
  for(let i=0;i<4;i++)dot(warm?'943e4b':'13546c',x+Math.round(Math.sin(i*1.571)*5),y+Math.round(Math.cos(i*1.571)*5),3.7)
 }
 if(!warm){box('ad3124',179,201,22,25);box('e3552b',180,220,32,6);for(let x of [181,197,209])line('ae3825',x,225,x-2,244,3);for(let x=183;x<200;x+=4)line('551f28',x,206,x,215,2)}
 for(let i=0;i<190;i++){let x=R()*136|0,y=546+x*.58+R()*64|0;if(i%2)x=627-x;let d=i%2?-1:1;path([ink,'163542','245050'][R()*3|0],'M'+[x,y]+'q'+[d*4,-21,d*24,-25]+'q'+[-d*5,22,-d*24,25])}
 return s
}
