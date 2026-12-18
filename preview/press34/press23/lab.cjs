const recipes=[
 {id:3132,form:'return',seed:3132,sky:['bd7785','f99681','ffbe84','ffe098'],sea:'394c67',sun:48,stone:['341e2a','592932','843530','af4530','d35e38','ed8047','ffb469','ffda94'],vein:'87ac91'},
 {id:43,form:'comb',seed:43,sky:['232434','38384c','555469','918498'],sea:'28364d',sun:445,stone:['151522','242031','332d40','423c50','555064','706477','978184','c59c81'],vein:'f1843f'},
 {id:6,form:'court',seed:6,sky:['ffdc9d','ffe1ac','ffe7be','ffeac7'],sea:'425a70',sun:51,stone:['30202b','51363a','805948','a6795e','c69976','dfb48b','ffda9f','fff0c2'],vein:'479688'},
 {id:9,form:'fold',seed:9,sky:['51416b','995679','d87877','ffa876'],sea:'443c58',sun:84,stone:['1c1827','382032','582735','803339','aa4437','dc6744','e99362','ffbd7d'],vein:'66a39b'}
,
 {id:'Heart',form:'return',seed:712,sky:['ffdda8','fce3c4','fcdfb7','fce8ce'],sea:'60768b',sun:52,stone:['25212a','46332c','675044','886849','b99065','d1a674','ecc28d','ffe6b6'],vein:'e69732'},
 {id:'Hook',form:'court',seed:811,sky:['252657','494679','93577a','ef915d'],sea:'192958',sun:86,stone:['11152a','2e2936','544143','86624f','b88259','ce9563','f7c489','ffdfa8'],vein:'264896'},
 {id:'Spire',form:'comb',seed:887,sky:['ffdaa9','ffe8ca','ffe3b9','fff0d2'],sea:'163561',sun:44,stone:['302039','483346','73515c','987677','be9984','ebc398','ffdfae','fff3d9'],vein:'633454'},
 {id:'Cowl',form:'fold',seed:931,sky:['131126','24213f','383255','655069'],sea:'16192e',sun:72,stone:['12101c','1c1928','2b2838','423a46','524552','6c5a5d','826865','c69170'],vein:'839479'}
]
function render(o){
 const t=o.traits
 let seed=o.seed^89137
 const paint=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,seed/4294967296*n)
 let state=o.seed
 const r=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0,state/4294967296*n)
 const study=typeof o.id==='string',heart=o.id==='Heart',hook=o.id==='Hook',spire=o.id==='Spire',night=o.id==='Cowl'
 const rain=o.id===43,c=o.stone,I='201a25',G='ffb34f',Y='ffe3a1'
 const court=o.id===6,fold=o.id===9,clamp=x=>Math.min(1,Math.max(0,x))
 const round=Math.round,pt=a=>a.map(x=>round(x*10)/10).join(' '),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const bins=new Map()
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 500 500">'
 function add(color,d){bins.set(color,(bins.get(color)||'')+d)}
 function flush(){for(const [color,d] of bins)s+='<path fill="#'+color+'" d="'+d+'"/>';bins.clear()}
 // Sample opaque pigment at each facet. Keep the drawing seed independent of lighting.
 let paintSeed=o.seed^83215
 const noise=n=>(paintSeed=(Math.imul(paintSeed,1664525)+1013904223)>>>0,paintSeed/4294967296*n)
 let surface=o.seed^7701
 const dab=n=>(surface=(Math.imul(surface,1664525)+1013904223)>>>0,surface/4294967296*n)
 // Wind-swept tussocks, lit from the ocean side.
 function tuft(x,y,h,green){
 const inks=green?['263638','354738','576039','808040','bf9e48','ffcf6e']:['803e24','955021','b8752d','d49439','f6b943','ffe295']
 P(green?'49342e':'a5482d',[x-h,y],[x+h*.6,y-2],[x+h*1.85,y+h*.24],[x+h*.4,y+h*.28]);flush()
 for(let i=0;i<17;i++){
 const t=dab(2)-1,l=h*(1-.48*Math.abs(t))*(.52+dab(.75)),a=x+t*h*.59
 const b=a+(t+.46)*l*.84
 P(inks[i<7?i%2:2+i%3],[a-h*.24,y],[a-h*.1,y-l*.57],[b,y-l],[a+h*.17,y-l*.42],[a+h*.09,y])
 if(i===6||i===12)flush()
 if(i>12)L(inks[5],.65,[a,y-l*.48],[b,y-l])
 }flush()
 }
 let detail=o.seed^17891
 const chip=n=>(detail=(Math.imul(detail,1664525)+1013904223)>>>0,detail/4294967296*n)
 const bell=(x,y,a,b,w,h)=>1/(1+((x-a)/w)**2+((y-b)/h)**2)**2
 const lamps=night?[[313,157],[269,307]]:hook?[[139,206],[252,253],[311,137]]:heart?[[349,383]]:[]
 const pigment=(hex,x,y)=>{
 let rgb=parseInt(hex,16),R=rgb>>16,H=(rgb>>8)&255,B=rgb&255
 if(study){
 const dim=night||hook
 const haze=heart?.45*bell(x,y,200,60,310,65):0
 const shade=clamp((y-154)/300)
 const gain=(hook&&y<176?.72:1)-shade*(dim?.26:.18)
 const lit=(night?1.35:1)*lamps.reduce((a,[u,v])=>a+bell(x,y,u,v+13,44,50)+.43*bell(x,y,u,v,14,15),0)
 R=R*gain+lit*132+(252-R)*haze
 H=H*gain+lit*70+(225-H)*haze
 B=B*gain+lit*15+(199-B)*haze+shade*6
 }else if(court){
 const shade=clamp((y-.38*x-106)/157),sky=bell(x,y,40,36,150,62)
 const sun=bell(x,y,410,148,164,106)
 R=R*(1-.22*shade)+sun*19+sky*17
 H=H*(1-.20*shade)+sun*15+sky*12
 B=B*(1-.16*shade)+shade*9+sky*10
 }else if(fold){
 const spill=bell(x,y,227,268,45,43),bulb=bell(x,y,227,237,18,14)
 const light=1.28*spill*clamp((y-223)/25)+bulb*.56+.48*bell(x,y,225,252,19,21)
 const depth=bell(x,y,239,351,154,167),air=bell(x,y,67,49,140,57)
 const warm=R>H&&H>B*1.2&&H>93
 const gain=1-depth*(warm?.14:.33)
 R=R*gain+light*103+air*13
 H=H*gain+light*54+air*8
 B=B*gain+light*16+depth*5+air*20
  }else if(rain){
 const pool=bell(x,y,86,364,20,44)+.74*bell(x,y,226,380,15,33)+.87*bell(x,y,379,405,16,53)
 const pane=bell(x,y,114,69,41,45)
 const lamp=.53*pane+.61*bell(x,y,114,117,44,18)+.53*bell(x,y,137,172,22,55)+.92*bell(x,y,145,219,39,33)+.66*bell(x,y,347,239,77,31)+pool*.85
 const mist=bell(x,y,432,62,146,43)*.34+.055
 const warmth=R>H*1.35&&R>140
 const gain=warmth?1:.88
 R=R*gain+lamp*103+(161-R)*mist
 H=H*gain+lamp*66+(158-H)*mist
 B=B*gain+lamp*24+(184-B)*mist
 }else{
 const haze=.32*bell(x,y,72,49,183,50)+.14*bell(x,y,240,68,135,65)
 const bounce=bell(x,y,250,364,128,124)
 const shadow=bell(x,y,103,348,120,234)+.92*bell(x,y,341,328,95,189)
 const gain=.97-.33*shadow+.13*bell(x,y,202,216,250,93)
 R=R*gain+(239-R)*haze+10*bounce
 H=H*gain+(182-H)*haze+4*bounce
 B=B*gain+(175-B)*haze+9*shadow
 }
 // Broad skylight, bridge occlusion and light rebounding from the two cuts.
 if(rain){
 const occlude=bell(x,y,264,286,214,47),sky=bell(x,y,367,83,186,102)
 const spill=bell(x,y,112,94,74,98)+.66*bell(x,y,187,228,106,41)
 const gain=.91-.43*occlude+.18*sky
 R=R*gain+spill*32
 H=H*gain+sky*7+spill*12
 B=B*gain+sky*18+6-spill*7
 }else if(!court&&!fold&&!study){
 const rim=bell(x,y,113,195,167,131),air=bell(x,y,240,56,211,50)
 const shade=clamp((y+.38*x-322)/80)*clamp((445-x)/50)*clamp((500-y)/63)
 const fill=bell(x,y,265,345,150,136)
 R=R*(1-.27*shade)+rim*18+fill*19
 H=H*(1-.34*shade)+rim*23+air*19+fill*5
 B=B*(1-.12*shade)+rim*12+air*29+shade*10
 }
 if(t){
 const mist=t.weather===1?.53*clamp(1-y/238):t.weather===2?.18*clamp(1-y/357):0
 const [a,b,c]=[[1.04,.99,.94],[1,1.03,1.02],[1.02,.89,.92],[.57,.62,.83]][t.light]
 const hot=R>166&&H>82&&B<H*.67&&R>H*1.15
 const retain=hot?.63:0
 const m=t.light===3?84:211
 R=R*(a+(1-a)*retain)+(m-R)*mist
 H=H*(b+(1-b)*retain)+(m-H)*mist
 B=B*c+(m+7-B)*mist+(t.weather===2?9:0)
 }
  const v=n=>Math.max(0,Math.min(255,round(n/4)*4))
 return (0x1000000+v(R)*65536+v(H)*256+v(B)).toString(16).slice(1)
 }
 function P(color,...pts){
 const [x,y]=pts.reduce(([a,b],[u,v])=>[a+u/pts.length,b+v/pts.length],[0,0])
 color=hook&&color==='14233e'?color:pigment(color,x,y)
 add(color,'M'+pts.map(pt).join('L')+'Z')}
 function B(color,x,y,w,h){P(color,[x,y],[x+w,y],[x+w,y+h],[x,y+h])}
 function L(color,w,a,b){let x=b[0]-a[0],y=b[1]-a[1],f=w*.5/(Math.hypot(x,y)||1);P(color,[a[0]-y*f,a[1]+x*f],[b[0]-y*f,b[1]+x*f],[b[0]+y*f,b[1]-x*f],[a[0]+y*f,a[1]-x*f])}
 function stone(x,y,z,k){
 P(c[k], [x-z,y],[x-z*.4,y-z*.65],[x+z*.6,y-z*.48],[x+z,y+.1*z],[x+.1*z,y+z*.34])
 P(c[Math.min(7,k+1)],[x-z,y],[x-z*.4,y-z*.65],[x+.58*z,y-z*.48],[x,y-z*.22])
 P(c[Math.max(0,k-1)],[x,y-z*.22],[x+z*.6,y-z*.48],[x+z,y+.1*z],[x+.1*z,y+z*.34])
 }
 function rope(a,b,n,h){
 let prev
 for(let j=0;j<=n;j++){
 const q=mix(a,b,j/n),z=h*(.8+.4*j/n),p=[q[0],q[1]-z]
 L(I,z*.19,q,p);L('a66636',z*.1,[q[0]-.6,q[1]],[p[0]-.6,p[1]]);B(Y,p[0]-1,p[1],2,1)
 if(prev){let v=prev;for(let t=1;t<=6;t++){let u=mix(prev,p,t/6);u[1]+=z*.85*t/6*(1-t/6);L(I,1.7,v,u);L('d4904b',.85,v,u);v=u}}
 prev=p
 }flush()
 }
 function water(x,y,w,h,n){
 for(let j=0;j<n;j++){const z=r(h),dx=(r(2)-1)*w*(.2+z/h);B(Math.abs(dx)<w*.23?(r(2)>1?G:Y):r(2)>1?'b27c66':'838492',x+dx,y+z,r(w*.32)+1,r(1.5)+.4)}
 flush()
 }
 // Local light is printed in opaque colour bands, then broken into glints.
 function glaze(x,y,w,h,colors){
 for(let i=0;i<colors.length;i++){
 const f=1-i/colors.length,pts=[]
 for(let j=0;j<28;j++){
 const a=j*Math.PI/14,z=f*(.92+r(.13))
 pts.push([x+w*z*Math.cos(a),y+h*z*Math.sin(a)])}
 P(colors[i],...pts);flush()
 }}
 const amber=['503335','694032','854c2c','aa5c28','c6752a','e18e31','ffb640','ffdf77']
 function wet(x,y,w,h,n,intensity=1){
 for(let j=0;j<n;j++){
 let v=r(2)-1,t=r(2)-1,dx=t*w*(1-.46*Math.abs(v)),a=Math.min(7,Math.floor((1-Math.abs(t)*.63-Math.abs(v)*.29)*8))
 let m=1+r(w*.55)
 L(amber[Math.floor(a*intensity)],.5+r(1.3),[x+dx-m/2,y+v*h],[x+dx+m/2,y+v*h+.25])
 }flush()
 for(let j=0;j<28*intensity;j++){let t=r(2)-1;B(j%4?G:Y,x+r(w*.48)-w*.3,y+t*h*.86,r(6),.8)}flush()
 }
 // atmosphere
 const tint=(a,b,n)=>a.match(/../g).map((q,i)=>round(parseInt(q,16)*(1-n)+parseInt(b.slice(i*2,i*2+2),16)*n).toString(16).padStart(2,'0')).join('')
 for(let j=0;j<30;j++){
 const k=Math.floor(j/10)
 B(tint(o.sky[k],o.sky[k+1],j%10/10),0,j*2,500,2.5)
 }
 flush()
 for(let j=0;j<55;j++){
 let x=r(510)-10,y=r(51),k=o.sky[Math.min(3,Math.floor(y/16)+1)]
 for(let m=0;m<8;m++){P(k,[x,y],[x+7,y-2-r(5)],[x+16,y+1],[x+4,y+3]);x+=9;y+=r(4)-2}flush()
 }
 B(o.sea,0,59,500,150);flush()
 for(let j=0;j<770;j++)B(r(2)>1?'4b5970':'747583',r(500),60+r(100),2+r(23),.8)
 flush();water(o.sun,59,54,82,350)
 if(t){
 const x=rain?445:54,y=rain?73:83
 P('303040',[x-47,y+6],[x-18,y-4],[x+29,y-4],[x+51,y+4]);flush()
 for(let i=0;i<40;i++){
 const u=x+paint(75)-37
 B(i%2?'594655':'776161',u,y-paint(5),5,4)
 B('b59b7a',u,y+6+paint(9),paint(9),.45)
 }flush()
 if(t.architecture===1){
 P('e5c292',[x-8,y],[x-4,y-36],[x+4,y-36],[x+9,y])
 P('8e5645',[x,y],[x+1,y-36],[x+4,y-36],[x+9,y])
 B('322633',x-7,y-45,14,10);B('ffe9a0',x-5,y-43,10,5)
 P('772f29',[x-9,y-45],[x,y-51],[x+9,y-45])
 }else if(t.architecture===2){
 for(let i=-1;i<2;i++){
 const u=x+i*19,b=y-11-(i+1)%2*5
 B('bc805e',u-9,b,18,y-b);B('332331',u-4,b+3,7,y-b-3)
 P('4c3032',[u-11,b],[u,b-7],[u+11,b])
 }
 }else for(let j=-2;j<3;j++)B('3c2b31',x+j*13,y-9,2,10)
 flush()
 }

 function hill(color,x,y,w,h){let points=[];for(let i=0;i<=40;i++)points.push([x+i*w/40,y-h*i/40-r(6)]);P(color,...points,[x+w,y+4],[x,y+4]);flush()}
 for(let i=0;i<380;i++){
 let x=r(500),y=r(57),k=Math.floor(y/16)
 if(y%16<6)B(o.sky[Math.max(0,k-1)],x,y,2+r(23),r(2))
 }flush()
 if(!study){
 if(!rain){
 hill('8c6570',120,66,350,34);hill('5c4652',90,105,430,81)
 for(let j=0;j<270;j++){let x=r(415)+100,y=110-(x-100)*.21-r(12);stone(x,y,r(13)+2,1+Math.floor(r(4)))}flush()
 if(!court)for(let [x,y,w] of [[219,71,21],[253,60,37],[306,66,25],[338,54,34],[395,39,26],[443,28,41]]){
 B('f8bd81',x,y-w*.5,w,w*.58);B('845153',x+w*.68,y-w*.5,w*.4,w*.58);P('91392b',[x-4,y-w*.45],[x+w*.4,y-w*.67],[x+w*.84,y-w*.69],[x+w*1.2,y-w*.48]);B(I,x+w*.4,y-6,4,7);B(I,x+3,y-w*.35,3,3);flush()
 const e=y-w*.45
 L('603139',2,[x-3,e],[x+w*1.17,e-1])
 for(let i=0;i<9;i++){
 const X=x+i*w*.119
 L(i%2?'bc5636':'e88950',1,[X,e-1],[X+w*.16,e-2-w*.14*Math.sin(i*.34)])}
 B('d99b74',x+w*.72,e-w*.27,3,w*.23)
 B('522f35',x+w*.72,e-w*.27,4,1)
 for(let i of [.18,.57,.87]){B('452836',x+w*i,e+3,2,3);B('ffc87b',x+w*i,e+6,3,.7)}
 flush()}
 for(let j=0;j<58;j++){
 const x=95+chip(204),y=106-(x-95)*.2-chip(11),w=4+chip(14)
 P(j%2?'594350':'874f48',[x-w,y],[x,y-5],[x+w,y],[x+w*.5,y+11],[x-3,y+16])
 P(j%3?'ce7954':'fab873',[x-w,y],[x,y-5],[x+w,y],[x-4,y+2]);flush()
 }
 if(!court) for(let x of [300,308,318,378,387]){let y=128-x*.23;P('233437',[x-4,y],[x,y-40],[x+4,y]);flush()}
 }else{
 hill('414054',388,62,-400,80);hill('232433',410,103,-450,69)
 for(let i=0;i<66;i++)stone(275+r(175),98+r(18),r(13),2);flush()
 }
 P(c[6],[0,rain?95:170],[217,109],[356,88],[500,107],[500,500],[0,500]);flush()
 for(let j=0;j<1150;j++){
 let x=r(500),y=94+r(403)
 if(y<Math.max(94,165-x*.26)&&!rain)continue
 stone(x,y,1+r(6),4+Math.floor(r(3)))
 }flush()
 if(!fold&&!court){ if(!rain){
 for(let j=0;j<330;j++){let x=r(500),y=Math.max(83,164-x*.29)-r(14);stone(x,y,1+r(6),3);B(['35443e','565334','977437','d39941'][j%4],x,y,3,4)}flush()
 for(let [x,h,n] of [[1,9,7],[85,10,9],[170,7,6],[276,12,11],[339,16,11],[486,9,6]]){
 for(let j=0;j<n;j++){
 const a=x+dab(50)-25
 tuft(a,Math.max(84,164-a*.29)-dab(6),h*(.45+dab(.82)),true)
 }}
 for(let x of [392,464]){B('572e24',x,44,5,80);B('c47339',x,45,2,79)}
 L('522b22',6,[382,49],[475,43]);L('dc8d44',2,[382,47],[475,41]);flush()
 P('fff0bf',[400,55],[424,62],[456,51],[453,111],[399,104]);flush()
 L('cf8e5a',2,[400,56],[405,100]);L('cf8e5a',1,[453,55],[448,109]);flush()
 for(let i=0;i<5;i++){
 const x=401+i*13
 L('543528',1,[x,47-i],[x+2,56]);B('a56436',x,54,3,2)}
 P('ebc396',[402,58],[423,63],[406,63],[400,101]);flush()
 rope([0,207],[230,116],7,21);rope([230,116],[382,120],4,16)
 }else{
 B('40343a',0,27,284,91);flush()
 for(let j=0;j<155;j++)B(['614a40','433839','785748'][j%3],r(280),35+r(75),r(13),r(6));flush()
 P('211c28',[0,5],[280,49],[296,58],[0,30]);flush()
 for(let i=0;i<44;i++)L(i%2?'855143':'594144',4,[i*6,-8+i*1.3],[i*6+26,23+i*.81]);flush()
 for(let j=0;j<16;j++)L('2d2325',1,[j*18,41],[j*18,112])
 flush()
 // The old halo consumed layout draws. Preserve the downstream random stream.
 for(let n=0;n<amber.length*28;n++)r(1)
 for(let j=0;j<9;j++){L('855132',1.1,[39+4*j,44],[39+4*j,109])}
 B('160f1c',33,39,41,6);B('2e1b1d',79,36,71,5);B('a95623',82,38,63,1)
 flush()
 B(I,36,42,36,71);B('322029',93,47,44,52);B('371e1d',82,39,65,61);flush()
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)B([Y,G,'df762a'][Math.floor(r(3))],88+i*9,46+j*12,7,10)
 for(let i=0;i<5;i++){let x=174+i*19;B('d4bc96',x,59,17,35);P(i%2?'a05238':'354153',[x,62],[x+16,59],[x+16,76],[x+2,91])}
 flush()
 for(let j=0;j<6;j++){B('703922',92+j*8,77+r(6),5,12);B('462628',92+j*8,75+r(5),3,6)}flush()
 // Timber frame, recessed door, roof tiles and gutter.
 for(let x of [4,29,73,153,167,272]){
 B('211926',x,40,5,70);B('885637',x+1,41,1,68)}
 B('302530',39,48,29,62)
 for(let j=0;j<6;j++)B('503633',40+5*j,49,3.6,59)
 B('d48a42',62,81,2,2);B('281b21',32,110,42,4)
 B('311e21',78,95,73,5);B('bd7938',78,95,73,1.3)
 for(let x of [85,104,122,140])B('402122',x,43,2,52)
 for(let y of [44,68])B('452522',85,y,57,2)
 flush()
 for(let i=0;i<36;i++){
 let x=i*8,y=24+x*.092
 for(let j=0;j<3;j++){
 let a=x-9*j,b=y-9*j
 P(['643e35','754335','543337'][Math.floor(chip(3))],[a,b],[a-10,b-10],[a-2,b-10],[a+8,b])
 L('321f2a',2,[a,b],[a+8,b])
 L('bf7750',1,[a,b-1.5],[a-8,b-10]);flush()
 }}
 L('271e28',5,[0,26],[290,53]);L('ad7655',1,[0,24],[290,51]);flush()
 for(let i=0;i<38;i++){let x=chip(282),y=29+x*.093;L('938690',.6,[x,y],[x-1,y+chip(10)])}
 flush()
 for(let j=0;j<190;j++){let x=r(500),y=109+r(14);B(c[4+Math.floor(r(2))],x,y,4+r(19),1+r(3))}flush()
 for(let j=0;j<260;j++){
 const x=noise(490),y=108+noise(13)+Math.max(0,122-x)*.19
 B(['514959','837076','c6a47c','5d5660'][j%4],x,y,2+noise(11),.7)
 }
 flush();wet(116,115,44,16,400)
 for(let j=0;j<20;j++){let x=r(41),y=82+r(22);stone(x,y,4+r(6),3);L('a47b3c',2,[x,y],[x+r(15)-7,y-r(13)])}flush()
 rope([0,139],[171,113],4,24);rope([153,113],[495,132],7,20)
 }}
 }
 // Rock strata sampled on a ruled wall. Each course follows its own mineral seam.
 function wall(a,b,A,D,k,seam=true){
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/11)
 const rows=[0,.067,.16,.205,.45,.74,1]
 const cols=Array.from({length:n+1},(_,j)=>rows.map((v,m)=>{
 const t=j/n,q=mix(mix(a,b,t),mix(A,D,t),v)
 if(j&&j<n)q[0]+=r(6)-3+2*Math.sin(j*1.45)
 if(m<6)q[1]+=m===4||m===5?r(28)-14:r(5)-2.5
 if(j&&j<n){
 const drift=Math.sin(j*.76+k)*.022+Math.sin(j*1.67)*.011
 const offset=(m===6?0:drift*(m===0?.56:1)+chip(.014)-.007)
 q[1]+=(mix(A,D,t)[1]-mix(a,b,t)[1])*offset
 q[0]+=(chip(4)-2)*(m<4?1:.45)
 }
 return q}))
 P(c[0],a,b,D,A);flush()
 for(let j=0;j<n;j++)P(c[Math.min(6,k+1)],mix(a,b,j/n),mix(a,b,(j+1)/n),cols[j+1][1],cols[j][1])
 flush()
 for(let m=0;m<6;m++)for(let j=0;j<n;j++){
 let u=cols[j][m],v=cols[j+1][m],w=cols[j+1][m+1],z=cols[j][m+1]
 let f=Math.max(0,Math.min(6,k+[1,0,0,-1,-2,-3][m]+Math.floor(r(2))))
 let stripe=seam&&m===2
 const hue=tint(c[f],c[Math.max(0,f-1)],.16+(j%4)*.11)
 P(stripe?o.vein:hue,u,v,w,z)
 if(m>2){
 const q=mix(u,z,r(.68)),wisp=mix(q,mix(v,w,r(.9)),.74)
 P(c[Math.max(0,f-1)],q,wisp,mix(q,z,.73))
 L(c[Math.min(6,f+1)],.8,q,wisp)
 L(c[0],.65,u,mix(q,wisp,.2))
 }
 P(stripe?(rain?'b34d24':'56776b'):c[Math.max(0,f-1)],u,mix(u,v,.3+r(.55)),z)
 if(!m)L(c[7],1.4,u,v)
 if(m>=3){
 const anchor=mix(u,z,r(.8)),tip=mix(v,w,r(.9))
 P(tint(c[f],c[Math.min(6,f+1)],.58),anchor,mix(anchor,tip,.56),mix(anchor,z,.47))
 L(c[Math.max(0,f-1)],.86,anchor,mix(tip,z,.53))
 if(j%2===0)L(c[0],.7,mix(anchor,z,.7),z)
 if(!rain&&m===4){
 const a=mix(u,z,r(1)),b=mix(v,w,r(1))
 P(c[Math.max(1,f-1)],a,mix(a,b,.76),mix(z,w,.42),z)
 L(c[Math.max(0,f-2)],.7,a,mix(z,w,.42))
 }
 }
 if(j%3===0)L(c[1],.6,u,mix(u,z,.82))
 for(let g=0;g<11;g++){
 let t=r(1),q=mix(mix(u,v,t),mix(z,w,t),r(1))
 L(stripe?Y:c[Math.min(7,f+1)],.74,q,[q[0]+.6,q[1]+r(6)])}
 }flush()
 // Angular fracture faces and intermittent lit lips.
 for(let j=0;j<n;j++){
 const [a,b]=[cols[j],cols[j+1]]
 for(let m of [0,1,3,4,5]){
 let u=a[m],v=b[m],z=a[m+1],w=b[m+1]
 let p=mix(u,v,.2+chip(.55)),t=mix(u,z,.3+chip(.55))
 let f=Math.max(1,Math.min(6,k+1-Math.floor(m*.73)))
 let q=mix(t,mix(v,w,.4),.12+chip(.45))
 if(chip(1)<.74){
 P(tint(c[f-1],c[f],chip(.7)),u,p,q,t)
 L(c[Math.min(7,f+1)],.55,p,q)
 L(c[0],.65,t,q)}
 if(!m){
 L(c[6],1.6,u,p)
 if(chip(1)<.6)stone(...p,1+chip(4),Math.min(6,k+1))}
 }
 }flush()
 }
 function deck(a,b,A,D,n,steps=false){
 P(I,a,b,D,A);flush()
 for(let j=0;j<n;j++){
 let t=j/n,u=(j+.94)/n,q=mix(a,A,t),v=mix(b,D,t),w=mix(b,D,u),z=mix(a,A,u)
 if(steps){const riser=court||fold?2.4:4;w[1]-=riser;z[1]-=riser}
 const wood=rain?(steps?'51413c':'905533'):['fabe70','e7a154','e9a35b'][j%3]
 P(wood,q,v,w,z)
 if(rain){
 for(let m=0;m<12;m++){
 const f=noise(1),a=mix(q,z,f),b=mix(v,w,f),e=noise(.88)
 L(m%3?'725044':'b58a60',.58,mix(a,b,e),mix(a,b,e+noise(1-e)))
 }
 if(!steps){
 P(['b59b8a','b48866','cca175','9d7660'][j%4],q,mix(q,v,.8),mix(z,w,.86),z)
 L('684539',1.1,q,v)
 L('ffe29b',1.2,z,w)
 for(let n=0;n<12;n++){
 let f=noise(.9)
 L(n%4?'bc9676':'e4c197',.6,mix(q,v,f),mix(z,w,f+noise(.06)))
 }
 }
 }
 L(rain?'dfab6c':'ffdc94',1,q,v)
 if(!rain){
 L('a76538',.82,z,w)
 for(let j=0;j<5;j++){let u=r(.95);L('d48b4c',.48,mix(z,q,u),mix(mix(z,q,u),mix(w,v,u),r(.86)))}
 }
 if(steps)P('291f23',z,w,[w[0],w[1]+4],[z[0],z[1]+4])
 if(rain&&j%3===0)L(Y,1.4,mix(q,v,.2),mix(q,v,.55))
 }flush()
 }
 function rail(a,b,n,h){
 for(let j=0;j<=n;j++){
 let q=mix(a,b,j/n)
 L(I,6,[q[0],q[1]+3],[q[0],q[1]-h]);L('9c5a2d',4,q,[q[0],q[1]-h]);L(G,1,q,[q[0]-1,q[1]-h]);B(Y,q[0]-2,q[1]-h,4,2)}
 flush()
 for(let j of [h-3,h*.48]){let q=[a[0],a[1]-j],v=[b[0],b[1]-j];L('60311f',4,q,v);L('e8ac60',1.6,q,v);flush()}
 }
 // Hand-built review scenes. All construction points are in plate coordinates.
 function oval(col,x,y,w,h,tilt=0){
 const point=t=>[x+w*Math.cos(t),y+h*Math.sin(t)+tilt*Math.cos(t)]
 P(col,...Array.from({length:56},(_,i)=>point(i*Math.PI/28)));flush()
 }
 function path(u,v,w,z,n,steps,side){
 for(let i=0;i<n;i+=5){
 for(let [x,y] of [mix(u,w,i/n),mix(v,z,i/n)]){
 if(!court||!steps){B('281d25',x-4,y,8,145);B('8f522e',x-4,y,2,143)}
 }}
 flush();deck(u,v,w,z,n,steps)
 if(side)rail(...(side===1?[u,w]:[v,z]),Math.ceil(n/6),19)
 }
 function bluff(a,b,A,D,k){
 P(c[k-2],a,b,D,A);flush()
 const n=7,m=13
 const grid=Array.from({length:m+1},(_,y)=>Array.from({length:n+1},(_,x)=>{
 let p=mix(mix(a,b,x/n),mix(A,D,x/n),y/m)
 return [p[0]+(y&&y<m?r(15)-7:0),p[1]+(x&&x<n?r(19)-9:0)]
 }))
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){
 const [l,v]=grid[y].slice(x),[p,w]=grid[y+1].slice(x),u=mix(l,w,.25+r(.46))
 let f=k-Math.floor(r(3))
 P(c[f],l,v,w,p)
 P(c[Math.max(1,f-1)],l,u,p)
 P(c[k],l,v,mix(v,u,.38))
 L(c[k+1],1.3,l,v)
 L(c[k-3],.7,p,u)
 for(let j=0;j<18;j++)stone(...mix(l,mix(w,v,r(1)),r(1)),1+r(5),k-2+Math.floor(r(3)))
 }flush()
 }
 if(study){
 // Plate-specific light and coastal horizon. No minted IDs or pairing input.
 const dark=t?t.light>=2:night||hook
 if(!t&&night){for(let j=24;j>10;j--)oval(tint('34304d','a17c62',1-j/24),72,29,j,j);oval('fff1b5',72,29,10,10)}
 for(let j=0;j<3;j++)hill(dark?['44405b','302b43','222033'][j]:['c6a58e','8b7869','60544b'][j],heart?75:150,66+j*23,430,67+j*9)
 for(let j=0;j<460;j++){
 const x=70+r(447),y=142-x*.236-r(16)
 stone(x,y,3+r(11),night?3:3+Math.floor(r(3)))
 }flush()
 if(spire){
 B('f6d497',400,32,55,17);P('ac4c2a',[394,32],[420,19],[449,20],[460,32]);flush()
 for(let x of [405,421,439])B(I,x,36,5,8)
 }
 const edge=x=>Math.max(69,186-x*(heart?.49:.44))
 P(hook&&!t?'b78967':c[6],[0,186],[275,65],[500,57],[500,500],[0,500]);flush()
 for(let j=0;j<1300;j++){
 const x=r(500),y=edge(x)+r(222)
 stone(x,y,1+r(8),4+Math.floor(r(3)))
 }flush()
 if(!night)for(let i=0;i<37;i++){const x=r(500);tuft(x,edge(x)+r(6),3+r(7),true)}
 // Weathered floor with scattered scree.
 function floor(poly){
 P(c[0],...poly);flush()
 for(let j=0;j<800;j++)stone(68+r(364),298+r(210),1+r(10),1+Math.floor(r(3)));flush()
 }
 function lantern(x,y){
 L('452525',5,[x-25,y+29],[x-25,y-22]);L('df9942',1.6,[x-23,y+29],[x-23,y-22])
 L('a66932',4,[x-26,y-20],[x+1,y-20]);L('f6ac43',1,[x-23,y-5],[x-10,y-20]);L(I,1.6,[x,y-20],[x,y]);flush()
 oval('fff7bd',x,y,4,5);P('bd5b12',[x-12,y],[x-3,y-9],[x+3,y-9],[x+12,y]);flush();oval('ffdb64',x,y,12,1.6)
 }
 function run(a,b,d,e,n,stairs=false,side=0){
 for(let i=0;i<n;i+=5)for(const [x,y] of [mix(a,d,i/n),mix(b,e,i/n)]){
 if(spire)continue
 if(stairs&&hook)continue
 const h=hook?34+(y-140)*.14:Math.max(32,510-y-(heart?Math.max(0,x-110)*.27:night?Math.max(0,x-170)*.35:0))
 B('201723',x-4,y,8,h);B('7c4d32',x-4,y,2,h);L('42262a',4,[x,y+33],[x+19,y+3])
 }flush()
 for(let i=0;i<n;i++){
 const l=mix(a,d,i/n),m=mix(b,e,i/n),v=mix(a,d,(i+1)/n),w=mix(b,e,(i+1)/n)
 const h=stairs?Math.min(6,(v[1]-l[1])*.55):0,u=[v[0],v[1]-h],z=[w[0],w[1]-h]
 P(hook&&stairs?'916f5e':'593124',v,w,z,u);flush()
 P(hook&&stairs?'ffe2ae':night?'be763a':['eaab60','d59b5a','f4bc72'][i%3],l,m,z,u)
 L('4d2a27',1,l,m);L('ffde8a',1.2,u,z)
 for(let k=0;k<6;k++){let f=r(1);L('bc783e',.54,mix(l,u,f),mix(mix(l,u,f),mix(m,z,f),r(1)))}
 flush()
 }
 if(spire&&n!==24){L('56322c',6,b,e);L('d58c44',1.5,b,e);flush()}
 if(side&1)rail(a,d,Math.ceil(n/6),18)
 if(side&2)rail(b,e,Math.ceil(n/6),18)
 }
 if(heart){
 floor([[0,234],[70,142],[360,87],[494,155],[500,500],[0,500]])
 wall([0,233],[69,142],[0,500],[58,325],5)
 wall([69,142],[360,87],[58,325],[345,212],5)
 wall([360,87],[494,155],[345,212],[463,355],5)
 rope([16,203],[70,136],3,18);rope([70,136],[360,82],9,17);rope([360,82],[490,151],5,17)
 wall([121,211],[340,156],[96,335],[301,270],3,false)
 run([314,159],[347,157],[432,247],[465,248],17,false,2)
 run([111,202],[139,217],[331,156],[354,171],24,false,1)
 wall([171,297],[359,209],[113,430],[325,320],3,false)
 P('414830',[171,297],[359,209],[431,257],[219,330]);flush()
 for(let i=0;i<38;i++){
 let p=mix([171,297],[359,209],i/38)
 L(i%3?'424732':'666343',4,p,[p[0]-44,p[1]+111])
 }flush()
 for(let i=0;i<550;i++){
 const f=r(1),[x,y]=mix(mix([171,297],[359,209],f),mix([219,330],[401,240],f),r(1))
 stone(x,y,1+r(5),2+Math.floor(r(3)))
 if(i%11===0)tuft(x,y,5+r(9),true)
 }flush()
 wall([219,330],[437,257],[192,486],[433,400],5)
 rope([220,321],[434,251],7,17)
 run([111,201],[139,216],[38,290],[83,297],13,true,1)
 run([38,290],[83,297],[221,525],[291,511],33,false,3)
 B('291e1f',319,358,102,89);flush()
 for(let x=319;x<421;x+=7)B('603924',x,360,4,60);flush()
 P('553027',[301,368],[388,340],[441,354],[343,384]);flush()
 for(let x of [348,419])B('5a3524',x,369,5,81)
 P('ae713a',[342,401],[416,380],[431,391],[356,415]);flush()
 for(let i=0;i<5;i++)L('ce9355',1,[302+i*19,368-i*5],[342+i*19,384-i*6])
 L('623719',5,[342,383],[439,352]);flush()
 for(let i=0;i<4;i++){let x=307+i*5,y=429-i*4;B('663922',x,y,22,15);L('bf7e42',1,[x,y],[x+21,y+13]);flush()}
 for(let k=0;k<4;k++){
 let x=362+k*16,y=385-k*5
 B('ffdc90',x,y,13,15);B(k%2?'824125':'564132',x+3,y+2,6,9)
 }flush()
 lantern(349,383)
 bluff([483,235],[510,239],[397,500],[520,500],6)
 }else if(hook){
 P('14233e',[0,240],[300,93],[466,109],[500,500],[0,500]);flush()
 for(let j=0;j<1300;j++){
 const y=146+r(355),x=328+r(112)-(y-146)*.43
 B(j%3?'34476a':'79839b',x,y,r(13),.8)
 }flush()
 for(let j=0;j<4;j++)wet(367-29*j,222+74*j,16,22,90,.78)
 for(let i=0;i<850;i++){
 let y=245+r(265),x=294-(y-240)*.86+r(54)
 B(i%7?'3a5172':'c99254',x,y,r(12),.85)
 }flush()
 function tiles(a,b,d,e,n){
 const at=(i,j)=>mix(mix(a,b,i/n),mix(d,e,i/n),j/13)
 for(let i=0;i<n;i++)for(let j=0;j<13;j++){
 const l=at(i,j),m=at(i+1,j),u=at(i,j+1),z=at(i+1,j+1)
 P(j===0?'efbc83':tint('0e1a43','3455a0',r(.65)+.32*(1-j/13)),l,m,z,u)
 L('8b8590',.62,l,m);L('938494',.5,l,u)
 }flush()
 for(let i=2;i<n-1;i+=5){
 const j=4+(i%3),p=at(i,j)
 for(let t=0;t<8;t++){
 const a=t*Math.PI/4,h=(u,v)=>at(i+u*Math.cos(a)-v*Math.sin(a),j+u*Math.sin(a)+v*Math.cos(a))
 P('ebc693',p,h(.57,.2),h(1,0),h(.57,-.2))
 }
 oval('ffd492',...p,2.7,2.7)
 }flush()
 }
 tiles([0,207],[316,101],[0,579],[305,226],23)
 tiles([418,103],[500,191],[312,551],[533,543],9)
 rope([0,198],[307,94],9,21)
 P('76533e',[306,129],[400,121],[407,147],[306,156]);flush()
 run([348,148],[383,148],[119,528],[197,535],48,false)
 run([43,220],[85,215],[188,423],[237,410],18,true,2)
 for(let [x,y] of lamps)lantern(x,y)
 for(let j=0;j<3;j++)wet(353-37*j,278+85*j,14,28,120,.96)
 for(let k=0;k<830;k++){
 const x=204+r(133),y=277+r(228)
 if(x>381-(y-148)*.5&&x<410-(y-130)*.23)B(k%4?'627497':'eda450',x,y,r(9),.8)
 }flush()
 for(let i=0;i<3;i++){
 const x=351-37*i,y=280+i*87
 for(let j=0;j<60;j++)B(j%3?'e6a057':'ffdb8f',x+r(9)-5,y+r(38)-17,1+r(7),.74)
 }flush()
 for(let x of [303,414])B('75533f',x,57,6,71)
 oval('ffd699',363,68,92,48,-24)
 for(let i=0;i<45;i++)oval(tint('5b71ab','172450',i/45),363+i*.45,68-i*.38,90-2*i,46-i,-23+i*.51)
 for(let i=0;i<28;i++){const t=i*Math.PI/14;L('696e99',.62,[383,51],[363+88*Math.cos(t),68+45*Math.sin(t)-23*Math.cos(t)])}flush()
 }else if(spire){
 floor([[0,258],[325,76],[505,77],[500,500],[0,500]])
 wall([0,258],[325,76],[0,495],[318,221],5)
 rope([0,248],[326,70],10,18)
 wall([313,76],[506,73],[292,258],[520,280],4,false)
 for(let [x,X] of [[80,369],[262,426],[438,488]]){
 const a=[x,515],b=[X,79],u=[x+47,515],v=[X+24,80]
 wall(v,u,[X+12,260],[x+30,534],4,false)
 wall(b,a,[X-51,248],[x-63,545],5)
 P(t?c[6]:'ffdda5',a,b,v,u);flush()
 for(let k=0;k<230;k++)stone(...mix(mix(a,u,r(1)),mix(b,v,r(1)),r(1)),r(5),5);flush()
 }
 run([275,127],[262,138],[501,139],[503,153],27,false,1)
 for(let [x,y] of [[201,314],[313,336],[448,357]]){B('402c2c',x,y,6,22);L('8f5028',4,[x,y+20],[x+20,y]);flush()}
 L('492c2a',11,[32,252],[173,503]);flush()
 run([47,260],[64,288],[500,330],[508,369],54,false,3)
 run([23,253],[56,250],[166,497],[215,492],24,true,2)
 }else{
 floor([[0,199],[390,69],[500,84],[500,500],[0,500]])
 wall([0,202],[242,132],[0,493],[202,401],4)
 wall([210,96],[242,132],[185,308],[202,401],2,false)
 wall([210,96],[439,64],[185,308],[405,216],4)
 wall([397,64],[502,66],[380,225],[505,259],3,false)
 for(let i=0;i<3;i++){
 const x=421+i*4,y=106,w=56-i*8,col=['826253','191421','674334'][i]
 oval(col,x+w/2,y,w/2,w/2);B(col,x,y,w,47);flush()
 }
 for(let k=0;k<6;k++)B('311e23',431+k*6,104,1,47)
 B('ac8141',460,124,3,3);flush()
 run([413,148],[462,150],[269,216],[311,226],20,false,1)
 run([269,216],[311,226],[155,313],[206,326],13,true,1)
 P('af5e25',[155,313],[206,326],[270,344],[217,357]);flush()
 for(let i=0;i<12;i++)L('ffbd62',2,mix([155,313],[217,357],i/12),mix([206,326],[270,344],i/12))
 rail([155,313],[217,357],2,19)
 run([217,357],[270,344],[299,482],[353,467],14,true,2)
 for(let [x,y] of lamps)lantern(x,y)
 for(let j=0;j<70;j++)stone(191+r(105),464+r(40),r(10),3);flush()
 bluff([488,162],[510,156],[348,490],[521,500],4)
 bluff([404,298],[510,263],[289,518],[510,520],4)
 bluff([-20,397],[91,420],[-20,533],[226,524],4)
 }
 }
 else if(court||fold){
 for(let j=0;j<30;j++){let x=r(500);tuft(x,Math.max(91,171-x*.29)-r(7),4+r(10),true)}
 P(c[0],[0,266],[302,153],[454,162],[500,500],[0,500]);flush()
 if(fold){P(c[1],[0,232],[322,85],[452,104],[500,500],[0,500]);flush()}
 for(let i=0;i<1400;i++){
 const y=245+r(268),x=370-(y-245)*.77+r(280)-140
 stone(x,y,r(4+(y-245)/22),1+Math.floor(r(3)))
 }flush()
 if(court){
 // Sounding Court, near-vertical stonework with a sunlit return.
 wall([0,258],[303,146],[32,500],[303,314],5)
 wall([303,146],[438,151],[303,314],[441,322],5,false)
 wall([438,151],[480,148],[441,322],[467,305],4,false)
 rope([0,249],[300,141],8,23)
 B('3c2827',310,212,88,113);B('70412c',317,221,74,96);flush()
 for(let i=0;i<9;i++){B(i%2?'583629':'674131',319+i*8,224,7,90)}
 for(let y of [228,262,301])B('33242a',317,y,76,5)
 for(let w of [14,11,7,4])oval(w===11||w===4?'c4874b':'35242a',354,262,w,w)
 for(let x of [280,401]){
 P('8e6043',[x-15,145],[x,68],[x+16,147]);P('ffe1a5',[x-16,146],[x,67],[x,146]);flush()}
 // One reflector. Nested offset rings shade the concave inner bowl.
 oval('865738',350,81,85,61,-32)
 for(let i=0;i<57;i++){
 const t=i/57
 oval(i===0?'fff2ca':tint('ffdc96','805940',Math.sqrt(t)),345-t*38,77-19*t,83*(1-t),60*(1-t),-32*(1-t))
 }
 for(let i=0;i<17;i++){
 const a=Math.PI*i/8.5
 L('b2815d',.55,[309,60],[345+80*Math.cos(a),77+58*Math.sin(a)-31*Math.cos(a)])
 }flush()
 for(let j=0;j<620;j++){
 const a=r(6.28),t=Math.sqrt(r(1))
 B(j%3?'c69260':'f5cea0',345+t*79*Math.cos(a),77+t*(57*Math.sin(a)-30*Math.cos(a)),r(2),.7)
 }flush()
 path([320,289],[380,291],[112,525],[187,528],39,false,0)
 P('5e3a2b',[35,246],[165,444],[165,458],[35,265]);flush()
 path([35,246],[69,238],[165,444],[209,441],19,true,2)
 bluff([0,312],[39,294],[0,500],[82,498],6)
 bluff([0,400],[75,368],[0,500],[113,500],6)
 bluff([475,148],[510,172],[281,500],[500,500],6)
 bluff([501,249],[505,237],[302,500],[429,500],6)
 rope([435,149],[497,167],3,22)
 }else{
 // Folded Traverse. Two rock returns enclose the intermediate landing.
 
 
 // Sloped fracture columns share vertices. Keep a narrow cap along each ridge.
 function ridge(a,b,dx,dy,n,light,vein=false){
 const rows=[0,.14,.24,.302,.52,.76,1]
 const grid=Array.from({length:n+1},(_,i)=>{
 const t=(i+(i&&i<n?r(.55)-.275:0))/n,[x,y]=mix(a,b,t),jag=r(12)-6,slant=r(12)-6
 return rows.map((u,k)=>{
 const v=u+(k&&k<6?Math.sin(i*.64)*.022+r(k===2||k===3?.03:.11)-.015:0)
 return [x+dx*v+slant+r(11)-5,y+jag+dy*v]
 })})
 for(let i=0;i<n;i++){
 const left=grid[i],right=grid[i+1],lift=r(.28)
 const cap=p=>[p[0]+16,p[1]-13-r(4)]
 P(tint(t?c[4]:'914534',t?c[7]:'ffb476',r(.85)),left[0],cap(left[0]),cap(right[0]),right[0]);flush()
 for(let j=0;j<6;j++){
 const u=left[j],v=right[j],p=left[j+1],q=right[j+1],z=mix(u,q,.26+r(.47))
 const f=clamp(light+lift-.13*j+r(.13))
 const hue=t?(vein&&j===2?o.vein:tint(c[0],c[5],f)):vein&&j===2?tint('346563','97b09a',f):tint('291e2c','e46236',f)
 P(hue,u,v,q,p);flush()
 P(tint(hue,'21172a',.09+r(.2)),u,z,p)
 P(tint(hue,'ffb06f',r(.16)),v,q,z)
 L('34202b',.6,u,mix(u,p,r(.9)));L(tint(hue,'ffcf93',.35),.53,v,mix(v,q,.61))
 for(let h=0;h<12;h++){
 const t=r(1),g=mix(mix(u,v,t),mix(p,q,t),r(1))
 const [x,y]=g
 P(tint(hue,h%2?'ff9c55':'201828',r(.27)),g,[x+1+r(4),y-r(5)],[x-2,y+2+r(7)])
 }
 for(let d=0;d<15;d++){
 const h=r(1),[x,y]=mix(mix(u,v,h),mix(p,q,h),r(1))
 L(d%2?tint(hue,'ffcca1',.29):tint(hue,'241320',.4),.62,[x,y],[x-r(1.7),y+r(3)])
 }
 if(j===0)L('fa9c60',1.2,u,v)
 flush()
 }}
 }
 // Distant rock shelf.
 P('674043',[-10,189],[161,58],[261,101],[330,101],[0,250]);flush()
 ridge([-10,183],[189,59],-32,132,12,.23)
 ridge([42,192],[287,85],-38,114,11,.39)
 // Inner elbow and the shaded cut behind the walk.
 P('211927',[97,176],[341,89],[475,102],[324,400],[106,408]);flush()
 ridge([151,108],[319,84],-48,256,10,.34,true)
 ridge([319,84],[469,104],-49,250,8,.12)
 ridge([151,108],[217,135],-54,262,4,.19)
 ridge([-15,237],[217,135],-54,281,17,.63,true)
 rope([300,87],[463,104],5,23)
 for(let i=0;i<235;i++){
 const x=50+r(230),y=404+r(105)
 stone(x,y,1+r(10),1+Math.floor(r(3)))
 }flush()
 for(let i=0;i<135;i++){
 const x=43+r(210),y=419+r(99)
 stone(x,y,2+r(9),3+Math.floor(r(3)))
 }flush()
 // Scatter broken facets behind the luminaire to soften the light falloff.
 for(let i=0;i<1550;i++){
 const x=164+r(109),y=218+r(93)
 if(y<226||bell(x,y,226,266,43,49)<r(.86))continue
 const h=1+r(6)
 P(['472331','552533','6b2e28','562332'][i%4],[x,y],[x+3,y-h*.7],[x+1,y+h])
 }flush()
 // Walk, landing and six endpoints. Adjacent spans use the same edge.
 const joints=[
 [[410,104],[449,110]],[[358,161],[401,168]],[[286,191],[334,199]],
 [[265,270],[313,279]],[[177,296],[224,310]],[[270,377],[309,392]],
 [[209,481],[261,492]]]
 for(let i=1;i<6;i++)for(const [x,y] of joints[i]){
 const h=(i===4?416:430)-y
 B('1b1621',x-5,y,10,h);B('4c312a',x-4,y,3,h)
 L('54392d',4,[x,y+41],[x+20,y+4])
 }flush()
 function banister(a,b,count){
 const top=p=>[p[0],p[1]-23]
 for(let i=0;i<=count;i++){
 const u=mix(a,b,i/count),v=top(u)
 L('422521',5,u,v);L('c1854e',2.7,u,v);B('ffe39b',v[0]-2,v[1]-1,4,2)
 }
 L('4e2e29',3.8,top(a),top(b));L('ffbe68',1.6,top(a),top(b));flush()
 }
 function span(i,n,rise){
 const [a,b]=joints[i],[p,q]=joints[i+1]
 for(let [u,v] of [[a,p],[b,q]]){
 L('261924',10,u,v);L('915033',3,u,v)
 }flush()
 for(let j=0;j<n;j++){
 const t=j/n,s=(j+1)/n,l=mix(a,p,t),m=mix(b,q,t),v=mix(a,p,s),w=mix(b,q,s)
 const u=[v[0],v[1]-rise],z=[w[0],w[1]-rise]
 P('76452b',u,z,w,v);flush()
 P(['e4a664','eebb77','d89b58','e3ad71'][j%4],l,m,z,u);flush()
 L('70402b',1,l,m);L('ffe29b',1.1,u,z)
 for(let k=0;k<5;k++){
 const f=r(.9),h=mix(l,u,f),g=mix(m,z,f)
 L(k%2?'ae7446':'ffd289',.46,mix(h,g,r(.4)),mix(h,g,.5+r(.5)))
 }flush()
 }
 }
 P('bc8156',[209,481],[261,492],[245,510],[152,505]);flush()
 span(0,8,3.9);span(1,11,0);span(2,8,4.2);span(3,12,0);L('7a4625',4,[177,298],[224,312]);flush()
 banister(joints[1][0],joints[2][0],2);banister(joints[2][0],joints[3][0],2)
 banister(joints[3][0],joints[4][0],3)
 // The cross-flight turns ninety degrees. Its far stringer recedes up the page.
 const top=[[224,310],[258,299]],foot=[[273,384],[307,373]]
 L('60331c',8,top[0],foot[0]);flush()
 joints.splice(4,2,top,foot)
 span(4,9,4.2)
 P('c38043',...foot,[310,397],[270,388]);flush()
 for(let i=0;i<5;i++)L(i%2?'efb367':'905226',1,mix(foot[0],[270,388],i/5),mix(foot[1],[310,397],i/5))
 flush()
 joints[5]=[[270,388],[310,397]]
 span(5,11,4.1)
 banister(top[1],foot[1],1);banister(joints[5][0],joints[6][0],2)
 // Braced bronze downlight. Light falls on the wall and landing below.
 B('462421',186,205,8,88);B('b06b31',187,205,3,88)
 L('6b361b',5,[191,233],[211,211]);L('ae682c',6,[182,211],[230,211])
 L('efaa54',1,[182,208],[230,208]);L('261a1b',2,[227,211],[227,223]);flush()
 L('fdad54',1.3,[190,238],[214,211]);flush()
 oval('693311',227,224,5,4)
 for(let i=0;i<12;i++){
 const w=5+i*.91
 B(tint('8c3c12','f69022',i/12),227-w,224+i,w*2,1.25);flush()
 }
 for(let j=0;j<26;j++){const t=j/26;oval(tint('803410','f5982c',1-Math.abs(.62-t)*1.4),211+32*t,235-5*Math.sqrt(1-(2*t-1)**2),1,5*Math.sqrt(1-(2*t-1)**2))}
 oval('ffb544',227,236,16,2);oval('fff9cc',227,237,3,2)
 P('6d3733',[458,119],[510,66],[510,510],[265,510]);flush()
 ridge([438,123],[680,-25],-141,369,12,.59)
 ridge([362,316],[635,168],-109,248,13,.65)
 ridge([401,383],[613,273],-66,210,11,.75)
 ridge([45,504],[134,480],-17,77,4,.45)
 ridge([-6,499],[84,480],-15,60,4,.44)
 }
 for(let j=0;j<50;j++){let x=325+r(185);stone(x,500-r((x-320)*.48),r(12),4+Math.floor(r(3)))}flush()
 if(!fold)for(let j=0;j<10;j++)tuft(369+r(131),475+r(23),6+r(9),true)
 }
 else  if(!rain){
 P(c[0],[0,227],[232,119],[478,136],[419,500],[40,500]);flush()
 for(let n=0;n<2200;n++){let x=24+r(390),y=252+r(253);stone(x,y,r(8),1+Math.floor(r(2)))}flush()
 wall([0,227],[232,119],[43,443],[244,239],3)
 wall([232,119],[477,136],[244,239],[407,301],4)
 wall([477,136],[408,460],[407,301],[350,500],5,false)
 wall([132,280],[196,308],[72,465],[151,486],5,false)
 wall([196,308],[342,188],[151,486],[332,333],4,false)
 P(t?c[5]:'df7542',[132,280],[261,171],[342,188],[196,308]);flush()
 for(let j=0;j<160;j++){
 const t=noise(1),[x,y]=mix([134,279],[263,171],t)
 stone(x,y,1+noise(5),3+Math.floor(noise(3)))
 }flush()
 for(const end of [[132,280],[342,188]])for(let i=0;i<65;i++){let p=mix([196,308],end,chip(1));stone(...p,1+chip(5),4+Math.floor(chip(3)))}flush()
 for(let j=0;j<410;j++){let u=r(1),q=mix(mix([132,280],[261,171],u),mix([196,308],[342,188],u),r(1));stone(...q,r(5),4+Math.floor(r(3)))}flush()
 // Keep the original layout stream aligned.
 for(let i=0;i<725;i++)r(1)
 for(let [x,y,h] of [[285,190,8],[264,196,10],[247,215,6],[221,221,12],[208,242,7],[179,255,13],[155,277,7]]){
 tuft(x+9,y-3,h*1.28,true);tuft(x,y,h*1.35,false);tuft(x+17,y+4,h*.52,false)
 }
 for(let j=0;j<70;j++){
 const [x,y]=mix([474,146],[391,438],r(1))
 stone(x,y,r(8)+1,3+Math.floor(r(3)))
 }flush()
 for(let j=0;j<10;j++){let [x,y]=mix([452,165],[383,400],j/10);B('562b21',x,y,6,60);B('be7842',x,y,1,60)}
 for(let j=0;j<5;j++){let [x,y]=mix([382,397],[211,484],j/5);B('412028',x,y,8,63);B('c3763d',x,y,2,61)}flush()
 deck([431,162],[455,165],[344,378],[385,396],39)
 deck([344,378],[385,396],[157,466],[212,490],22)
 deck([157,466],[212,490],[91,462],[121,503],8)
 rail([430,163],[344,378],5,19);rail([344,378],[157,466],3,23);rail([157,466],[108,462],1,21)
 rope([490,153],[457,338],4,40)
 P(t?c[4]:'af492e',[0,402],[109,500],[0,500]);P(t?c[5]:'d96438',[276,500],[500,426],[500,500]);flush()
 for(let j=0;j<53;j++){
 const x=399+r(101),y=500-(x-330)*.32+r(21)
 stone(x,y,6+r(15),3+Math.floor(r(3)))
 }flush()
 for(let j=0;j<400;j++){let x=r(500),y=500-r(1)*Math.max(0,92-x*.94,(x-280)*.32);stone(x,y,2+r(8),3+Math.floor(r(4)))}flush()
 for(let [x,y,h] of [[4,437,14],[16,447,9],[463,466,11],[480,455,17],[493,464,12]])tuft(x,y,h,true)
 }else{
 P(c[0],[0,169],[245,122],[458,128],[500,148],[500,500],[0,500]);flush()
 for(let j=0;j<3;j++){
 const x=[-8,155,338][j],X=[176,289,405][j],end=[87,225,380][j],y=353+j*16
 P('423a42',[X-38,246],[X+40,246],[x+88,500],[x-47,500]);flush()
 for(let n=0;n<380;n++){let t=r(1);stone(X+(x-X)*t+(r(2)-1)*(28+28*t),252+248*t,1+r(6),2+Math.floor(r(3)))}flush()
 for(let n=0;n<180;n++){let t=r(1);B(['74666a','584e58','887772'][n%3],end+(x-end)*t+r(55)-27,y+t*(500-y),r(20),1+r(2))}flush()
 deck([X-32,237],[X+30,237],[end-43,y],[end+43,y],12,true)
 wet(end+[2,4,-1][j],y+[13,7,22][j],[15,14,16][j],[39,24,49][j],[360,175,290][j],[.86,.72,.88][j])
 for(let n=0;n<100;n++){let t=r(1);B(n%6?'b28954':Y,end+(x-end)*t+r(14)-9,y+t*(500-y),r(9),.96)}flush()
 // Narrow broken sky reflections in the runnels below the stairs.
 for(let i=0;i<130;i++){
 const t=dab(1),a=end+(x-end)*t+dab(41)-20,b=y+t*(500-y)
 L(i%4?'716878':'afa09a',.5+dab(.95),[a,b],[a+dab(12),b+.35])
 }
 for(let i=0;i<84;i++){
 const t=dab(1),a=end+(x-end)*t*.72+dab(9)-5,b=y+t*(500-y)
 L(i%7?'dc9957':'ffe4a2',.7+dab(.8),[a,b],[a+dab(7),b+.3])
 }flush()
 }
 wall([0,169],[250,121],[0,307],[206,234],3)
 wall([250,121],[453,126],[206,234],[437,257],2)
 wall([0,169],[249,121],[0,457],[159,246],3)
 for(let [x,X,w] of [[47,267,53],[218,361,49],[407,464,105]]){
 let a=[x,500],b=[X,124],v=[X+27,125],q=[x+w,500]
 wall(b,a,[X-27,252],[x-25,500],2,false)
 wall(v,q,[X+5,266],[x+w-23,500],2,false)
 P(c[4],a,b,v,q);flush()
 for(let j=0;j<42;j++){let t=j/42,l=mix(a,b,t),m=mix(q,v,t)
 const f=mix(l,m,r(.86)),e=[l[0]-r(8),l[1]+r(12)],u=[m[0]+r(6),m[1]-r(12)]
 P(c[3],e,l,f,[l[0]-r(4),l[1]+18]);P(c[5],l,e,f);P(c[3],m,u,f);L(c[6],.83,e,f)
 L(c[1],1,l,[l[0]-5,l[1]+14]);L(c[6],.84,u,m)
 
 for(let n=0;n<7;n++){let z=mix(l,m,r(1));stone(...z,1+r(5),3+Math.floor(r(3)))}}
 flush()
 // Split slate catches cool sky and warm bridge light on separate planes.
 for(let i=0;i<44;i++){
 const t=i/44,l=mix(a,b,t),m=mix(q,v,Math.min(1,t+.024+dab(.058))),d=mix(a,b,t+.022),e=mix(q,v,Math.min(1,t+.043+dab(.058)))
 const f=dab(.55)+.22,p=mix(l,m,f),u=mix(d,e,f*.8),h=mix(l,m,dab(.25))
 const hot=bell(p[0],p[1],155,277,48,60)+bell(p[0],p[1],343,288,55,64)
 P(['393341','484354','565466','686170'][Math.floor(dab(4))],l,d,u,p,h)
 P('262332',p,m,mix(e,m,.73))
 L('858292',.85,l,p)
 L(hot>.22?'855b47':'393646',1.2,d,u)
 for(let n=0;n<5;n++){
 const z=mix(h,p,dab(1)),k=mix(z,u,dab(.63))
 L(n%2?'706d82':'514f60',1.1,k,[k[0]+dab(6),k[1]-.7])
 }
 if(dab(1)<.74)L(hot>.21?'ba8d6c':'b1abb1',1.1,l,mix(l,p,.16+dab(.56)))
 if(i%3===0)stone(...l,2+dab(5),4)
 }flush()
 }
 for(let j=0;j<3;j++){
 const x=[-8,155,338][j],end=[87,225,380][j],y=353+j*16
 for(let m=0;m<74;m++){
 const f=r(1),a=end+(x-end)*f-30+r(14)
 stone(a,y+(500-y)*f,1+r(10)*f,2+Math.floor(r(3)))
 }flush()
 }
 for(let x of [112,185,248,310,333,429]){
 let y=233+x*.073,h=x<210?122:106
 B('241c22',x,y,9,h);B('794126',x,y,4,h);B('b97636',x,y,1,h-7)
 L('392427',6,[x+5,y+33],[x+23,y+3])
 }flush()
 deck([95,136],[130,130],[140,215],[172,204],10,true)
 rail([131,132],[170,206],2,20)
 wet(130,174,8,23,60,.8)
 L('332128',11,[112,239],[451,268]);flush()
 deck([113,203],[112,238],[456,227],[451,267],40)
 for(let j=0;j<20;j++){
 let x=120+j*16,y=207+j*1.17
 L(j%3?'cd9566':'ffce83',1,[x,y],[x-3,y+28])
 L('eac092',.85,[x+1,y+22],[x+10,y+23])
 }flush()
 wet(151,222,25,14,225);wet(348,237,39,13,135,.73)
 rail([114,204],[455,229],6,25);rail([112,238],[452,267],6,21)
 for(let x of [122,245,397]){
 const y=230+(x-115)*.075
 B(I,x-4,y,8,9);B(G,x-3,y+2,6,5);B(Y,x-2,y+3,4,3)
 }flush()
 for(let j=0;j<5;j++){
 const x=118+j*77,y=237+j*6
 L('f7bd66',1.4,[x,y],[x+33,y+3])
 }
 for(let j=0;j<32;j++){
 let x=6+r(260),y=116+r(6)
 L('b3956d',.65,[x,y],[x+8,y+.2])
 }
 // Broken light on wet boards and the projecting brass rail.
 for(let j=0;j<430;j++){
 let x=117+noise(332),y=211+.074*(x-117)+noise(23)
 let hot=bell(x,y,151,220,24,35)+bell(x,y,346,237,55,19)
 L(hot>noise(1)?'ffdb93':'ae8c76',.47+noise(.8),[x,y],[x+noise(5),y+.3])
 }flush()
 if(!t)for(let j=0;j<670;j++){let x=r(530),y=r(520);L(j%5?'766f7d':'b6aea5',.46,[x,y],[x-6,y+21])}flush()
 }
 // One anchor per authored layout. No link to a token number.
 if(t){
 const [x,y]=[[62,173],[130,188],[475,123],[94,177],[94,134],[65,174],[131,190],[91,160]][t.layout]
 const pole='36252a',edge='e5a853'
 for(let i=0;i<14;i++){
 const u=x-18+paint(34),v=y+(x-u)*.22+paint(4)
 const h=3+paint(10)
 for(let j=0;j<7;j++){
 const dx=(j-3)*h*.45,b=v-h*(.45+paint(.75)),w=t.vegetation===1?3.2:1.3
 P([['926628','cd9639','fbc465'],['1d423c','396651','7e965a'],['334449','566e61','788f73']][t.vegetation][j%3],[u-w,v],[u+dx,b],[u+w,v])
 if(t.vegetation===2)B(j%2?'c887a0':'edd8a8',u+dx,b,1.7,2.8)
 }
 }flush()
 L(pole,4,[x,y],[x,y-42]);L(edge,1,[x-1,y],[x-1,y-42]);flush()
 const top=y-41
 if(t.fixture===0){
 P('d44828',[x,top],[x+16,top-2],[x+34,top+4],[x+19,top+5],[x+14,top+11],[x,top+13])
 P('892f27',[x+16,top-2],[x+19,top+5],[x+14,top+11])
 }else if(t.fixture===1){
 B(pole,x-7,top-5,14,17);B('ffac37',x-5,top-3,10,12);B('fff4ba',x-3,top-1,6,8)
 P(pole,[x-11,top-5],[x,top-12],[x+11,top-5])
 }else{
 L(pole,2,[x-19,top],[x+22,top])
 P(edge,[x-21,top],[x-10,top-5],[x-10,top+5])
 P('914732',[x+10,top],[x+23,top-7],[x+23,top+7])
 }flush()
 if(t.weather===2)for(let j=0;j<680;j++){
 const u=paint(520),v=paint(520)
 L(j%4?'737888':'abb1ba',.48,[u,v],[u-6,v+15+paint(12)])
 }
 flush()
 }

 let grain=''
 for(let j=0;j<3;j++){
 let d=''
 for(let m=0;m<540;m++)d+='M'+pt([r(63),r(71)])+'l.48 .2'
 grain+='<path stroke="#'+[Y,c[1],c[4]][j]+'" stroke-width=".21" d="'+d+'"/>'
 }
 return s+'<defs><pattern id="grain" patternUnits="userSpaceOnUse" width="63" height="71">'+grain+'</pattern></defs><rect width="500" height="500" fill="url(#grain)"/></svg>'
}
// Preview codes only. The ordered lists define this study's code space.
const axes={
 layout:['Console','Lobo','Vozinha','Graft','Heart','Hook','Spire','Cowl'],
 geology:['Terra Roxa','Chalk','Shale','Malachite','Ochre','Porphyry'],
 light:['Morning','High sun','Dusk','Moonlight'],
 weather:['Clear','Sea mist','Rain'],
 architecture:['Breakwater','Light station','Net sheds'],
 vegetation:['Salt grass','Aloe','Sea lavender'],
 fixture:['Pennant','Beacon','Wind vane']
}
const rock=[
 ['341e2a','592932','843530','af4530','d35e38','ed8047','ffb469','ffda94','87ac91'],
 ['302039','483346','73515c','987677','be9984','ebc398','ffdfae','fff3d9','683757'],
 ['151522','242031','332d40','423c50','555064','706477','978184','c59c81','f1843f'],
 ['111e2a','172c34','204049','2b5350','417163','739879','bdbc8a','f8dda3','f0ba61'],
 ['271b2b','442332','633742','86452c','b86d2c','d89a44','e9be78','ffe19e','546984'],
 ['1e1726','382336','503044','714051','904958','bf6c65','ed9c78','ffd5a1','a2cfc0']
]
const sky=[
 ['9891a1','d29387','ffbb88','ffdea1','47647a'],
 ['89adc1','acc5c9','e4dcbe','fcf1cd','18476b'],
 ['483656','855370','e37e72','ffa272','34335a'],
 ['11142d','1b2341','302e50','575172','181e38']
]
const keys=Object.keys(axes),limit=keys.reduce((n,k)=>n*axes[k].length,1)
function legal(t){return !(t.light===1&&t.weather===2)}
function encode(t){
 if(!t||Object.keys(t).length!==keys.length||!legal(t))throw Error('invalid combination')
 return keys.reduce((n,k)=>{
 if(!Number.isInteger(t[k])||t[k]<0||t[k]>=axes[k].length)throw Error(k)
 return n*axes[k].length+t[k]},0)
}
function unpack(n){
 if(!Number.isInteger(n)||n<0||n>=limit)throw Error('code')
 const t={}
 for(const k of [...keys].reverse()){t[k]=n%axes[k].length;n=Math.floor(n/axes[k].length)}
 return t
}
function decode(n){
 const t=unpack(n)
 if(!legal(t))throw Error('high sun and rain')
 return t
}
const order=[3132,6,43,9,'Heart','Hook','Spire','Cowl']
function plate(code){
 const t=decode(code),base=recipes.find(o=>o.id===order[t.layout])
 const c=rock[t.geology],s=sky[t.light]
 return render({...base,stone:c.slice(0,8),vein:c[8],sky:s.slice(0,4),sea:s[4],traits:t})
}
function catalogue(){
 const groups=axes.layout.map(()=>[])
 for(let i=0;i<limit;i++){
 if(!legal(unpack(i)))continue
 const t=decode(i)
 groups[t.layout].push(i)
 }
 return groups
}
function draw(seed,count=500){
 let state=seed>>>0
 return catalogue().flatMap(g=>{
 if(!Number.isInteger(count)||count<0||count>g.length)throw Error('count')
 for(let i=g.length-1;i>0;i--){
 state=(Math.imul(state,1664525)+1013904223)>>>0
 const j=Math.floor((i+1)*state/4294967296)
 ;[g[i],g[j]]=[g[j],g[i]]
 }
 return g.slice(0,count)})
}
const examples=axes.layout.flatMap((_,layout)=>[0,1].map(j=>encode({layout,
 geology:[[3,5,1,2,0,4,3,5],[1,3,5,4,2,3,0,1]][j][layout],
 light:[[0,2,2,3,1,3,1,2],[2,1,0,0,3,0,2,3]][j][layout],
 weather:[[1,0,2,1,0,2,0,1],[2,1,1,0,1,2,2,0]][j][layout],
 architecture:(layout+j)%3,vegetation:(layout+2*j)%3,fixture:(layout+j+1)%3})))

// Within each 500-row layout, give each light 125 slots and each weather 166–167.
// Rotate spare slots between layouts. Preserve seeded order within a cell.
function balanced(seed){
 const shuffled=draw(seed,catalogue()[0].length)
 const used=new Map()
 return shuffled.filter(code=>{
 const {layout,light,weather}=decode(code)
 const k=layout*12+light*3+weather
 const cell=layout%2?62:63
 const quota=light===1?[cell,125-cell,0]:[[35,34,56],[34,35,56],[35,35,55]][([0,2,3].indexOf(light)+layout)%3]
 const seen=used.get(k)||0
 used.set(k,seen+1)
 return seen<quota[weather]
 })
}


module.exports={recipes,render,plate,balanced,axes,encode,decode,draw,catalogue,examples,limit}
