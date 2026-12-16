const crypto=require('node:crypto')
const hash=b=>crypto.createHash('sha256').update(b).digest('hex')
function lobo(src){
 if(hash(src)!=='3f93dab464af5cb931d2bda3c1bb8ed43a5f839374111b6a20893508e4741bb3')throw Error('Dome revision')
 return src.replace('<g id="rear-collar">','<path d="M76 263H519M300 20V501" stroke="#FDE8C8" fill="none"/><g id="rear-collar">').replace('<g id="coat">',`<g id="crown-seam" fill="none" stroke="#7E5843" stroke-width="3" stroke-dasharray="1.5 11"><path d="M45 129Q106 148 164 146T342 183"/></g>
<g id="pleated"><path fill="#0A1021" d="M230 244L295 281 395 288 452 296 422 373 402 405 294 348 258 315Z"/>
<path fill="#E7BD92" d="M240 252L291 280C348 296 393 264 454 295L450 304C395 275 342 307 292 288L268 326 262 319 276 280Z"/>
<path stroke="#35232B" stroke-width="4" stroke-dasharray="2 5" fill="none" d="M267 318L284 283C348 302 395 268 452 299"/>
<path fill="#151C37" d="M290 290Q356 301 402 286L450 304 425 365 402 403 363 382 270 322Z"/>
<path fill="#273455" d="M290 290Q355 301 402 286L410 324Q344 326 290 290M280 307L409 338 405 364ZM273 321L404 376 402 398Z"/>
<path fill="#090F20" d="M288 296Q368 334 433 320L411 340 282 306 408 361 427 340 404 376 273 321 289 337 402 403 364 385 268 323Z"/>
<path fill="#364263" d="M391 290L403 287 410 323 404 317Z"/><path fill="none" stroke="#71667A" stroke-width="1.3" d="M285 301Q355 328 407 330M278 316L405 366M395 398L416 359"/><path fill="#0F1424" d="M271 325L397 402 376 400 300 359Z"/></g><g id="coat">`)
 .replace('</svg>', '<path id="film-tab" fill="#F24723" d="M464 586L476 543Q481 533 492 539L484 589Z"/></svg>')
}
function coast(b,close=false,section=true){
 if(hash(b)!=='89a43ba535414e3887bb7baf360023f73eb5c755edf7536e88110356ef174ec1')throw Error('expected the pinned #6 plan')
 const h=i=>b.readInt16LE(i),k=17+4*b[7],radius=h(13),depth=h(15)
 const span=h(k)-h(k+4),run=span/1000
 let seed=b.readUInt32LE(4),s='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 627 627">'
 const R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),f=x=>Math.round(x*10)/10
 const ink='#071B32',sea='#06364B',foam='#FCE1B6',sand='#DFB584',tile='#12486A',gold='#F9AC4F',green='#16797C'
 function p(c,d){s+='<path fill="'+c+'" d="'+d+'"/>'}
 function line(c,w,d){s+='<path fill="none" stroke="'+c+'" stroke-width="'+w+'" d="'+d+'"/>'}
 const xy=(x,y)=>f(x)+' '+f(y),rect=(c,x,y,w,h)=>p(c,'M'+xy(x,y)+'h'+f(w)+'v'+f(h)+'h-'+f(w)+'Z')
 const circle=(c,x,y,r)=>s+='<circle fill="'+c+'" cx="'+f(x)+'" cy="'+f(y)+'" r="'+f(r)+'"/>'
 const group=t=>s+='<g transform="'+t+'">',end=()=>s+='</g>'
 rect('#08223B',0,0,627,627)
 for(let i=0;i<52;i++){
 let x=R()*640,y=R()*134,d='M'+xy(x,y)
 for(let j=0;j<14;j++)d+='l'+xy(9,R()*9-5)
 p(i%2?'#16425A':'#0E354D',d+'l-30 7-63 2Z')}
 rect(sea,0,150,627,190)
 for(let i=0;i<600;i++){
 let x=R()*632,y=150+R()*91
 p(i%12?i%3?'#0C5362':ink:foam,'M'+xy(x,y)+'l'+xy(3+R()*45,-R()*3)+'l-6 2Z')}
 for(let i=0;i<8;i++){
 let d='M'+xy(270+R()*300,153+i*9)
 for(let j=0;j<46;j++)d+='l'+xy(6,R()*5-2.4)
 line(foam,1.5,d);for(let j=0;j<50;j++){let a=R()*260+360;p(j%3?foam:'#54908E','M'+xy(a,153+i*9+R()*7)+'l'+xy(1+R()*6,R()*2)+'l-3 1Z')}}
 p(sand,'M0 266L358 222 627 238V627H0Z')
 // Ripples of reflected colour stop at the upper promenade.
 p('#a47b63','M0 269L350 222 627 238V280L0 385Z')
 const flecks=['','','','','']
 for(let i=0;i<1330;i++){
 let x=R()*637,y=271-x*.06+R()*(113-x*.112)
 flecks[i%4]+='M'+xy(x,y)+'l'+xy(R()*20+3,-R()*3)}
 for(let [x,y,h] of [[25,292,83],[156,253,80],[181,252,58],[226,241,65],[275,257,52],[337,243,51],[384,235,48]]){
 for(let i=0;i<79;i++){
 const v=R()*h
 flecks[i%3?4:0]+='M'+xy(x+R()*(v*.32+5)-v*.16-5,y+v)+'h'+f(1+R()*10)}}
 ;[foam,'#946655','#775248','#d6aa77','#ffd079'].forEach((c,i)=>line(c,i===4?1.7:1.2,flecks[i]))
  for(let [x,y,w,h] of [[72,255,1,1],[146,250,.62,.82],[178,247,.6,.92],[219,240,.51,.71],[259,234,.48,.53],[310,235,.72,.83],[361,231,.55,.62],[400,231,.45,.54]])s+=impression('gleam',x,y,w,h)
 // Listening station
 p(foam,'M0 172L133 147 302 174 302 224 0 271Z')
 p('#CD9867','M136 148L302 174V225L136 243Z')
 line(tile,6,'M0 180L130 158 301 180M0 230L135 213')
 for(let i=0;i<7;i++){
 let x=144+i*22,y=173+i*1.3
 p(ink,'M'+xy(x,230-i*1.1)+'V'+f(y+12)+'q9-21 18 0V'+f(228-i)+'Z')
 rect(gold,x+6,y+22,7,12);s+=impression('ember',x+9,y+28,.62);rect(foam,x+19,y+4,3,44-i*2)}
 for(let j=0;j<3;j++){rect(tile,0,188+j*12,63,7)}
 function flower(x,y,sc,c){
 group('translate('+xy(x,y)+') scale('+sc+')')
 for(let i=0;i<8;i++){
 group('rotate('+i*45+')')
 p(c,'M0-4Q-9-12-6-18L-3-17Q-5-23 0-27Q5-23 3-17L6-18Q9-12 0-4')
 line(foam,1.3,'M0-7V-19');end()}
 circle(c,0,0,5);circle(foam,0,0,2);end()}
  flower(99,199,.95,tile)
 line(tile,2,'M68 170V224M128 163V215M0 246L135 225')
 for(let x=4;x<137;x+=9)rect(tile,x,247-x*.14,6,5)
 for(let j=0;j<7;j++){
 let x=150+j*22,y=195+j*1.3
 line(ink,1,'M'+xy(x+3,y)+'v12M'+xy(x,y+6)+'h7')}
 for(let j=0;j<7;j++)rect(j%2?ink:foam,133-j*4,229+j*4,60+j*7,4)
 rect(ink,79,139,134,14)
 for(let j=0;j<11;j++)rect(j%3?gold:sand,82+j*12,142,6,9)
 line(ink,6,'M137 140L173 69 203 141M155 135L198 72')
 line(sand,2,'M135 140L171 69 201 141M153 135L196 72')
 group('translate(192 69) rotate(40)')
 p('#BC8760','M-84 0Q-52 94 69 25L84 0Z')
 s+='<ellipse rx="85" ry="30" fill="#FFE0AD" stroke="#211E29" stroke-width="2"/>'
 line('#AE7854',1,'M-49-25Q-31 5-43 25M-19-29Q-1 0-20 30M16-29Q32 0 18 29M44-25Q59 0 48 25M-81-7Q-3 9 83 0')
 line(ink,3,'M-62 20L38-41 52 23M-12 30L38-41 24 28');circle(ink,38,-41,8);circle(foam,39,-43,6);end()
 function bush(x,y,r){
 for(let j=0;j<23;j++){
 let u=x+(R()-.5)*r*2,v=y-R()*r*.48
 const a=(j%7-3)*.16
 const l=r*(.48+.14*(j%4))
 p([ink,'#143a41','#1b5152'][j%3],'M'+xy(u,v)+'q'+xy((a-.43)*l,-.86*l)+' '+xy(a*l,-l)+'q'+xy((.25-a)*l,.28*l)+' '+xy(-a*l,l))
 if(j%3===1)line('#609582',.74,'M'+xy(u,v-2)+'l'+xy(a*l*.85,-l*.82))
 }}
 // Tile border along the station apron.
 for(let x=0;x<437;x+=24){
 const y=286-x*.114
 p(tile,'M'+xy(x,y)+'l22-2 9 5-22 3Z')
 p(foam,'M'+xy(x+6,y+1)+'l8-2 8 1-7 3Z')}
 // Tide pools in the limestone shelf
 for(let i=0;i<14;i++){
 let y=251+i*31,x=622-(y-229)*.35+R()*19
 p(ink,'M'+xy(x-13,y)+'l-7 23 -5 26H645V'+f(y-6)+'Z')
 p(sand,'M'+xy(x-15,y+9)+'l-6 17 -4 13H645V'+f(y)+'Z')
 line(foam,3,'M'+xy(x-13,y+1)+'l-6 19 8 12')
 for(let j=0;j<64;j++){
 let a=x+R()*151;rect(j%3?'#AE8465':ink,a,y+R()*27,R()*4,1)}
 if(i%2===1)bush(x+9,y+10,8+i*.95)
 }
 for(let i=0;i<4;i++){
 let x=619-i*20,y=382+i*70,r=34+i*12
 let shape='M'+xy(x-r,y)+'l9-9 11 1 7-6 16 2 8-7H644v28L'+xy(x-r+14,y+11)+'Z'
 line(foam,6,shape);p(ink,shape)
 p(sea,'M'+xy(x-r+6,y+2)+'l13-5 12 1 12-6H644v14L'+xy(x-r+16,y+9)+'Z')
 for(let j=0;j<46;j++)rect(j%8?green:foam,x-r+15+R()*87,y-3+R()*10,1+R()*9,.8)
 for(let j=0;j<19;j++)rect(gold,x+R()*6,y-7+R()*14,2+R()*7,.8)}
  bush(45,266,22);bush(100,253,12);bush(228,234,12);bush(116,332,15)
 // Manganese blue and ivory inset pavement.
 group('matrix(.94 .37 -.85 .47 426 299)')
 for(let j=-2;j<4;j++){
 rect(foam,j*35,-18,35,35)
 line(tile,1.3,'M'+xy(j*35,-18)+'h35v35h-35Z')
 flower(j*35+17,0,.61,tile)}
 end()
 // low parapet and lamps
 for(let i=0;i<4;i++){
 let x=[24,276,337,385][i],y=[294,259,245,236][i],z=[1,.68,.49,.32][i]
 group('translate('+xy(x,y)+') scale('+z+')')
 line(ink,5,'M0 0V-186q0-38 26-38t26 26')
 line(gold,2,'M0 0V-186q0-38 26-38t26 26')
 rect(ink,-7,-18,14,18);rect(gold,-4,-18,4,18)
 p(ink,'M31-191L43-202H62L72-191Z');rect(gold,31,-193,40,3);circle('#FFF6CE',52,-189,6);line(foam,1,'M17-190H87M52-188v14')
 for(let j=0;j<12;j++)rect(j%2?gold:foam,-10+R()*15,2+j*2,R()*18,1.8)
 p('#d78839','M32-190L42-181H62L71-190Z')
 s+=impression('ember',52,-188,1.6);circle('#fff5bd',52,-188,4)
 end()}
 const start=s.length
 if(section){
 // Broken limestone shelves foreground the tidal basin.
 for(let side of [-1,1]){
 let edge=side===1?627:0
 for(let j=0;j<5;j++){
 let x=edge-side*(35+j*23),y=398+j*57+(side>0?92:0)
 let d='M'+xy(edge,y-33)
 for(let k=0;k<8;k++)d+='L'+xy(edge-side*(k+1)*Math.abs(x-edge)/8,y-34+k*5-R()*12)
 d+='l'+xy(-side*12,22)+' '+xy(side*9,13)+' '+xy(-side*28,9)+' '+xy(side*4,18)
 p(ink,d+'L'+xy(edge,y+111)+'Z')
 p(j%2?sand:foam,d+'L'+xy(edge,y+79)+'Z')
 for(let k=0;k<55;k++){
 let a=R(),u=edge+a*(x-edge),v=y+30*a+R()*33-18
 rect(k%4?'#b78967':ink,u,v,1+R()*6,.5+R()*2)}
 bush(x+side*10,y+14,17+j*3)
 bush(x+side*29,y+19,13+j*4)
 }}
 if(!close){
 p(ink,'M229 454L255 464 281 470 301 526 283 579 223 618 219 561 235 512Z')
 p('#946856','M242 449L262 461 285 495 289 544 266 575 245 583 259 531Z')
 p('#be9061','M251 557L280 533 258 575 223 591Z')
 line(foam,2,'M223 593l29-10 22-14M226 602l13-3M203 603l18-7')
 p(sand,'M245 479l16-6 20 17-12 24-13 20-28 12 5-35Z')
 p(foam,'M227 532l35-20-12 29-29 22Z')
 for(let k=0;k<75;k++){
 let a=R()*29+233,b=R()*40+482
 rect(k%3?'#83554b':'#fdd4a7',a,b,R()*2,1+R()*3)}
 bush(251,529,20);bush(263,510,14)}
 }
 return s.slice(0,start)+excavate(b,close,section,s.slice(start))+'</svg>'
}
function print(svg,compact=false){
 if(svg.includes('id="measured"'))return pigment(svg)
 if(compact){
 // Opaque flecks on a hard-edged paper plate, no compositing filters.
 let speck='',n=212
 const rnd=()=>((n=Math.imul(n,1664525)+1013904223>>>0)%940)/10
 for(let i=0;i<490;i++)speck+='M'+rnd()+' '+rnd()+'l.4 .2'
 return svg.replace(/<circle [^>]*fill="url\(#light\)"[^>]*\/>/g,'').replace('</svg>','<defs><pattern id="dots" width="94" height="94" patternUnits="userSpaceOnUse"><path stroke="#422f35" stroke-width=".37" d="'+speck+'"/></pattern></defs><path d="M0 0H627V627H0Z" fill="url(#dots)"/></svg>')
 }
 let n=723,R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)%10000)/100
 let d='<defs><radialGradient id="light"><stop stop-color="#ffedab"/><stop offset=".24" stop-color="#ffaf42" stop-opacity=".55"/><stop offset="1" stop-color="#ff8128" stop-opacity="0"/></radialGradient><pattern id="tooth" width="100" height="100" patternUnits="userSpaceOnUse">'
 for(let j=0;j<4;j++){
 let q=''
 for(let i=0;i<1350;i++)q+='M'+R()+' '+R()+'l'+(i%23?'.4 .35':'1.8 -.3')
 d+='<path stroke="'+(j%2?'#ffefcc':'#221124')+'" opacity="'+(j<2?.16:.085)+'" stroke-width="'+(j<2?.65:1.2)+'" d="'+q+'"/>'
 }
 return svg.replace('</svg>',d+'</pattern></defs><path fill="url(#tooth)" d="M0 0H627V627H0Z"/></svg>')
}
function survey(b){
 const h=i=>b.readInt16LE(i),id=h(4)
 if(![6,9].includes(id)||hash(b)!==({6:'89a43ba535414e3887bb7baf360023f73eb5c755edf7536e88110356ef174ec1',9:'62021e4fa41f652847cc35d2ba9e049d3c6056cf511fdf2da2beaa38980ee784'})[id])throw Error('plan mismatch')
 let k=17,read=n=>Array.from({length:n},()=>{k+=4;return [h(k-4),h(k-2)]})
 const hull=read(b[7]),route=read(b[8]),rooms=Array.from({length:b[10]},()=>read(2))
 if(k!==b.length)throw Error('format')
 const d=a=>'M'+a.join('L')
 const path='<path d="'+d(route)+'" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="'+2*h(13)+'"/>'+rooms.map(([[x,y],[w,l]])=>'<rect fill="currentColor" x="'+(x-w/2)+'" y="'+(y-l/2)+'" width="'+w+'" height="'+l+'"/>').join('')
 return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-14500 -14500 29000 29000" width="1024" height="1024"><rect x="-14500" y="-14500" width="29000" height="29000" fill="#111727"/><path fill="#efd6b0" d="'+d(hull)+'Z"/><g color="#215467">'+path+'</g><path d="'+d(route)+'" stroke="#ffae62" stroke-width="65" fill="none"/></svg>'
}
module.exports={excavate,lobo,coast,print,survey,hash}
// Survey projection. Each screen column intersects the union of route capsules and windows.
function model(b,close){
 survey(b)
 const h=i=>b.readInt16LE(i),g=h(4)===9,r=h(13)
 const [scale,cx,cy]=g?(close?[.072,515,289]:[.041,326,373]):(close?[.053,-56,320]:[.025,267,398])
 const project=([x,z])=>[cx+scale*.866*(x-z),cy+scale*.5*(x+z)]
 let k=17,read=()=>{k+=4;return [h(k-4),h(k-2)]}
 const hull=Array.from({length:b[7]},read),route=Array.from({length:b[8]},read),rooms=Array.from({length:b[10]},()=>[read(),read()])
 const shapes=rooms.map(([[x,z],[w,l]])=>[[x-w/2,z-l/2],[x+w/2,z-l/2],[x+w/2,z+l/2],[x-w/2,z+l/2]].map(project))
 for(let i=1;i<route.length;i++){
 const [x,y]=route[i-1],[u,v]=route[i],d=r/Math.hypot(u-x,v-y),a=(v-y)*d,c=(x-u)*d
 shapes.push([[x+a,y+c],[x-a,y-c],[u-a,v-c],[u+a,v+c]].map(project))}
 const centers=route.map(project),rx=scale*.866*Math.SQRT2*r,ry=scale*Math.SQRT1_2*r
 function slice(x){
 const all=[]
 for(let [u,v] of centers){
 let q=1-((x-u)/rx)**2
 if(q>0){let m=ry*Math.sqrt(q);all.push([v-m,v+m])}}
 for(let poly of shapes){
 let ys=[]
 for(let i=0;i<4;i++){
 let [a,c]=poly[i],[d,e]=poly[(i+1)%4]
 if((a<=x)!=(d<=x))ys.push(c+(e-c)*(x-a)/(d-a))}
 if(ys.length)all.push([Math.min(...ys),Math.max(...ys)])}
 const out=[]
 for(let [l,h] of all.sort((a,b)=>a[0]-b[0])){
 let prev=out.at(-1)
 if(prev&&prev[1]>=l-1e-7)prev[1]=Math.max(prev[1],h)
 else out.push([l,h])}
 return out}
 return {g,scale,cx,cy,r,hull,route,rooms,project,slice,depth:h(15)*scale*1.25}
}
module.exports.model=model
function excavate(b,close,section,rocks=''){
 const m=model(b,close),{g,scale,r,depth,slice}=m
 let seed=b.readUInt32LE(4),R=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const ink=g?'22172e':'081a2e',paper=g?'ffd5a3':'ffebca',tile=g?'b86a67':'155480',gold='ffba59'
 const bands=g?['ad7367','774052','412339','a75d69','5b3147','301f37','141125']:['f4d6aa','c99871','116d78','f1d4a2','134161','0b344e','052234']
 const paths={},f=x=>Math.round(x*10)/10,P=(x,y)=>f(x)+' '+f(y),M=(x,y)=>'M'+P(x,y)
 let detail='',rim=''
 const add=(c,d)=>paths[c]=(paths[c]||'')+d
 const line=(c,w,d)=>'<path fill="none" stroke="#'+c+'" stroke-width="'+w+'" d="'+d+'"/>'
 const dot=(x,y,r,c)=>'<circle cx="'+f(x)+'" cy="'+f(y)+'" r="'+r+'" fill="'+(c==='light'?'url(#light)':'#'+c)+'"/>'
 const size=scale*r
 // Join consecutive columns into ribbons. Break at every split, merge or step.
 const runs=[]
 let last=[]
 for(let x=0;x<=627;x++){
 const next=[]
 for(let [t,u] of slice(x)){
 let run=last.find(a=>!next.includes(a)&&Math.abs(a.at(-1)[1]-t)<6&&Math.abs(a.at(-1)[2]-u)<6)
 if(!run){run=[];runs.push(run);run.push([x-1,t,u])}
 run.push([x,t,u]);next.push(run)}
 last=next}
 // Interpolate only within 0.24 SVG units vertically.
 function simplify(p){
 let out=[p[0]]
 function part(l,h){
 let [x,y]=p[l],[u,v]=p[h],best=.24,k
 for(let j=l+1;j<h;j++){
 const e=Math.abs(p[j][1]-y-(v-y)*(p[j][0]-x)/(u-x))
 if(e>best){best=e;k=j}}
 if(k){part(l,k);part(k,h)}else out.push(p[h])}
 part(0,p.length-1)
 return out}
 const chain=a=>a.map(([x,y])=>P(x,y)).join(' ')
 // Front cutaway. Trace the nearest rim at each column, then expose the rock below.
 let reveal=''
 if(section){
 const palette=g?['2b1a2b','773746','ac5e64','673445','36223b','21192c','101328']:['0c2030','20546a','187478','ddac78','183e52','092339','06172b']
 const drop=depth*(g?2.15:2.42),levels=[0,.09,.19,.35,.47,.62,.82,1]
 const front=[]
 for(let x=0;x<=627;x++){
 const edge=slice(x).at(-1)
 if(!edge)continue
 front.push([x,edge[1]])}
 const edge=simplify(front)
 const shifted=h=>chain(edge.map(([x,y])=>[x,y+h]))
 const area='M'+shifted(0)+'V650H'+edge[0][0]+'Z'
 reveal='<g id="section"><clipPath id="face"><path d="'+area+'"/></clipPath><g clip-path="url(#face)"><path fill="#'+palette[6]+'" d="'+area+'"/>'
 for(let i=0;i<7;i++){
 let top=levels[i]*drop,end=levels[i+1]*drop
 reveal+='<path fill="#'+palette[i]+'" d="M'+shifted(top)+'L'+chain(edge.slice().reverse().map(([x,y])=>[x,y+end+1]))+'Z"/>'}
 let stain=['','','',''],salt=8124
 const rand=()=>((salt=Math.imul(salt,1664525)+1013904223>>>0)%1000)/1000
 for(let [x,y] of front){
 if(x%12===0)stain[0]+=M(x,y)+'v'+f(1.5*drop)
 if(x%4===0)stain[1]+=M(x,y+rand()*drop)+'v'+f(2+rand()*17)
 if(x%3===0)stain[2]+=M(x,y+rand()*drop*.3)+'v'+f(rand()*4)
 if(x%27===0)stain[3]+=M(x,y)+'l3 15-5 9 3 16'}
 for(let j=0;j<4;j++)reveal+=line([ink,palette[4],palette[3],palette[5]][j],[1,.8,.9,1.2][j],stain[j])
 // Short chips follow the geological bands instead of a screen grid.
 let chips=['','','']
 for(let [x,y] of front){
 if(y>627)continue
 for(let j=0;j<3;j++){
 const base=y+drop*levels[j+2]
 chips[j]+=M(x,base+rand()*5-2)+'l'+P(rand()*1.5,rand()*3.2)}}
 for(let i=0;i<3;i++)reveal+=line(palette[i+1],.9,chips[i])
 for(let [x,y] of front){
 if(x%53||y>612||(!g&&x>240&&x<270))continue
 let h=close?18:12,Y=y+h
 reveal+=impression('ember',x,Y,1.3,1.74)
 reveal+=line(ink,2.4,M(x,y)+'v'+h)
 for(let [r,c] of [[6,'cf7029'],[4,gold],[2,'fff2bd']]){
 reveal+='<path fill="#'+c+'" d="'+M(x,Y-r*.74)+'l'+P(r*.78,r*.65)+' '+P(-r*.78,r*1.45)+' '+P(-r*.78,-r*1.45)+'Z"/>'}
 reveal+=line(ink,1.8,M(x-5,Y-3)+'l5-5 5 5Z')+dot(x,Y,2.2,'fff6ca')}
 // Fixtures in section space only. No path is fed back into the excavation.
 const fill=(c,d)=>'<path fill="#'+c+'" d="'+d+'"/>'
 const stroke=(c,w,a,b)=>line(c,w,M(...a)+'L'+P(...b))
 const dark=g?'110f21':'051727',warm=g?'ffce87':'ffdf99'
 function lantern(x,y,k){
 let out=line(dark,1.6,M(x,y-k*11)+'v'+f(k*10))
 out+=impression('ember',x,y,k*1.22,k*1.53)
 for(let [r,c] of [[5,'d97836'],[3.5,'ffe198']])
 out+=dot(x,y,f(r*k),c)
 out+=fill(dark,M(x-5*k,y-2*k)+'l'+P(5*k,-5*k)+' '+P(5*k,5*k)+'Z')
 return out+dot(x,y,f(1.8*k),'fff9d9')}
 function portal(x,y,w,h){
 let out=''
 for(let [n,col] of [[0,g?'ab756b':'50868a'],[2,dark],[5,g?'53253a':'123849'],[7,dark]]){
 let a=w-n
 out+=fill(col,M(x-a,y)+'v-'+f(h-w)+'a'+P(a,a)+' 0 0 1 '+P(2*a,0)+'V'+f(y)+'Z')}
 for(let i=-2;i<=2;i++)out+=line(i%2?warm:'ba6945',1.3,M(x+i*3,y-2)+'v-'+f(6+rand()*9))
 return out+impression('ember',x,y-6,.46)+line(warm,1,M(x-w+2,y)+'h'+f(2*w-4))}
 function walk(x,y,u,v,h){
 const len=Math.hypot(u-x,v-y),steps=Math.ceil(len/6),posts=Math.ceil(len/22)
 const q=(t,d)=>[x+(u-x)*t,y+(v-y)*t+d]
 let out=stroke(dark,h+5,q(0,3),q(1,3))
 out+=fill(g?'ce9474':'ad855f',M(x,y-h/2)+'L'+P(u,v-h/2)+' '+P(u,v+h/2)+' '+P(x,y+h/2)+'Z')
 for(let i=0;i<steps;i++)out+=stroke(i%3?'835344':warm,.75,q(i/steps,-h/2),q(i/steps,h/2))
 for(let j=0;j<=posts;j++){
 let t=j/posts
 out+=stroke(dark,2,q(t,-h-8),q(t,h/2))
 out+=stroke(warm,.8,q(t,-h-8),q(t,-h/2))
 if(j%3===1){let [a,b]=q(t,h/2+11);out+=lantern(a,b,.8)}
 if(j%2===0)out+=stroke(dark,2,q(t,h/2+2),q(t+.045,h/2+14))}
 for(let d of [-h-8,-h-3,h/2])out+=stroke(warm,1.1,q(0,d),q(1,d))
 return out}
 if(g){
 const Y=x=>front[Math.max(0,Math.min(front.length-1,x-front[0][0]))][1]
 // Lower landing below the elbow, in front of a recessed passage.
 let x=close?346:320,u=close?607:511,y=Y(x)+(close?44:63),v=Y(u)+(close?75:79)
 reveal+=portal(u,v,19,43)+portal(x,y,17,39)
 reveal+=walk(x,y,u,v,close?13:10)
 reveal+=walk(64,y-(close?18:46),x,y,close?14:11)
 for(let i=0;i<3;i++){
 let a=135+i*53
 reveal+=portal(a,y-2-(close?18:46)*(1-(a-64)/(x-64)),13,28)}
 reveal+=line('995654',2,M(39,y+4)+'Q'+P(172,y+57)+' '+P(x,y+13))
 }else{
 for(let x of [65,124,181,411,529]){
 const v=front.find(p=>p[0]===x)
 if(!v||v[1]>555)continue
 const y=v[1]+drop*.87
 reveal+=portal(x,y,13,29)
 if(y<599)reveal+=lantern(x+13,y-15,.62)}
 }
 if(!g){
 // The tide line follows the nearest edge, opening into the lower basin.
 const water=simplify(front.map(([x,y])=>[x,Math.max(y+drop,459+Math.sin(x*.016)*13+Math.exp(-((x-264)**2)/800)*125)]))
 reveal+='<path fill="#0b495a" d="M'+chain(water)+'V650H0Z"/>'
 for(let [x,y] of front){
 let v=Math.max(y+drop,459+Math.sin(x*.016)*13+Math.exp(-((x-264)**2)/800)*125)
 if(v>627)continue
 if(x%29===0){
 reveal+=line(ink,9,M(x,y+8)+'V'+f(v+3))+line('326076',2,M(x-4,y+9)+'V'+f(v))
 reveal+=line(paper,1,M(x,y+7)+'l10 13') }
 for(let i=0;i<4;i++){
 let py=v+rand()*(634-v)
 reveal+=line(i===0?'228286':i===1?ink:'116571',1.5,M(x,py)+'l'+P(2+rand()*13,-rand()*2))}
 if(x%53===0||x===124||x===181)reveal+=impression('gleam',x,v,.65,Math.max(.05,(627-v)/(x%2?95:143)))
 if(x%53===0||x===124||x===181)for(let j=0;j<31;j++)reveal+=line(j%3?gold:paper,1,M(x+rand()*15-8,v+rand()*(625-v))+'h'+f(rand()*8))}
 }
 reveal+='</g></g>'
 }
  const hatch=['','','']
 for(const run of runs){
 const curves=[0,.07,.21,.34,.5,.66,.78,1].map(q=>simplify(run.map(([x,t,u])=>[x,t+Math.min(depth,(u-t)*.87)*q])))
 const bottom=simplify(run.map(([x,t,u])=>[x,u]))
 add(ink,'M'+chain(curves[0])+'L'+chain(bottom.slice().reverse())+'Z')
 for(let i=0;i<7;i++)add(bands[i],'M'+chain(curves[i])+'L'+chain(curves[i+1].slice().reverse())+'Z')
 for(let edge of [curves[0],bottom]){
 rim+=line(ink,2.3,'M'+chain(edge))+line(paper,1.1,'M'+chain(edge.map(([x,y])=>[x,y-1])))}
 let prev
 for(const [x,t,u] of run){
 const z=Math.min(depth,(u-t)*.87)
 if(x%8===0)hatch[0]+=M(x,t)+'v'+f(z)
 if(x%2===0)hatch[1]+=M(x,t+R()*z*.82)+'v'+f(R()*z*.14)
 if(!g&&x%17===0)hatch[0]+=M(x,t)+'l-2 3 3 5-1 4'
 if(x%5===0)hatch[2]+=M(x,t+z*.08)+'l-1 '+f(R()*z*.09)
 if(x%24===0&&z>12){
 const h=close?16:11
 if(prev)rim+=line(ink,1.35,M(...prev)+'Q'+P(x-12,(prev[1]+t-h)*.5+6)+' '+P(x,t-h))
 prev=[x,t-h]
 rim+=line(ink,2,M(x,t)+'v-'+h)+dot(x,t-h,2,paper)
 if(x%72===0)rim+=impression('ember',x,t-h,.72)+dot(x,t-h,3,'aa592c')+dot(x,t-h,2.6,gold)+dot(x,t-h,1.4,paper)
 }}}
 detail=line(ink,.6,hatch[0])+line(bands[1],.8,hatch[1])+line(paper,1,hatch[2])
  // The deck follows the route with a bounded fairing on #9. Width stays below the minor axis of the projected cut.
 const xy=m.route.map(([x,y],i,a)=>{
 if(!g||i===0||i===a.length-1)return m.project([x,y])
 let [u,v]=a[i-1],[w,z]=a[i+1],dx=(u+w-2*x)/3,dy=(v+z-2*y)/3,k=Math.min(1,r*.21/Math.hypot(dx,dy))
 return m.project([x+k*dx,y+k*dy])
 }),d='M'+xy.map(([x,y])=>P(x,y)).join('L')
 const span=size*.49
 function stroke(c,w,y,dash=''){
 return '<path transform="translate(0 '+f(y)+')" d="'+d+'" fill="none" stroke="#'+c+'" stroke-linejoin="round" stroke-linecap="butt" stroke-width="'+f(w)+'" '+dash+'/>'}
 const apron=(c,w)=>'<g transform="matrix('+[.866*scale,scale*.5,-.866*scale,scale*.5,m.cx,m.cy].join(' ')+')" stroke="#'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"><path fill="none" d="M'+m.route.join('L')+'"/>'+m.rooms.map(([[x,y],[a,b]])=>'<rect x="'+(x-a/2)+'" y="'+(y-b/2)+'" width="'+a+'" height="'+b+'" stroke-width="'+(w-r*2)+'" fill="#'+c+'"/>').join('')+'</g>'
 let lip=apron(ink,r*2+300)+apron(paper,r*2+245)
  let deck=stroke(ink,span+4,span*.81)+stroke(g?'6d3436':'0b4755',span+3,span*.68)+stroke(ink,span+3,span*.51)+stroke(paper,span,span*.51)+stroke(g?'cb8d72':'a47b51',span,span*.51,'stroke-dasharray=".7 5"')
 let distance=0
 for(let j=1;j<xy.length;j++){
 let [a,b]=xy[j-1],[x,y]=xy[j],len=Math.hypot(x-a,y-b)
 for(let i=distance;i<len;i+=18){
 let u=a+(x-a)*i/len,v=b+(y-b)*i/len
 deck+=line(ink,1.8,M(u,v)+'v-'+f(span*.68))
 if(R()<.46&&!section){
 const y=v+span*1.19
 deck+=line(ink,1.8,M(u,y-3)+'v6')+dot(u,y+4,4.6,'c16a35')+dot(u,y+4,2.6,gold)+dot(u,y+4,1.3,paper)
 }
 }
 distance=(distance-len%18+18)%18}
 deck+=stroke(ink,1.5,-span*.23)+stroke(ink,2.5,-span*.68)+stroke(paper,1,-span*.68-1)
 if(!g){
 const band=stroke(tile,span*.52,span*.51)
 deck+=band+stroke(paper,span*.38,span*.51,'stroke-dasharray="4 6"')
 for(let i of [1,4,8,10]){
 const [x,y]=xy[i]
 deck+=dot(x,y,span*.88,tile)+dot(x,y,span*.73,paper)
 for(let [u,v] of [[1,0],[0,1],[-1,0],[0,-1]])deck+=dot(x+u*span*.35,y+v*span*.35,span*.17,tile)
 }}
 // Polished tops of planks catch a short streak below each post.
 let glints=''
 for(let j=1;j<xy.length;j++){
 const [a,b]=xy[j-1],[x,y]=xy[j],len=Math.hypot(x-a,y-b)
 for(let t=0;t<len;t+=6){
 let u=a+(x-a)*t/len,v=b+(y-b)*t/len
 if(g)glints+=M(u,v+span*.48)+'l'+P(1.3,(t%12?1:-1)*span*.28)
 }}
 if(g)deck+=line('fff0c5',1,glints)
 const grid=g?'543143':'c4966b'
 let ground='',seams='',grit=['','']
 for(let i=-32;i<40;i++){
 const y=230+i*23
 for(let sign of [1,-1]){
 let x=Math.max(0,(266-y)*sign/.577),u=Math.min(627,sign===1?627:(y-266)/.577)
 if(sign===-1)x=0
 if(x<u&&y+sign*.577*x>=265)seams+=M(x,y+sign*.577*x)+'L'+P(u,y+sign*.577*u)}}
 for(let j=0;j<1250;j++){
 const x=R()*627,y=300+R()*327
 grit[+(j%3===0)]+=M(x,y)+'l'+P(R()*6,-R()*3)}
 ground=line(grid,.6,seams)+line(grid,.8,grit[0])+line(paper,.8,grit[1])
 // Projected survey rose laid into the open paving.
 const ox=g?(close?278:264):112,oy=g?(close?343:357):522
 let rose=''
 for(let radius of [75,68,45,23]){
 rose+='<circle r="'+radius+'" stroke="'+(g?'#deb083':'#586768')+'" stroke-width="1.8" fill="none"/>'}
 for(let j=0;j<32;j++){
 const len=j%4===0?43:j%2?6:12
 rose+='<path transform="rotate('+j*11.25+')" fill="#'+(g?'d8a47d':'385962')+'" d="M-2-68h4L0-'+(68-len)+'Z"/>'}
 ground+='<g transform="translate('+ox+' '+oy+') scale(1 .577)">'+rose+'</g>'
 return '<clipPath id="paving"><path d="'+(g?'M0 263H627V288L467 259 363 627H213L59 360 0 348Z':'M0 283H562L451 627H0Z')+'"/></clipPath><g clip-path="url(#paving)">'+ground+'</g>'+reveal+rocks+lip+'<g id="measured">'+Object.entries(paths).sort(([a],[b])=>(b===ink)-(a===ink)).map(([c,d])=>'<path fill="#'+c+'" d="'+d+'"/>').join('')+detail+rim+deck+'</g>'
}
// Opaque broken colour. Reuse small plates of pigment at each light source.
function impression(id,x,y,w=1,h=w){
 return '<use xlink:href="#'+id+'" transform="translate('+x+' '+y+') scale('+w+' '+h+')"/>'
}
function pigment(svg){
 let seed=7317
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const n=v=>Math.round(v*10)/10
 function ink(cols,count,brush){
 const d=cols.map(()=>'')
 for(let i=0;i<count;i++){
 const [x,y,w,h,c]=brush(i)
 d[c]+='M'+n(x)+' '+n(y)+'l'+n(w)+' '+n(h)}
 return d.map((s,i)=>'<path stroke="#'+cols[i][0]+'" stroke-width="'+cols[i][1]+'" d="'+s+'"/>').join('')
 }
 let defs='<defs><g id="ember">'+ink([['a04f30',.46],['df6c25',.52],['ffa83e',.55],['fff4c5',.7]],1160,()=>{
 let x=rnd()*2-1,y=rnd()*2-1,z=rnd()**1.65*14,r=z*Math.hypot(x,y)
 return [x*z,y*z,.17+rnd()*.38,rnd()*.33-.16,r>9?0:r>4.6?1:r>2.6?2:3]})+'</g>'
 defs+='<g id="gleam">'+ink([['b66b45',.7],['e99449',.74],['ffdb7e',.9],['fff5ce',.86]],155,()=>{
 let y=rnd()*80,x=(rnd()-.5)*(5+y*.45),w=1+rnd()*(3+y*.09)
 return [x-w*.5,y,w,-w*.11,Math.abs(x)>10?0:Math.abs(x)>5?1:rnd()>.5?2:3]})+'</g>'
 defs+='<pattern id="papergrain" width="83" height="83" patternUnits="userSpaceOnUse">'+ink([['351e32',.37],['ffdfac',.28],['ad7258',.35]],1200,i=>[rnd()*83,rnd()*83,.25+rnd()*(i%17?.43:2.8),rnd()*.58-.3,i%3])+'</pattern></defs>'
 return svg.replace('<svg ','<svg xmlns:xlink="http://www.w3.org/1999/xlink" ').replace('</svg>',defs+'<path fill="url(#papergrain)" d="M0 0H627V627H0Z"/></svg>')
}
module.exports.impression=impression
