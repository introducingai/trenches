// Intersect the visible excavation polygons with a horizontal picture-plane cut.
function crossing(d){
 const polygons=d.split('Z').filter(Boolean).map(v=>v.match(/-?[\d.]+/g).map(Number))
 let best=-1,hit
 for(let y=540;y>=382;y-=4){
  let spans=[]
  for(const poly of polygons){
   const xs=[]
   for(let i=0,j=poly.length-2;i<poly.length;j=i,i+=2){
    const a=poly[j+1],b=poly[i+1]
    if((a>y)!==(b>y))xs.push(poly[j]+(y-a)*(poly[i]-poly[j])/(b-a))
   }
   xs.sort((a,b)=>a-b)
   for(let i=0;i<xs.length;i+=2)spans.push([xs[i],xs[i+1]])
  }
  let merged=[]
  for(const [a,b] of spans.sort((a,b)=>a[0]-b[0])){
   const last=merged.at(-1)
   if(last&&a<=last[1])last[1]=Math.max(last[1],b)
   else merged.push([a,b])
  }
  if(!merged.length)continue
  let score=merged.reduce((n,[a,b])=>n+Math.min(b-a,54),0)+.37*y
  if(score>best){best=score;hit={y,spans:merged}}
 }
 if(!hit)throw Error('No visible cut')
 return hit
}
const coast12=land.render
function section13(id,base=coast12(id)){
 const split=base.indexOf('<g id="measured">')
 const path=base.slice(split).match(/<path fill="#\w+" d="([^"]+)"/)[1]
 const {y,spans}=crossing(path),random=rng(id,8159)
 const {family,stone}=land.rows[id-1],night=setting(id).sky!=='first light'
 const [rock,light,clay,deep]=({
 'Chalk':['977868','ffdfab','53888c','173344'],
 'Ironstone':['713a35','ed9966','a54833','382031'],
 'Grey marl':['625365','c9b7ac','61778b','211e35'],
 'Ochre shale':['86533d','f3bb6c','b5804f','332339']
 })[stone]||['705365','eab27b','955261','301c37']
 const ink='0d1422',gold='ffae48',iv='ffebc5'
 let s=''
 function p(c,d){s+='<path fill="#'+c+'" d="'+d+'"/>'}
 function rect(c,x,y,w,h){p(c,'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')}
 function line(c,w,d){s+='<path fill="none" stroke="#'+c+'" stroke-width="'+w+'" d="'+d+'"/>'}
 function lamp(x,y,size){s+='<use xlink:href="#ember" transform="translate('+x+' '+y+') scale('+size+')"/>';rect(gold,x-4,y-2,8,4);rect(iv,x-2,y-2,4,3)}
 // Buildings stand on the quay behind the survey, never inside the plan.
 if(!founders.has(id)){
  const right=random(2),x=right?413:14
  s+='<g transform="translate('+x+' 254)">'
  p(ink,'M-10 1L180 1L202 6H-2Z')
  if(family===0||family===3){
   rect(deep,0,-64,174,64)
   for(let n=0;n<5;n++){
    let x=3+n*34
    rect(n%2?clay:light,x,-60,31,57)
    p(n%2?iv:deep,'M'+x+' -21l21 -38h9v15l-28 31Z')
    rect(rock,x+4,-12,20,3)
    for(let j=0;j<10;j++)rect(deep,x+random(29),-58+random(53),2,random(6)+1)
   }
   rect(ink,-2,-67,179,5)
   for(let x of [17,89,153]){line(ink,3,'M'+x+' -62v-9h9v9');lamp(x+9,-61,.48)}
  }else{
   rect(rock,0,-61,166,61)
   rect(light,0,-61,156,61)
   for(let x=7;x<145;x+=31){
    p(deep,'M'+x+' 0v-30a12 12 0 0 1 24 0V0Z')
    rect(ink,x+5,-26,19,26);lamp(x+13,-28,.45)
    rect(clay,x,-55,23,5)
   }
   rect(deep,-3,-65,171,5)
   line(ink,4,'M62 -65l14 -29L92 -65M75 -93l-36 -25')
   p(iv,'M31 -97Q69 -57 102 -120Q69 -115 31 -97')
   p(rock,'M31 -97Q60 -79 102 -120Q68 -56 31 -97')
   line(ink,2,'M31 -97L46 -121L102 -120')
  }
  s+='</g>'
 }
 const horizon=s;s=''
 const bottom=484,dy=bottom-y
 // Preserve the path at original scale, clipping the foreground at the chosen transect.
 rect(ink,0,bottom,627,144)
 let strata=[0,8,20,45,54,83,89,117,143]
 for(let j=0;j<8;j++){
  const top=bottom+strata[j],h=strata[j+1]-strata[j]
  rect([light,rock,deep,clay,rock,light,deep,ink][j],0,top,627,h)
  for(let x=-random(38);x<627;){
   const w=21+random(55)
   p(j%2?deep:rock,'M'+x+' '+top+'l'+w+' 0 -6 3 -'+(w-6)+' -2Z')
   line(ink,.9,'M'+x+' '+top+'l-2 '+Math.round(h*.5)+' 3 '+Math.floor(h*.5))
   x+=w
  }
 }
 for(let n=0;n<850;n++){
  const x=random(627),a=487+random(118)
  p([ink,clay,rock,light][random(4)],'M'+x+' '+a+'l'+(random(6)+1)+' -1 -2 2Z')
 }
 for(let n=0;n<14;n++){
  let x=random(627)
  line(ink,1.6,'M'+x+' 489l-4 17 7 9 -13 27 4 6 -11 24')
  line(rock,1,'M'+x+' 513l10 5 5 16')
 }
 for(let n=0;n<68;n++){
  const x=random(627),y=606+random(21)
  line(n%3?deep:rock,1,'M'+x+' '+y+'h'+(6+random(48)))
 }
 for(const [a,b] of spans){
  const w=b-a
  rect(ink,a,484,w,143)
  if(w<6)continue
  s+='<g transform="translate('+a+' 484) scale('+w/100+' 1)">'
  p(deep,'M0 0L31 37V96L0 144ZM100 0L76 38V95L100 144Z')
  p(clay,'M0 0L31 37V42L0 13ZM100 0L76 38V43L100 9Z')
  p(rock,'M0 21L31 45V49L0 29ZM100 22L76 45V48L100 29Z')
  p('152c39','M0 143L31 95H76L100 143Z')
  const kind=random(3)
 if(kind===0||w>75){
 rect('673324',35,56,36,39);rect('e68639',40,60,26,35)
  rect(iv,43,64,18,31);rect(ink,46,69,14,26)
  for(let j=0;j<4;j++)rect(rock,46,72+6*j,14,2)
 }else if(kind===1){
 for(let j=0;j<4;j++){rect(rock,31,52+j*11,42,3);rect(j%2?gold:clay,35,46+j*11,14+j*3,5)}
 }else{
 rect(deep,30,43,46,54)
 for(let j=0;j<6;j++)rect(j===3?iv:clay,32+j*7,50,3,41)
 }
 for(let j=0;j<12;j++)rect(j%3?gold:iv,35+random(17),96+random(41),6+random(22),1)
  line(rock,4,'M10 127V14H91V123M24 103V31H81V103')
  line(light,1.4,'M14 122V17H89M27 100V34H79')
  line(gold,2,'M9 23Q49 45 91 22')
  if(w>72){
 for(let j=0;j<8;j++){
 line(rock,1,'M0 '+(38+11*j)+'L30 '+(52+j*6)+'M100 '+(38+11*j)+'L76 '+(52+j*6))
 }
 line(clay,2,'M0 45L27 54H73L100 45M0 48L27 57H73L100 48')
 line(gold,1,'M0 48L27 57H73L100 48')
 }
 if(w>24&&kind!==1){
   line(light,2,'M5 0L23 126M18 0L36 126')
   for(let n=0;n<12;n++)line(light,1.6,'M'+(6+n*1.4)+' '+(7+n*10)+'h13')
  }
  s+='</g>'
  lamp(Math.round((a+b)/2),520,.64)
 }
 const wall=s
 const a=base.indexOf('>')+1,z=base.lastIndexOf('<defs>'),ground=base.indexOf('<clipPath id="paving"')
 const sky0=base.slice(a,ground)
 const sky=dy<=0?sky0:'<clipPath id="upper"><rect x="0" y="-120" width="627" height="377"/></clipPath><clipPath id="lower"><rect x="0" y="257" width="627" height="370"/></clipPath><g clip-path="url(#upper)"><g transform="translate(0 '+(-dy)+') scale(1 '+((257+dy)/257)+')">'+sky0+'</g></g><g clip-path="url(#lower)">'+sky0+'</g>'
 const pad=dy>0?'<rect width="627" height="'+dy+'" fill="#'+(night?'152938':'733749')+'"/>':''
 return base.slice(0,a)+pad+'<g transform="translate(0 '+dy+')">'+sky+horizon+base.slice(ground,z)+'</g>'+wall+base.slice(z)
}
