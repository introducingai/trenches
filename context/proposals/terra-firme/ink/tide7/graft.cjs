const {survey,excavate}=require('./render.cjs')
const open='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 627 627" width="1024" height="1024">'
function pen(){
 let s=open
 return [(c,d,w)=>s+='<path '+(w?'fill="none" stroke="#'+c+'" stroke-width="'+w+'"':'fill="#'+c+'"')+' d="'+d+'"/>',(x,y,r,c)=>s+='<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+(c.startsWith('url')?'':'#')+c+'"/>',()=>s+'</svg>']
}
function graft(){
 const [p,o,end]=pen(),ink='201729',wine='653548',rose='aa6270',bone='f9dfb9',gold='e8aa61'
 p(bone,'M0 0H627V627H0Z');o(300,283,278,ink)
 for(let i=0;i<14;i++){
 let x=i*37+45,y=150+(i*139)%255
 p('bd814b','M'+x+' '+y+'l-30 -42 34 -61 60 9 24 54 -35 58Z',1.4);o(x,y,3,gold)}
 p(ink,'M0 627L53 505 181 428 232 368 245 230 372 301 389 397 404 425 522 504 595 627Z')
 p(wine,'M0 627L56 509 199 430 267 627H206L161 516 125 627ZM242 278L342 395 330 489 239 365Z')
 p(rose,'M8 606L55 503 181 431 152 468 76 507ZM289 354L330 405 329 457Z')
 p('b97a71','M198 346L235 371 267 400 233 382Z')
 p('441f36','M204 359L231 372 264 414Z')
 p(bone,'M199 345L367 481 388 413 405 454 348 627 308 627 346 507 184 393Z')
 p(wine,'M182 381L345 526 332 575 155 419ZM352 627L401 437 515 503 558 627Z')
 p(rose,'M361 620L402 447 432 482 401 468ZM441 479L503 507 524 566Z')
 p(gold,'M83 473Q180 398 261 534L316 627H256Q178 471 83 473')
 p('b56536','M122 462Q208 462 257 566L276 622Z')
 p(ink,'M34 625Q96 487 148 479M163 524L135 627',4)
 for(let i=0;i<11;i++)p(gold,'M'+(31+i*9)+' '+(607-i*12)+'l23 10',3)
 p(ink,'M22 112Q204 49 593 17L461 153 421 265 373 413 259 317 217 237Z')
 p(wine,'M22 112Q186 57 593 17L449 135 397 239Q374 133 22 112')
 p(rose,'M22 112Q188 51 593 17L401 65 376 137 369 77Q291 64 22 112M22 112L183 194 159 139 230 211 237 235Z')
 p('d99387','M574 25L411 80 397 185 389 78Z')
 p(ink,'M435 103L573 29 412 180Z')
 p('ac705c','M150 176L266 222 224 164 307 227 289 182Q373 188 397 248L428 170 473 137 430 250 374 398 261 304 222 227Z')
 p('efba8d','M178 192L272 228 252 200 318 239 302 205Q376 205 396 256L422 193 458 155 427 246 391 274 307 265Z')
 p(wine,'M270 179Q347 145 395 241 355 188 297 201ZM404 225Q418 170 458 155L417 205Z')
 p(ink,'M294 203Q365 197 384 244 338 244 294 203M408 242Q421 205 446 203Q433 238 408 242')
 o(347,223,5,gold);o(350,221,2,bone);o(429,220,3,bone)
 p(bone,'M239 261Q308 234 397 259L432 248 374 409 284 319Z')
 p('d29a72','M239 261L292 268 327 343 374 409 280 325ZM397 259L430 248 374 409Z')
 p('ed4729','M322 359L399 269 391 286 417 264 399 301 344 343 356 325Z')
 p(gold,'M238 62Q356 76 393 224',2)
 for(let i=0;i<13;i++){let a=i/13;p(gold,'M'+Math.round(230+236*a-81*a*a)+' '+Math.round(70+28*a+134*a*a)+'l19 -10',3)}
 for(let i=0;i<15;i++)p(wine,'M'+(253+i*11)+' '+(261-Math.round(i*(14-i)*.21))+'l2 10M'+(256+i*8)+' '+(273+i*9)+'l-7 7',2)
 p(ink,'M410 627V564H519V627Z');p(gold,'M410 565H519V572H410ZM437 563L461 486 472 486 448 563Z')
 p(bone,'M458 494Q461 452 493 431L473 498Z')
 p('ffefc9','M295 263Q339 249 394 267L369 311Z')
 p('a46959','M301 201Q354 174 389 235Q359 192 301 201ZM300 219L361 245 332 242Z')
 p('f4c393','M379 77L398 71 394 77 389 138Z')
 p('b97c62','M155 438Q222 480 293 601L249 539Z')
 p('9d5264','M197 399L314 492 297 483Z')
 p(gold,'M385 421L374 476 346 588',1.8)
 p('f5b793','M457 485L482 450 464 492Z')
 return end()
}
function suture(b,close=false,section=true){
 survey(b)
 if(b[4]!==9)throw Error('expected 9')
 const [p,o,end]=pen(),ink='201a30',wine='63354a',rose='ae6670',gold='ffbb69',bone='ffe4b8'
 // Authored view of the Suture, separate from the measured plan.
 let n=b.readUInt32LE(4),R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)%10000)/10000
 const f=x=>Math.round(x*10)/10,pt=(x,y)=>[f(x),f(y)],poly=(c,...a)=>p(c,'M'+a.join('L')+'Z')
 const line=(c,w,...a)=>p(c,'M'+a.join('L'),w),box=(c,x,y,w,h)=>p(c,'M'+pt(x,y)+'h'+f(w)+'v'+f(h)+'h-'+f(w)+'Z')
 const glow=(x,y,r)=>{o(x,y,5.2,amber);o(x,y,3.9,gold);o(x,y,2.4,'fff3be')}
 const night='121125',slate='373049',amber='d58b52',pink='de9b95'
 box('cf8192',0,0,627,627)
 for(let i=0;i<43;i++){
 let x=R()*680-100,y=R()*75,d='M'+pt(x,y)
 for(let j=0;j<18;j++)d+='l'+pt(7,R()*6-3)
 p(i%2?'ba7186':'d88a96',d+'l-24 4-53 3Z')}
 for(let j=0;j<4;j++){
 let d='M0 '+(58+j*35)
 for(let x=0;x<=630;x+=5)d+='L'+pt(x,58+j*35+20*Math.sin(x*.026+j)+R()*(j*3+4))
 p(['59405c','46374e','30283e',night][j],d+'V250H0Z')}
 for(let x of [19,56,85,585]){
 let y=46+x%37
 p(night,'M'+x+' 156Q'+(x-6)+' 100 '+x+' '+y,4)
 for(let i=-4;i<=4;i++){
 let u=i*8,v=Math.abs(i)*8-17
 p(night,'M'+x+' '+y+'q'+pt(u*.6,-24)+' '+pt(u,v)+'q'+pt(-u*.3,-14)+' '+pt(-u,-v))
 for(let j=1;j<9;j++){
 let t=j/10
 line(night,1.2,pt(x+u*t,y-42*t*(1-t)+v*t*t),pt(x+u*t+i*.7,y-42*t*(1-t)+v*t*t+7))}}}
 for(let i=0;i<140;i++){
 let x=R()*637-8,k=Math.abs(x-313)/313,y=188-k*120+R()*40,w=10+k*27
 box([wine,'87606a','ca8876','59485d'][i%4],x,y,w,w*.8)
 poly(slate,[x-3,y],[x+w*.46,y-w*.3],[x+w+4,y])
 for(let j=0;j<3;j++)box(i%3?gold:ink,x+w*(.1+j*.28),y+3,w*.13,w*.2)}
 for(let i=0;i<96;i++){
 let x=R()*630,y=197-R()*Math.abs(312-x)*.17
 let w=6+R()*17
 box(i%2?'734455':'483145',x,y,w,222-y)
 poly(ink,[x-2,y],[x+w*.6,y-7],[x+w+3,y])
 for(let j=0;j<3;j++)box(i%3?gold:pink,x+2+j*w*.27,y+5,1+R()*2,3+R()*3)}
 box('985e61',0,218,627,409)
 for(let [y,c] of [[218,'d7a07d'],[232,'c78973'],[255,'b2756b'],[290,'aa6864']])box(c,0,y,627,42)
 for(let i=0;i<1150;i++){
 let x=R()*630,y=221+R()*105
 box([bone,wine,amber,pink][i%4],x,y,1+R()*19,.4+R())}
 for(let j=0;j<2;j++){
 let X=x=>j?668-x:x,P=(x,y)=>[X(x),y]
 poly(wine,P(68,232),P(210,11),P(232,17),P(191,232))
 poly(ink,P(171,232),P(210,11),P(232,17),P(191,232))
 poly(rose,P(68,232),P(210,11),P(171,109))
 poly('3b2036',P(97,232),P(165,191),P(155,232))
 for(let i=0;i<2;i++)poly('e6a883',P(122-i*10,183+i*23),P(198-i*6,91+i*54),P(190-i*4,130+i*39))
 line(pink,1.6,P(171,232),P(210,11),P(232,17))
 for(let i=0;i<3;i++){
 let x=X(219-i*5),y=65+i*62
 box(amber,x-9,y-6,18,13);box(gold,x-5,y-5,11,10)
 if(i<2){line(amber,5,[x,y],[668-X(214-i*5),y+62]);line('ffda8d',2,[x,y-1],[668-X(214-i*5),y+61])}
 glow(x,y,13)}}
 for(let y of [96,158]){line(gold,4,[325,y-9],[343,y+9]);line(gold,4,[325,y+9],[343,y-9])}
 // Receding waterfront
 const mix=(a,b,t)=>pt(a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1]))
 const down=(a,y)=>pt(a[0],a[1]+y)
 for(let x of [28,74,145,219,248,426,536,608]){
 let k=Math.abs(x-330)/300,y=(x<265?307-x*.327:220+(x-420)*.36)-4,h=12+39*k
 line(ink,2,[x,y],[x,y-h]);box(ink,x-5,y-h-3,10,6);glow(x,y-h,9+k*21)
 for(let i=0;i<67;i++)box(i%3?gold:bone,x+R()*11-7,y-R()*k*57,R()*8,1)}
 // Paving beneath the two pylons.
 for(let x of [85,474]){
 poly('965667',[x,232],[x+87,232],[x+65,278],[x-26,277])
 for(let j=0;j<24;j++)line(j%3?rose:amber,1,[x-j,233+j*1.8],[x+83-j,233+j*1.8])}
 // Colonnade and rain reflections
 for(let i=0;i<4;i++){
 let x=i*20
 box('f6c99c',x,178+i*2,20,58)
 p('402439','M'+x+' 236v-29q9-22 17 0v29Z')
 line('f6b36a',1.2,[x+2,234],[x+2,208],[x+5,203])
 }
 let seed=98,rand=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)%10000)/10000
 for(let [x,y,h] of [[48,267,56],[143,245,42],[217,233,30],[269,221,23],[325,218,17],[385,222,19],[455,229,34],[548,254,49],[601,267,60]]){
 line(night,2.3,[x,y],[x,y-h])
 line(amber,1,[x+1,y],[x+1,y-h])
 poly(night,[x-8,y-h],[x,y-h-7],[x+8,y-h])
 glow(x,y-h+2,8)
 for(let j=0;j<55;j++){
 let v=rand()*h*2.25
 box([gold,bone,amber,rose][j%4],x+rand()*(4+v*.17)-5-v*.04,y+v,rand()*10+.8,1.2)}
 }
  // Each ledge is a continuous fracture, with shared vertices across its lip and face.
 function ledge(x,y,side,grade,warm){
 const [hi,top,mid,dark]=warm?['e4a08d','ad6870','794154','45293d']:['edbd9b','bb9191','78637a','3e3855']
 let u=0,rim=[],foot=[],crest=[]
 while(u<295){
 let z=y+u*grade+R()*9
 let h=4+R()*11,d=10+R()*28
 for(let j=0;j<4;j++){
 let a=x+side*u,v=z+R()*6
 crest.push(pt(a,v-h-R()*3));rim.push(pt(a,v))
 foot.push(pt(a-side*d,v+83+R()*47))
 u+=2+R()*7}
 u+=R()*9}
 poly(dark,...rim,...foot.slice().reverse())
 for(let j=1;j<rim.length;j++){
 let a=rim[j-1],b=rim[j],c=foot[j],d=foot[j-1],q=mix(b,c,R()*.65)
 if([a,b,c,d].every(p=>p[0]<-2)||[a,b,c,d].every(p=>p[0]>629)){
 for(let k=0;k<18;k++)R()
 continue}
 poly([mid,dark,slate,mid,ink][Math.floor(R()*5)],a,b,c,d)
 poly(R()>.65?top:mid,a,q,mix(a,d,R()*.6))
 if(j%4===0)line(ink,1.4,b,q,down(q,7))
 poly(j%5?top:hi,crest[j-1],crest[j],b,a)
 line(hi,.9,crest[j-1],crest[j])
 let strokes=['','']
 for(let k=0;k<5;k++){
 let l=mix(mix(a,b,R()),mix(d,c,R()),R()*.47)
 strokes[+(k%3===0)]+='M'+l+'l'+(-side*1.6)+' '+f(R()*6)}
 p(dark,strokes[0],.8);p(top,strokes[1],.8)
 }}
 ledge(469,271,1,.31,false)

 ledge(451,329,1,-.14,false)
 ledge(435,376,1,-.51,false)
 ledge(423,407,1,-.33,true)
 ledge(412,467,1,-.48,true)
 const split=end().length-6
 ledge(545,351,1,-.42,false)
 ledge(505,411,1,-.38,false)
 ledge(477,474,1,-.48,true)
 ledge(438,544,1,-.42,true)
 ledge(74,401,-1,-.34,true)
 ledge(92,473,-1,-.22,true)
 ledge(94,542,-1,-.39,true)
 ledge(125,596,-1,-.41,true)
 ledge(161,629,-1,-.33,true)
  poly('965334',[426,554],[627,446],[627,627],[426,627])
 p('efbc91','M440 627Q480 476 560 554L571 627Z')
 line(bone,6,[426,627],[426,554],[627,446])
 for(let j=0;j<10;j++){
 let x=440+j*19,y=550-j*10
 line('653448',1,[x,y],[x+3,y+12])
 for(let i=0;i<8;i++)box('c28352',x+rand()*17,y+rand()*17,2,1)}
 ledge(467,614,1,-.52,true)
 ledge(432,650,1,-.48,true)
 const art=end()
 return art.slice(0,split)+excavate(b,close,section,art.slice(split,-6))+'</svg>'
}
module.exports={graft,suture}
