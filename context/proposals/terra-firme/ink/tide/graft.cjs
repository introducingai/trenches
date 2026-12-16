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
 p(ink,'M0 627L53 505 181 428 232 368 245 230 372 301 380 422 522 504 595 627Z')
 p(wine,'M0 627L56 509 199 430 267 627H206L161 516 125 627ZM242 278L342 395 330 489 239 365Z')
 p(rose,'M8 606L55 503 181 431 152 468 76 507ZM289 354L330 405 329 457Z')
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
 return end()
}
function suture(b){
 survey(b)
 if(b[4]!==9)throw Error('expected 9')
 const [p,o,end]=pen(),ink='201a30',wine='63354a',rose='ae6670',gold='ffbb69',bone='ffe4b8'
 let n=37,R=()=>((n=Math.imul(n,1664525)+1013904223>>>0)%1000)/1000
 p(rose,'M0 0H627V627H0Z')
 for(let j=0;j<5;j++){
 let d='M0 '+(38+j*25)
 for(let i=0;i<33;i++)d+='l20 '+Math.floor(R()*16-8)
 p(['d48683','955468',wine,'432a42',ink][j],d+'V627H0Z')}
 for(let i=0;i<90;i++){
 let x=R()*630,y=91+R()*81
 p(i%2?wine:ink,'M'+x+' '+y+'l13-6 15 6v27h-28Z')
 for(let j=0;j<3;j++)p(j%2?gold:bone,'M'+(x+4+j*7)+' '+(y+4)+'h3v6h-3Z')}
 p('ad7668','M0 197L627 175V627H0Z')
 for(let i=0;i<900;i++)p(i%3?wine:gold,'M'+R()*630+' '+(200+R()*427)+'h'+R()*21,1)
 for(let j of [0,1]){
 let x=j?512:117,d=j?1:-1
 p(wine,'M'+x+' 20l'+d*105+' 211h'+(-d*140)+'Z')
 p(ink,'M'+x+' 20l'+(-d*35)+' 211h'+(d*57)+'Z')
 for(let i=0;i<4;i++){
 let y=53+i*38
 p(rose,'M'+(x+d*(i*19+16))+' '+y+'l'+(-d*(22+i*24))+' 17v8Z')
 p(gold,'M'+x+' '+y+'L'+(512-395*j)+' '+(y+38),2);o(x,y,5,bone);o(x,y,24,'url(#light)')}}
 const pts=[]
 for(let i=0;i<b[8];i++){
 let k=17+4*b[7]+4*i,t=(6228-b.readInt16LE(k+2))/12059
 pts.push([Math.round(315+b.readInt16LE(k)*.068),Math.round(235+t*388)])}
 let d='M'+pts.join('L')
 for(let j=0;j<9;j++)for(let i=0;i<22;i++){
 let x=i*33-19+R()*22,y=225+j*54+R()*21
 p([wine,'864c59','b47972','a46a67'][i%4],'M'+x+' '+y+'l18-8 25 4 6 64-36 9Z')
 p(i%2?ink:'43263a','M'+x+' '+y+'l14 7 5 45-7 14Z')
 p(i%3?rose:'db9c80','M'+x+' '+y+'l18-8 25 4-27 10Z')
 }
 const offset=y=>d.replace(/,(\d+)/g,(_,v)=>','+(+v+y))
 p(bone,d,128);p(ink,d,124)
 for(let [y,c,w] of [[7,wine,119],[19,rose,114],[27,wine,110],[40,ink,105],[47,'4a273e',98],[56,ink,92]])p(c,offset(y),w)
 for(let i=0;i<pts.length;i++){
 let [x,y]=pts[i]
 p(ink,'M'+x+' '+(y-7)+'v93',.8)
 }
 const path=pts.filter((_,i)=>i%3===0)
 const bridge='M'+path.map(([x,y])=>[x,y+57]).join('L')
 p(ink,bridge,32);p('a76b52',bridge,24);p(bone,bridge,19)
 for(let i=0;i<path.length-1;i++){
 let [x,y]=path[i],[u,v]=path[i+1]
 let dx=u-x,dy=v-y,len=Math.hypot(dx,dy),count=Math.ceil(len/5)
 for(let j=0;j<count;j++){
 let a=x+dx*j/count,b=y+57+dy*j/count
 p(wine,'M'+(a-9*dy/len)+' '+(b+9*dx/len)+'l'+(18*dy/len)+' '+(-18*dx/len),.75)}
 p(ink,'M'+x+' '+(y+57)+'v-21',2)
 p(gold,'M'+x+' '+(y+38)+'L'+u+' '+(v+38),1)
 if(i%2===0){o(x,y+36,3,bone);o(x,y+36,16,'url(#light)')}}
 for(let i=0;i<45;i++){
 let x=i<24?R()*100:542+R()*95,y=470+R()*147
 if(i<24&&x>67&&y<510)continue
 p(i%2?wine:ink,'M'+x+' '+y+'l-17 8-8 128 53 8 5-134Z')
 p(rose,'M'+x+' '+y+'l-17 8 12 6 38-12Z')
 p('472339','M'+x+' '+(y+14)+'l18-7-14 93Z')
 }
 return end().replace('<svg ','<svg stroke-linecap="round" stroke-linejoin="round" ')

}
module.exports={graft,suture}
