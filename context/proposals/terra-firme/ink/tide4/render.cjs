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
function coast(b){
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
 for(let i=0;i<720;i++){let x=R()*640,y=260-x*.09+R()*123;rect([foam,'#A38067','#86645A',ink][i%4],x,y,R()*17+1,1)}
 // Listening station
 p(foam,'M0 172L133 147 302 174 302 224 0 271Z')
 p('#CD9867','M136 148L302 174V225L136 243Z')
 line(tile,6,'M0 180L130 158 301 180M0 230L135 213')
 for(let i=0;i<7;i++){
 let x=144+i*22,y=173+i*1.3
 p(ink,'M'+xy(x,230-i*1.1)+'V'+f(y+12)+'q9-21 18 0V'+f(228-i)+'Z')
 rect(gold,x+6,y+22,7,12);rect(foam,x+19,y+4,3,44-i*2)}
 for(let j=0;j<3;j++){rect(tile,0,188+j*12,63,7)}
 function flower(x,y,sc,c){
 group('translate('+xy(x,y)+') scale('+sc+')')
 for(let i=0;i<8;i++){
 group('rotate('+i*45+')')
 p(c,'M0-4Q-9-12-6-18L-3-17Q-5-23 0-27Q5-23 3-17L6-18Q9-12 0-4')
 line(foam,1.3,'M0-7V-19');end()}
 circle(c,0,0,5);circle(foam,0,0,2);end()}
  flower(99,199,.95,tile)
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
 // View down the first recorded run, far end toward its east mouth.
 const W=radius*2, A=h(k+1*2),B=h(k+6),slope=(B-A)/span
 function pt(u,t,v=0){
  const m=1+3.65*t
  return xy(449-1050*t+u*W*.113*m+slope*t*300,231+525*t+u*(6+22*t)+v*depth*.091*m)
 }
 const poly=(c,a)=>p(c,'M'+a.join('L')+'Z')
 const quad=(c,u,v,a,b,z=0)=>poly(c,[pt(u,a,z),pt(v,a,z),pt(v,b,z),pt(u,b,z)])
 quad(ink,0,1,0,1.1,1)
 for(let i=0;i<720;i++){
 let t=R()*.6,u=R();quad([tile,sea,green,gold][i%4],u,u+R()*.071,t,t+.001,1)}
 for(let j=0;j<2;j++){
 const edge=j?1:0,side=j?1:-1
 for(let n=0;n<42;n++){
 let t=n/42,q=(n+1)/42
 for(const [a,b,c] of [[0,.33,sand],[.33,.49,green],[.49,.59,'#D6BD97'],[.59,.98,tile],[.98,1,ink]]){
 poly(c,[pt(edge,t,a),pt(edge,q,a),pt(edge,q,b),pt(edge,t,b)])
 }
 for(let h=0;h<29;h++){
 const a=t+R()/42,v=.06+R()*.9
 line(h%3?ink:foam,.65,'M'+pt(edge,a,v)+'l'+xy(R()*2,R()*4))
 }
 line(ink,1,'M'+pt(edge,t)+'L'+pt(edge,t,1))
 poly(ink,[pt(edge,t),pt(edge,q-.012,.01),pt(edge,t+.006,.015+R()*.064),pt(edge,t+.004,.126+R()*.15),pt(edge,t+.001,.074)])
 quad(n%3?sand:foam,edge,edge+side*.17,t,q)
 }
 }
 for(let n=0;n<14;n++){
 let v=n/14
 poly(n%2?ink:sand,[pt(0,0,v),pt(1,0,v),pt(1,0,v+.074),pt(0,0,v+.074)])}
 // walkways and patterned tile floor
 for(let i=0;i<92;i++){
 let t=i/111,q=(i+1)/111
 for(let x of [.05,.87]){quad(i%3?sand:foam,x,x+.09,t,q,.77);line(ink,.6,'M'+pt(x,t,.77)+'L'+pt(x+.09,t,.77))}
 quad(foam,.52,.79,t,q,.94)
 }
 for(let u of [.52,.79])line(tile,3,'M'+pt(u,0,.94)+'L'+pt(u,.83,.94))
 for(let i=0;i<13;i++){let t=.009+i*.043;flower(...pt(.655,t,.94).split(' ').map(Number),f(.37+t*1.25),tile)}
 for(let t of [.04,.139,.27,.43]){
 quad(ink,.14,.87,t,t+.024,.78);quad(sand,.14,.87,t,t+.021,.77)
 for(let j=0;j<26;j++)line('#815840',.85,'M'+pt(.14+j*.028,t,.77)+'L'+pt(.14+j*.028,t+.021,.77))}
 for(let u of [.05,.95])for(let j=0;j<run;j++){
 let t=j*.032,x=pt(u,t,.77),y=pt(u,t,.61)
 line(ink,4,'M'+x+'L'+y);line(gold,1.4,'M'+x+'L'+y+'L'+pt(u,t+.032,.61));circle(foam,...y.split(' ').map(Number),1.8)}
 // Wet paving and cliff vegetation
 for(let i=0;i<190;i++){
 let x=R()*443,y=266-x*.084+R()*177
 if(y<224+(449-x)*.46)rect(i%3?foam:'#B98861',x,y,R()*16,1)}
 for(let i=0;i<10;i++){
 let t=i*.049
 const [x,y]=pt(0,t).split(' ').map(Number)
 for(let j=0;j<28;j++)rect(j%4?foam:gold,x-10+R()*25,y-R()*12,1+R()*7,1)
 }
 function bush(x,y,r){
 for(let j=0;j<23;j++){
 let u=x+(R()-.5)*r*2,v=y-R()*r*.48
 p([ink,'#153C3D','#235349'][j%3],'M'+xy(u,v)+'q'+xy(-r*.4,-r*.75)+' '+xy(r*.2,-r*.65)+'q'+xy(r*.28,r*.5)+' '+xy(-r*.2,r*.65))
 }}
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
 for(let j=0;j<4;j++)for(let i=0;i<62;i++){
 let x=[26,274,338,383][j],y=[297,263,248,238][j],u=R()*[115,47,22,11][j]
 rect(i%3?gold:'#FFF2CC',x-u*.25+R()*17-8,y+u,R()*11,1.5)}
 for(let i=0;i<68;i++){
 let t=.115+R()*.2
 quad(i%3?gold:foam,.29+R()*.035,.34+R()*.037,t,t+.001,1)
 }
 for(let i=0;i<8;i++){
 let a=.042*i
 line(ink,2,'M'+pt(-.1,a-.001,-.13)+'L'+pt(-.1,a,0))
 line(ink,1,'M'+pt(-.1,a,-.11)+'q-20 16-44 22')
 }
 // low parapet and lamps
 for(let i=0;i<4;i++){
 let x=[24,276,337,385][i],y=[294,259,245,236][i],z=[1,.68,.49,.32][i]
 group('translate('+xy(x,y)+') scale('+z+')')
 line(ink,5,'M0 0V-186q0-38 26-38t26 26')
 line(gold,2,'M0 0V-186q0-38 26-38t26 26')
 rect(ink,-7,-18,14,18);rect(gold,-4,-18,4,18)
 p(ink,'M31-191L43-202H62L72-191Z');rect(gold,31,-193,40,3);circle('#FFF6CE',52,-189,6);line(foam,1,'M17-190H87M52-188v14')
 for(let j=0;j<12;j++)rect(j%2?gold:foam,-10+R()*15,2+j*2,R()*18,1.8)
 s+='<circle cy="-189" r="55" fill="url(#light)"/>'
 end()}
 for(let i=0;i<170;i++){
 const t=.015+R()*.32,u=.21+R()*.24
 quad(i%4?green:foam,u,u+.02,t,t+.0007,1)
 }
 for(let i=0;i<17;i++){
 let t=.02+i*.021
 line(tile,1,'M'+pt(.52,t,.94)+'L'+pt(.79,t,.94))
 }
 for(let j=0;j<3;j++){
 const t=[.04,.139,.27][j]
 for(let u of [.15,.84]){
 line(ink,5,'M'+pt(u,t,.78)+'L'+pt(u,t,1.09))
 line(sand,1,'M'+pt(u,t,.78)+'L'+pt(u,t,1.09))}
 }
 for(let j=0;j<28;j++){
 let t=j/70
 let [x,y]=pt(0,t).split(' ').map(Number)
 line(ink,1.25,'M'+xy(x,y)+'l-3 9 4 3 -1 8')
 for(let i=0;i<5;i++)line('#AB7655',.8,'M'+xy(x+R()*7,y+R()*20)+'l-3 4')
 }
 for(let i=0;i<17;i++){
 let t=i*.022
 const [x,y]=pt(.655,t,.94).split(' ').map(Number)
 for(let j=0;j<5;j++)rect(foam,x+R()*22-12,y+R()*10,R()*4,.7)
 }
 return s+'</svg>'
}
function print(svg){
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
module.exports={lobo,coast,print,survey,hash}
