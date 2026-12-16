const {survey}=require('./render.cjs')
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
function suture(b){
 survey(b)
 if(b[4]!==9)throw Error('expected 9')
 const [p,o,end]=pen(),ink='201a30',wine='63354a',rose='ae6670',gold='ffbb69',bone='ffe4b8'
 // Authored view of the Suture, separate from the measured plan.
 let n=b.readUInt32LE(4),R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)%10000)/10000
 const f=x=>Math.round(x*10)/10,pt=(x,y)=>[f(x),f(y)],poly=(c,...a)=>p(c,'M'+a.join('L')+'Z')
 const line=(c,w,...a)=>p(c,'M'+a.join('L'),w),box=(c,x,y,w,h)=>p(c,'M'+pt(x,y)+'h'+f(w)+'v'+f(h)+'h-'+f(w)+'Z')
 const glow=(x,y,r)=>{o(x,y,r,'url(#light)');o(x,y,2.4,'fff3be')}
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
 box('b87d70',0,218,627,409)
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
 function face(a,b,h,k){
 for(let [u,v,c] of [[0,4,bone],[4,17,wine],[17,36,'402438'],[36,55,'8e4d60'],[55,74,'52273f'],[74,116,'25182e'],[116,140,'462239'],[140,500,night]]){
 poly(c,down(a,u*h),down(b,u*k),down(b,v*k+.6),down(a,v*h+.6))}
 poly('url(#shade)',a,b,down(b,170*k),down(a,170*h))
 for(let j=0;j<63;j++){
 let t=j/63,q=mix(a,b,t),z=h*(1-t)+k*t
 line(j%4?'321c31':night,j%4?.32:.72,q,down(q,283*z))
 for(let i=0;i<6;i++){
 let v=R()*124*z
 line(i%2?wine:slate,.75,down(q,v),down(q,v+R()*12))}}
 }
 function rail(a,b,h,k){
 let m=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/25)
 for(let i=0;i<=m;i++){
 let t=i/m,u=mix(a,b,t),v=down(u,-h+(h-k)*t)
 line(ink,2,u,v);line(bone,.8,[u[0]+1,u[1]],[v[0]+1,v[1]])}
 for(let q of [.4,1]){line(ink,2,down(a,-h*q),down(b,-k*q));line('efbc8b',1,down(a,-h*q-1),down(b,-k*q-1))}
 }
 face([0,307],[265,220],1.7,.6);face([265,220],[420,220],.6,.6);face([420,220],[627,295],.6,1.6)
 for(let i=0;i<5;i++){
 let x=i*35,y=307-x*.327
 p('dea481','M'+x+' '+y+'l34-11v26q-17-24-34 10Z')}
 for(let x of [28,74,145,219,248,426,536,608]){
 let k=Math.abs(x-330)/300,y=216+63*k,h=12+39*k
 line(ink,2,[x,y],[x,y-h]);box(ink,x-5,y-h-3,10,6);glow(x,y-h,9+k*21)
 for(let i=0;i<36;i++)box(i%2?gold:bone,x+R()*10-7,y+R()*k*22,R()*8,1)}
 rail([0,304],[264,219],24,9);rail([264,219],[420,219],9,9);rail([420,219],[627,293],9,23)
 const path=[[422,232],[164,314],[402,383],[137,481],[418,638]]
 for(let i=0;i<4;i++){
 let a=path[i],b=path[i+1],w=7+i*3,v=w+3
 let A=down(a,-w),B=down(b,-v),C=down(b,v),D=down(a,w)
 face(D,C,.93+i*.21,1.16+i*.21)
 for(let t of [.13,.39,.68,.89]){
 let x=mix(D,C,t)
 line(ink,3,x,down(x,12));o(x[0],x[1]+15,30,'url(#light)');glow(x[0],x[1]+15,13)}
 poly('d9a17c',A,B,C,D)
 for(let j=0;j<42;j++){
 let t=j/42
 line(j%3?'af7061':bone,1,mix(A,B,t),mix(D,C,t))
 for(let u of [.25,.68]){let l=mix(mix(A,B,t),mix(D,C,t),u);box(bone,l[0],l[1],R()*9,1)}}
 line(bone,2,D,C)
 rail(i?mix(A,B,.16):A,B,11+i*4,15+i*4)
 rail(D,i<3?mix(C,D,.16):C,11+i*4,15+i*4)
 if(i)rail(A,D,11+i*4,11+i*4)
 }
 // Fractured foreground banks
 function cliff(x,y,w,h,side,lit){
 let c=lit?['8d5667','a46270','764256','cd827f']:['746077','9b7880','58475d','e5ae8e']
 let a=pt(x,y),b=pt(x+w*side,y-8-R()*30),d=pt(x+w*(.12+R()*.55)*side,y-8-R()*19)
 let l=pt(x-h*.21*side,y+h),m=pt(x+(w*.38-h*.22)*side,y+h)
 poly(slate,a,b,pt(b[0],y+h),l)
 poly(c[0],a,d,m,l);poly(c[2],d,b,m)
 poly(R()<.4?c[3]:c[1],a,d,b,pt(x+w*.38*side,y-4-R()*11))
 poly(c[2],a,pt(x+w*.13*side,y-6),mix(a,l,.8))
 line(c[3],1.4,a,d,b)
 for(let i=0;i<17;i++){
 let t=R(),q=mix(mix(a,b,t),mix(l,m,t),R())
 line(i%2?c[1]:slate,.9,q,pt(q[0]-side*1.8,q[1]+R()*7))}}
 for(let j=0;j<14;j++){
 let y=277+j*31,x=467-j*6+R()*22
 for(let i=0;i<7;i++)cliff(x+i*39+R()*22,y+i*8+R()*29,44+R()*46,100+R()*32,1,j>6)
 if(j>3)for(let i=0;i<4;i++)cliff(52+(j-4)*13-i*40+R()*26,y-i*9+R()*27,44+R()*49,120,-1,true)}
 poly('ae623f',[394,519],[627,416],[627,627],[394,627])
 p('efbc91','M406 627Q454 433 552 536L562 627Z')
 line(bone,6,[394,627],[394,519],[627,416])
 for(let i=0;i<8;i++)cliff(415+i*32,619-i*17+R()*28,68,155,1,true)
 return end().replaceAll('#url(#shade)','url(#shade)').replace('</svg>','<defs><linearGradient id="shade" x2="0" y2="1"><stop stop-color="#100f23" stop-opacity=".03"/><stop offset="1" stop-color="#100f23" stop-opacity=".85"/></linearGradient></defs></svg>')
}
module.exports={graft,suture}
