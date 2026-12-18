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
 let rand=o.model.seed
 const pick=n=>(rand=(Math.imul(rand,1664525)+1013904223)>>>0,rand/4294967296*n)
 const t=o.traits
 let seed=o.seed^89137
 const paint=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,seed/4294967296*n)
 let state=o.seed+o.model.cut*137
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
 const model=o.model
 const dusk=t.light>=2
 const haze=bell(x,y,195,65,270,53)
 const lx=model.light[0],ly=model.light[1]
 const light=model.state===0||model.style===0?0:1.52*bell(x,y,lx,ly+4,22,19)+.58*bell(x,y,lx,ly+27,51,52)+.85*bell(x,y,lx,ly+59,29,11)
 const shade=clamp((y-175)/235)
 const hot=R>H*1.12&&H>B*1.21&&H>106
 const gain=1-(hot?.09:.26)*shade
 R=R*gain+light*(dusk?120:60)+(229-R)*haze*.18
 H=H*gain+light*(dusk?76:39)+(201-H)*haze*.18
 B=B*gain+light*14+shade*7+shade*6+(184-B)*haze*.18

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
 let project=null;function P(color,...pts){if(project)pts=pts.map(project);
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
 const x=54,y=80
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
 // Rock strata sampled on a ruled wall. Each course follows its own mineral seam.
 function wall(a,b,A,D,k,seam=true){
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/(o.model.fracture?8:17))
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
 if(o.model.trace==='Minerals'&&seam){
 const hue=tint(o.vein,"d3ffe4",.26)
 for(let j=0;j<n;j++){
 const a=cols[j][2],b=cols[j+1][2]
 if(pick(1)<.29)continue
 for(let i=0;i<10;i++){
 const [x,y]=mix(a,b,pick(1)),w=2+pick(4),h=6+pick(33),u=x+pick(5)-2
 P(tint(hue,'131c29',.48),[x-w,y],[x+w,y+1],[u+w*.6,y+h*.78],[u,y+h])
 P(hue,[x-w,y],[x+1,y],[u,y+h],[u-w*.8,y+h*.62])
 L(tint(hue,'fff3c9',.7),.9,[x-w,y],[u-w*.8,y+h*.6])
 }
 }flush()
 }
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
 function oval(col,x,y,w,h,tilt=0){
 const point=t=>[x+w*Math.cos(t),y+h*Math.sin(t)+tilt*Math.cos(t)]
 P(col,...Array.from({length:56},(_,i)=>point(i*Math.PI/28)));flush()
 }
 const {cut,access,state:condition,roof,offset}=o.model
 const {x,y,route,span:w,depth:d,fracture:f,workshop,coast,alt,family:F,turn,light}=o.model
 const h=t.suspended
 function cabin(X,Y,z,open){
 const p=(a,b)=>[X+a*z,Y+b*z]
 const line=(col,W,a,b,u,v)=>L(col,W*z,p(a,b),p(u,v))
 const rect=(col,a,b,u,v)=>B(col,...p(a,b),u*z,v*z)
 P('563431',p(-32,-30),p(30,-37),p(30,-4),p(-32,2))
 P('201b25',p(-24,-27),p(24,-31),p(24,-2),p(-24,1));flush()
 if(!open)for(let i=-22;i<23;i+=12){
 rect('d1aa70',i,-25,10,14);rect(i===2?'4a3940':'99513b',i+2,-23,6,10)
 }else{
 for(let i=-16;i<=16;i+=8)rect('bf7443',i,-13,6,11)
 line('fdbd67',3,-29,-11,28,-13)
 }
 for(let i of [-31,31])line('ac6c3b',4,i,-29,i,4)
 if(roof===1){rect('482f2c',-19,-67,7,29);rect('b85436',-20,-68,9,4)}
 if(roof===2){line('382329',2,10,-25,10,-75);line('462b25',1,-6,-64,24,-64);line('462b25',1,-3,-69,22,-69)}
 const top=roof===2?-33:open?-40:-52
 P(open?'f6ce8b':'833a2d',p(-41,-26),p(-19,top),p(29,top-5),p(43,-34));flush()
 for(let j=0;j<12;j++){
 const a=j/12
 L(open?(j%3?'ecc589':'ab5134'):'be6645',open?5*z:1.6*z,mix(p(-19,top),p(29,top-5),a),mix(p(-41,-26),p(43,-34),a))
 }
 line('553035',3,-41,-26,43,-34);flush()
 }
 hill(t.light===3?'272438':'826570',115,76,420,68)
 hill(t.light===3?'312e41':'554552',84,125,448,107)
 for(let i=0;i<340;i++){
 const X=92+r(430),Y=136-X*.21-r(19)
 stone(X,Y,r(11)+2,2+Math.floor(r(3)))
 }flush()
 const coastSeed=state,grassSeed=surface
 if(coast)for(let i=0;i<5;i++)cabin(210+i*56,98-i*12,.46+i*.026,false)
 else for(let i=0;i<20;i++)tuft(180+i*15,101-i*3,5+r(14),true)
 state=coastSeed;surface=grassSeed
 P(c[6],[0,177],[232,99],[486,67],[512,69],[512,512],[0,512]);flush()
 for(let i=0;i<750;i++){
 const X=r(500),Y=Math.max(78,174-X*.3)+r(165)
 stone(X,Y,r(6),4+Math.floor(r(3)))
 }flush()
 for(let i=0;i<20;i++){const X=r(434);tuft(X,Math.max(84,177-X*.31),3+r(9),true)}
 if(condition!==0)cabin((F===1?183:303)+offset,F===1?140:107,roof===1?1.25:1,workshop)
 else for(let k=0;k<8;k++){const X=243+k*13;B('593727',X,93+r(20),4,22);stone(X,122,10,4)}flush()
 P(c[0],[-5,229],[325,118],[505,142],[505,511],[-5,511]);flush()
 for(let j=0;j<1300;j++){
 const X=r(500),Y=y+r(330)
 stone(X,Y,2+r(8),1+Math.floor(r(3)))
 }flush()
 if(condition===1){
 P('153446',[0,y+67],[500,y+30],[510,510],[-5,510]);flush()
 for(let i=0;i<1700;i++){
 const a=r(500),b=y+67+r(247)
 const glow=Math.abs(a-light[0]+.22*(b-y))<12+r(8)
 B(glow?(i%3?'bc7745':'ffdf82'):['386376','25475c','477277'][i%3],a,b,r(22)+1,.45+r(1.1))
 }flush()
 }
 if(condition===3)for(let i=0;i<260;i++)stone(50+r(360),406+r(106),4+r(14),2+Math.floor(r(4)))
 flush()
 function rock(a,b,A,D,k=4,vein=true){wall(a,b,A,D,k,vein)}
 function slope(a,b,A,D){
 P(c[5],a,b,D,A);flush()
 for(let i=0;i<460;i++){
 const u=r(1),v=r(1)
 stone(...mix(mix(a,b,u),mix(A,D,u),v),1+r(f?9:6),4+Math.floor(r(3)))
 }flush()
 }
 const style=o.model.style
 function vault(X,Y,R,H){
 const arc=(j,r)=>[X-r*Math.cos(j*Math.PI/13),Y-r*Math.sin(j*Math.PI/13)]
 B('211e2b',X-R,Y-1,2*R,H+1);oval('211e2b',X,Y,R,R)
 for(let j=0;j<13;j++){
 const a=arc(j,R),b=arc(j+1,R),c=arc(j+1,R+9),d=arc(j,R+9)
 P(['dab181','bd8866','f1d4a1','b8825a'][j%4],a,b,c,d);flush()
 L('593333',1,a,d);L('ffdd9b',1,d,c)
 }
 for(let x of [X-R-9,X+R])for(let j=0;j<5;j++){
 B(j%2?'b57c55':'e1ba85',x,Y+j*H/5,9,H/5-.7)
 }
 for(let j=0;j<7;j++)B(j%2?'744335':'47303a',X-R+5+j*(2*R-10)/7,Y, (2*R-10)/7-1,H)
 B('251d27',X-12,Y+3,24,H-3)
 if(condition!==0){
 for(let j=0;j<3;j++)B('fdad52',X-9+j*7,Y+7,5,11)
 L('b67d43',1,[X,Y-R],[X,Y-9]);oval('ffcd68',X,Y-8,5,3)
 }
 B('d2a06d',X-R-11,Y+H,2*R+22,4);flush()
 }
 function stoneFlight(a,b,u,v){
 const n=Math.max(3,Math.ceil(Math.hypot(a[0]-u[0],a[1]-u[1])/14))
 for(const [p,q] of [[a,u],[b,v]]){
 for(let k=0;k<n;k+=5){const [X,Y]=mix(p,q,k/n);for(let j=0;Y+36+j*16<525;j++){B(j%2?"533434":"603937",X-7,Y+36+j*16,14,15.5);B("99624a",X-7,Y+36+j*16,3,15.5)}B("3c2933",X-10,Y+35,20,6)}flush()
 const down=([x,y])=>[x,y+40]
 P('493238',p,q,down(q),down(p));flush()
 for(let j=0;j<n;j++){
 const A=mix(p,q,j/n),B=mix(p,q,(j+1)/n)
 P(j%2?'865244':'734342',A,B,down(B),down(A));flush()
 L('422834',1,A,down(A))
 }
 }
 for(let j=0;j<n;j++){
 const A=mix(a,u,j/n),B=mix(b,v,j/n),C=mix(a,u,(j+1)/n),D=mix(b,v,(j+1)/n)
 const lift=([x,y])=>[x,y-Math.max(0,Math.min(6,(C[1]-A[1])*.45))]
 const E=lift(C),G=lift(D)
 P('885242',C,D,G,E);flush()
 P(['ddbb8f','efcfa1','cda97f'][j%3],A,B,G,E);flush()
 L('764a36',1,A,B);L('fff0be',1.6,E,G)
 L('ab855f',.8,mix(A,B,j%2?.32:.67),mix(E,G,j%2?.32:.67))
 }
 flush()
 }
 function shelter(a,b,u,v){
 const rise=([x,y])=>[x,y-52]
 for(const [p,q] of [[a,u],[b,v]])for(let j=0;j<=3;j++){
 const A=mix(p,q,j/3);L('43242b',5,A,rise(A));L('c68a53',1.4,A,rise(A))
 }
 const A=rise(a),B=rise(b),C=rise(u),D=rise(v)
 P('622f2c',A,B,D,C);flush()
 for(let j=0;j<28;j++)L(j%4?'ae4731':'e59354',3,mix(A,C,j/28),mix(B,D,j/28))
 L('ffc17a',3,A,C);L('542731',4,B,D);flush()
 }
 function flight(a,b,u,v,stairs,side,span=false){
 if((style===1||style===3)&&!span){stoneFlight(a,b,u,v);return}
 const n=Math.ceil(Math.hypot(a[0]-u[0],a[1]-u[1])/(stairs?10:8))
 if(!span)for(let j=0;j<n;j+=5)for(let [X,Y] of [mix(a,u,j/n),mix(b,v,j/n)]){
 const end=Math.max(Y+18,520-(X-120)*.22)
 B('271d25',X-4,Y,8,end-Y);B('8d5231',X-4,Y,2,end-Y)
 L('52342b',4,[X,Y+26],[X+17,Y+2])
 }
 for(let [p,q] of [[a,u],[b,v]]){L('351e20',10,p,q);L('955936',3,p,q)}
 flush()
 if(!stairs)deck(a,b,u,v,n,false)
 else for(let k=0;k<n;k++){
 const q=mix(a,u,k/n),e=mix(b,v,k/n),z=mix(a,u,(k+1)/n),j=mix(b,v,(k+1)/n)
 const H=Math.min(4,.42*(z[1]-q[1])),l=[z[0],z[1]-H],m=[j[0],j[1]-H]
 P('713622',l,m,j,z);flush()
 P(['d18c48','de9d5b','f4bb72'][k%3],q,e,m,l);flush()
 L('5a3427',.8,q,e);L('ffda86',1.1,l,m)
 for(let i=0;i<6;i++){let g=noise(1),b=mix(q,l,g),c=mix(e,m,g);L(i%2?'a46e38':'f8c98a',.49,b,mix(b,c,noise(1)))}
 flush()
 }
 if(side&1)rail(a,u,Math.ceil(n/6),20)
 if(side&2)rail(b,v,Math.ceil(n/6),20)
 }
 function bridge(a,b,W){
 const l=[a[0]-11,a[1]+W],m=[b[0]-12,b[1]+W]
 flight(a,l,b,m,false,3,true)
 for(const [p,q] of [[a,b],[l,m]]){
 let prev=p
 for(let i=1;i<=24;i++){
 let pt=mix(p,q,i/24)
 pt[1]-=40-31*Math.sin(Math.PI*i/24)
 L(I,1.7,i===1?[p[0],p[1]-40]:prev,pt)
 if(i%3===0)L('7d4824',1.6,pt,mix(p,q,i/24))
 prev=pt
 }
 for(const [X,Y] of [p,q]){B('553629',X-3,Y-44,6,46);B('e1ac6b',X-2,Y-44,2,46)}
 }flush()
 }
 function lamp(X,Y){
 B('472a25',X-21,Y-22,4,46);L('edaa4c',1.4,[X-20,Y+20],[X-20,Y-21])
 L('7a4428',4,[X-26,Y-20],[X+3,Y-20]);L(I,1.6,[X,Y-19],[X,Y]);flush()
 oval('ffed9b',X,Y,4,6)
 P('be6b2a',[X-13,Y],[X-4,Y-10],[X+4,Y-10],[X+13,Y]);flush()
 oval('ffd881',X,Y,13,1.3)
 }
 // Independent access variants. Preserve both ends of every adjoining span.
 if(style===1&&F===1){route.splice(1,route.length-2)}else if(access===1){
 const mid=route.length-2
 const dx=[-58,-86,53,42][F]
 route[mid]=route[mid].map(([X,Y])=>[X+dx,Y])
 }else if(access===2){
 const last=route.pop(),prev=route.at(-1)
 const mid=prev.map((p,i)=>mix(p,last[i],.46))
 const dx=[-55,65,-72,-62][F]
 route.push(mid.map(([X,Y])=>[X+dx,Y]),last)
 }
 if(F===0){
 const X=302+29*w+offset,T=215+alt*22+cut*29
 rock([0,218],[263,119],[2,510],[215,y+60])
 rock([263,119],[479,148],[215,y+60],[460,y+91])
 rope([0,211],[262,114],7,18);rope([262,114],[479,141],6,17)
 const lip=[87-24*w+offset,T],near=[156+cut*17-22*w,T+36],end=[X,182]
 rock(lip,near,[34,491],[134,509],5,false)
 rock(near,end,[134,509],[X-43,370],4)
 slope(lip,near,[X-96,161],end)
 for(let i=0;i<8;i++)tuft(...mix([144,T],[X-48,177],r(1)),4+r(11),true)


 }else if(F===1){
 const l=x-47-35*w-cut*23
 rock([0,218],[l,126],[0,492],[l-16,y+54],5)
 rock([l,126],[439,122],[l-16,y+54],[442,y+47],4,false)
 rope([0,209],[l,119],7,19)
 for(let X of [x-48,x+47])B('64412d',X,77,6,50)
 oval('ffe2a6',x,70,71,44,-24)
 for(let j=0;j<42;j++)oval(tint(alt?'6f8ac2':'f8d592',alt?'1d2545':'875334',j/42),x-j*.52,70-j*.32,69-1.63*j,42-j,-23+j*.54)
 for(let j=0;j<20;j++){const a=j*Math.PI/10;L('ad8e74',.65,[x-20,56],[x+68*Math.cos(a),70+41*Math.sin(a)-23*Math.cos(a)])}flush()


 }else if(F===2){
 rock([0,220],[293,116],[0,495],[263,y+91])
 rock([293,116],[510,118],[263,y+91],[520,y+122],4,false)
 rope([0,214],[292,111],8,19)
 for(let j=0;j<3;j++){
 const X=311+j*(62+cut*5),U=48+j*(149+cut*12)+(alt?22:0)+offset,W=49+cut*8-23*w
 rock([X,118],[U,521],[X-45,y+65],[U-35,527],5)
 slope([X,118],[X+W*.51,118],[U,520],[U+W,520])
 }

 const Y=211+h*89


 }else{
 const X=turn+10+w*29+cut*21
 rock([X-63,109],[350,82],[X-99,318],[310,251])
 rock([350,82],[510,107],[310,251],[511,264],3,false)
 rock([X-63,109],[X,149],[X-99,318],[X-36,393],2,false)
 rock([-9,230],[X,149],[-5,509],[X-36,393],4)
 rope([321,84],[472,94],4,19)


 }
{
 // Landing and first flight share the same edge.
 const X=[349, x, 150, 349][F]+Math.round(offset*.38)
 const Y=[242,y,252,205][F]+cut*4
 const W=style===0?44:style===3?62:75
 const angle=(F===2?-.31:.27)*(1+cut*.14)
 const plane=([a,b])=>[X+(a-X)*.91,b+(a-X)*angle]
 project=plane
 const lampX=X+(style===2?-5:style===1?-8:5)
 ;[light[0],light[1]]=plane([lampX,Y-51])
 function box(c,u,v,w,h){B(c,X+u,Y+v,w,h)}
 function seg(c,w,u,v,a,b){L(c,w,[X+u,Y+v],[X+a,Y+b])}
 const active=condition!==0&&style!==0
 const wall=['685040','473741','30434a','443039'][style]
 const trim=['ab6543','abc3ac','c76340','dcaa61'][style]
 const pt=(u,v)=>[X+u,Y+v]
 for(const k of [-1,1]){
 const a=k*(W-9)
 for(let j=0;j<13;j++){
 const b=j*23+12,w=18+r(12)
 P(c[1],pt(a-w,b),pt(a+w,b-3),pt(a+w+4,b+25),pt(a-w-3,b+25))
 P(c[2],pt(a-w,b),pt(a-6,b+3),pt(a+r(9),b+23),pt(a-w-3,b+25))
 }
 }
 flush()
 box('151320',-W,-81,2*W,82);flush()
 for(let u=-W+14;u<W-14;u+=4)for(let v=-78;v<-9;v+=4)
 box(v%12===-2?'352732':wall,u,v,4.2,4.2)
 flush()
 P('905537',pt(-W,0),pt(-W+14,-10),pt(W-14,-10),pt(W,0))
 for(let j=-W;j<W;j+=10)seg('49292a',1,j,0,j*.81,-10)
 flush()
 if(style===0){
 box('1c1b27',-25,-67,50,58)
 for(let k=0;k<7;k++)box(k%2?'634034':'724836',-23+7*k,-65,6,56)
 for(let v of [-56,-23])box('33232a',-23,v,47,4)
 oval('ddb06a',X,Y-41,10,10);oval('1a1d25',X,Y-41,7,7)
 }else{
 const right=style===2
 const a=right?-W+18:W-56
 for(let j=0;j<10;j++)for(let k=0;k<15;k++)box(j%2?'241c27':'201825',a+j*3.8,-71+k*4.12,3.95,4.3)
 flush()
 box(trim,a-3,-73,44,3)
 for(let k=0;k<3;k++)box(active?'f6be67':'544446',a+4+k*11,-63,8,16)
 const base=right?a+43:-W+18
 const len=W*2-81
 if(style===1||style===3){
 box('241f28',base,-70,len,47)
 for(let j=0;j<3;j++){
 for(let i=0;i<len-5;i+=5){
 const h=6+(j*5+i+cut)%7
 box(['b97847','a74f34','dbc795','568585','dba14f'][(i/5+cut+j)%5],base+i+2,-55+j*14-h,4,h)
 }
 box('b58252',base,-55+j*14,len,2)
 }
 }else{
 seg('ebc27b',1,base,-69,base+len,-64)
 for(let i=0;i<4;i++){
 box(i%2?'d8ae79':'f4daac',base+i*16,-67+i,14,21)
 box('79402f',base+3+i*16,-62+i,8,6)
 box('44282b',base+2+i*16,-70+i,2,5)
 }
 }
 for(let u of [base,base+len-5])box('2d2026',u,-25,5,22)
 box('4a2625',base-3,-29,len+6,7);box('e3a15d',base-3,-30,len+6,3)
 if(style===2){
 box('28212a',base+12,-43,39,13);box('c78648',base+15,-40,32,4)
 oval('d39b4e',X+base+12,Y-36,8,8);oval('44282b',X+base+12,Y-36,5,5)
 }
 }
 flush()
 // Fractured section. Successive contours share vertices along the sill.

 const edgeRock=[[-W-2,1],[-W-3,-25],[-W+1,-56],[-W+8,-76],[-W+26,-87],[-13,-91],[10,-91],[W-22,-85],[W-6,-77],[W,-51],[W+1,-19],[W+4,2]]
 const rim=edgeRock.map(([u,v],j)=>pt(u+r(9)-4,v-(j===0||j===11?0:r(14)+cut*2+Math.sin(j*.55+cut)*7)))
 const inner=edgeRock.map(([u,v])=>pt(u*.84+5,v*.81-9))
 const crown=rim.map(([u,v],j)=>[u+(u-X)*(.13+r(.14)),v-(j===0||j===11?0:5+r(13))])
 const cap=crown.map(([u,v],j)=>[u+(u-X)*.19+6,v-(j===0||j===11?0:6+r(17))])
 function band(a,b,base){
 for(let j=0;j<a.length-1;j++){
 const A=a[j],D=a[j+1],C=b[j+1],E=b[j],M=mix(mix(A,D,r(.6)+.2),mix(E,C,.6),.32+r(.46))
 const k=Math.max(0,Math.min(5,base+(j<3?-1:j>7?0:1)+Math.floor(r(2))))
 P(c[k],A,M,D);P(c[Math.max(0,k-1)],A,E,M);P(c[k+1],E,C,M);P(c[k],M,C,D)
 for(let i=0;i<22;i++){
 const t=r(1),p=mix(mix(A,D,t),mix(E,C,t),r(1))
 L(c[i%3?k:k+1],.4+r(.7),p,mix(p,D,.1+r(.25)))
 }
 L(c[Math.max(0,k-2)],1.3,A,E)
 L(c[k+2],.85,E,mix(E,C,.74))
 }
 flush()
 }
 flush()
 band(inner,rim,0);band(rim,crown,2);band(crown,cap,4)
 for(let j=2;j<9;j++){
 const [u,v]=cap[j]
 for(let q=0;q<6;q++)stone(u+r(20)-10,v+r(4),2+r(6),4+Math.floor(r(3)))
 if(j%3===0)tuft(u,v,8,true)
 }
 flush()
 // Recess returns around a corner. Project it in the same plane as the landing.
 if(active){
 const side=style===2?1:-1
 const A=(u,v)=>pt(side*(W-18+u),v+u*.36)
 P('1a1925',A(0,-73),A(39,-73),A(39,0),A(0,0));flush()
 for(let j=0;j<5;j++){
 const u=j*8
 P(j%2?'593932':'45302d',A(u,-64),A(u+7,-64),A(u+7,-10),A(u,-10))
 }
 for(const k of [-57,-38,-19]){
 L('c08044',3,A(0,k),A(37,k))
 for(let j=0;j<5;j++){
 const u=j*6+2
 L(['a96938','d7b079','846044','49747a','b14826'][j],4,A(u,k-2),A(u,k-6-r(7)))
 }
 }
 P(c[1],A(34,-77),A(55,-61),A(50,-21),A(43,7),A(34,0))
 P(c[3],A(34,-77),A(52,-71),A(55,-61),A(43,-30))
 P(c[4],A(-5,-76),A(4,-90),A(48,-83),A(55,-61),A(37,-70))
 L('ffca78',1.2,A(0,-70),A(37,-68))
 P('74422b',A(-3,-9),A(35,-9),A(43,3),A(-4,3))
 for(let j=1;j<39;j+=6)L('cc9055',1.4,A(j,-8),A(j+3,2))
 flush()
 }
 if(style===3){
 for(let j=0;j<12;j++){
 const u=-47+j*8
 P(j%2?'a7412e':'dfbe85',pt(u,-76),pt(u+8,-76),pt(u+4,-65),pt(u-4,-65))
 box(j%2?'792f26':'ac865a',u-4,-65,8,4)
 }
 }
 flush()
 if(active){
 const u=lampX-X
 seg('291d26',2,u,-86,u,-52)
 P('9e4624',pt(u-10,-52),pt(u-3,-59),pt(u+3,-59),pt(u+10,-52))
 flush();oval('fff3a6',lampX,Y-51,10,2);oval('fffad9',lampX,Y-50,3,4)
 for(let i=0;i<31;i++)box(i%2?'ffd67a':'ce975b',u+r(43)-21,r(40)-48,.8,.8)
 flush()
 }
 for(let j=0;j<6;j++){
 const y0=Y+j*4
 P(j%2?'bc7c4e':'d6995d',[X-W-9,y0],[X+W+9,y0],[X+W+10,y0+4],[X-W-10,y0+4])
 if(active)for(let k=-40;k<40;k+=4)box('ad6533',lampX-X+k,y0-Y,4.1,3.4)
 if(active)for(let i=0;i<14;i++){
 const xx=lampX+r(50)-25
 L(i%3?'d18b48':'ffce78',.8,[xx,y0+r(3)],[xx+r(8),y0+2])
 }
 L('523126',.9,[X-W-9,y0],[X+W+9,y0])
 }
 flush()
 project=null;flush()
 // Pool extends from the foot of the cut towards the near bank.
 if(condition===1){
 const y0=Y+68+cut*6
 const center=F===2?130:F===0?285:249
 const half=F===2?46:87
 const shore=(v,k)=>center-74*v+k*(half+v*69-30*Math.max(0,1-12*v)+5*Math.sin(v*30+k)+3*Math.cos(v*73))
 const water=(v,k)=>[shore(v,k),y0+v*(522-y0)]
 for(let j=0;j<65;j++){
 const a=j/65,b=(j+1)/65
 P(tint('143441','308497',a*.8),water(a,-1),water(a,1),water(b,1),water(b,-1))
 }
 flush()
 for(let j=0;j<1600;j++){
 const v=r(1),a=shore(v,-1),b=shore(v,1),x0=a+r(b-a),y1=y0+v*(522-y0)
 const glint=active&&Math.abs(x0-lampX+v*67+(F===2?10:48))<(5+r(15)+v*13)
 const col=glint?(j%4?'dc8543':'ffdd8c'):['19405a','438d91','6ab6b0','19364a','152336'][j%5]
 L(col,.4+r(1.5),[x0,y1],[Math.min(b,x0+2+r(19)),y1+r(1)])
 }
 flush()
 for(let j=0;j<170;j++){
 const u=r(132)-66
 stone(center+u,y0-r(7)+3*Math.sin(u*.12),1+r(6),1+Math.floor(r(3)))
 }
 for(const k of [-1,1])for(let j=0;j<72;j++){
 const v=r(1),[u,h]=water(v,k)
 stone(u+k*r(13),h,1+r(9),1+Math.floor(r(3)))
 if(j%3===0)L('8ebdb1',.9,[u,h+2],[u-k*8,h+2])
 }
 flush()
 }
 const door=X+(style===0?0:style===2?-W+37:W-37)
 const entry=[[door-21,Y+22],[door+21,Y+22]].map(plane)
 const end=[[F===2?77:115,520],[F===2?141:181,520]]
 const bend=[[X-(F===2?46:96),Y+105],[X-(F===2?2:46),Y+105]]
 route.splice(0,route.length,entry,...(style===2||F===3||cut===2?[bend]:[]),end)
 for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[p,q]=route[i]
 flight(a,b,p,q,true,i===1?1:2)
 if(style===1||style===3)rail(a,p,5,17)
 }
 // Anchor equipment in the landing plane and plants in the stair edges.
 const {trace}=o.model
 const timber=(a,b,w)=>{L('281d24',w+3,a,b);L('8c452b',w,a,b);L('e4a55b',1.5,[a[0]-2,a[1]],[b[0]-2,b[1]])}
 const at=(u,h)=>plane([X+u,Y+h])
 const sign=style===2?1:-1
 const dock=(u,h)=>at(sign*(W-9+u),h+16)
 if(trace==='Hoist'){
 const foot=dock(0,0),head=dock(0,-92),jib=dock(54,-92)
 timber(foot,head,8);timber(dock(0,-51),dock(39,-92),5)
 timber(dock(-10,-92),dock(61,-92),7);flush()
 for(let p of [head,jib,dock(0,-21)]){
 oval('281925',...p,9,9);oval('b3663e',...p,6.5,6.5);oval('f9d08a',...p,2,2)
 }
 const [u,v]=jib
 L('261b24',3,dock(0,-21),head);L('f0bb6c',1,head,jib)
 L('261b24',3,jib,[u,v+58]);L('f5ca86',1,jib,[u,v+58])
 L('2b2021',2,[u,v+58],[u-13,v+72]);L('2b2021',2,[u,v+58],[u+13,v+72])
 flush()
 B('33202a',u-15,v+71,30,23)
 for(let j=0;j<4;j++)B(j%2?'ab5b32':'79442e',u-13+j*7,v+72,6,20)
 flush()
 for(let h of [73,90])L('df9b51',3,[u-14,v+h],[u+14,v+h])
 L('f0bd77',2,[u-13,v+73],[u+13,v+90]);flush()
 }
 if(trace==='Laundry'){
 const a=at(-W-2,10),b=at(W+2,10)
 const line=t=>{let [u,v]=mix(a,b,t);return [u,v-85+41*t*(1-t)]}
 timber(a,line(0),4);timber(b,line(1),4)
 for(let j=0;j<20;j++)L('352332',2,line(j/20),line((j+1)/20))
 flush()
 for(let j=0;j<5;j++){
 const t=.08+j*.17,A=line(t),B=line(t+.124),h=j%2?16:27
 const hem=([x,y])=>[x-8,y+h]
 P(['f6e2ae','236963','c43820','f5e6bd','303456'][j],A,B,hem(B),hem(A))
 P('905e4d',A,hem(A),hem(mix(A,B,.2)))
 L('ffe6ab',1.6,hem(A),hem(B));L('38212b',2,A,[A[0],A[1]+5])
 }
 flush()
 }
 if(trace==='Rockfall'){
 timber(at(-42,-55),at(25,12),7);timber(at(-2,-14),at(43,-39),5);flush()
 for(let j=0;j<110;j++){
 const u=pick(117)-58,h=pick(25)-Math.max(0,52-Math.abs(u+17)*1.1)
 stone(...at(u,h),3+pick(14),2+Math.floor(pick(4)))
 if(j%12===0)flush()
 }
 for(let j=0;j<56;j++){
 const t=pick(.54)
 stone(...mix(mix(entry[0],route[1][0],t),mix(entry[1],route[1][1],t),pick(1)),1+pick(8)*(1-t),3+Math.floor(pick(3)))
 }flush()
 }
 if(trace==='Overgrowth'){
 function vine([x0,y0],len){
 let p=[x0,y0]
 for(let j=0;j<len;j++){
 const q=[p[0]+pick(6)-3,p[1]+4]
 L('223d34',1.8,p,q)
 const d=j%2?1:-1,z=4+pick(8)
 const tip=[q[0]+d*z,q[1]+z*.85]
 P(j%3?'426447':'789055',p,[q[0]+d*z*.75,q[1]-3],tip,q)
 P(j%3?'233e34':'435737',q,tip,[p[0]+d*3,p[1]+10])
 L('9da95a',.65,p,tip);p=q
 }flush()
 }
 for(let i=1;i<route.length;i++)for(let k=0;k<2;k++)for(let j=0;j<14;j++){
 const q=mix(route[i-1][k],route[i][k],pick(1))
 tuft(...q,7+pick(12),true);vine(q,3+Math.floor(pick(7)))
 }
 for(let j=0;j<14;j++)vine(at((j%2?1:-1)*(W-12+pick(22)),-87),6+Math.floor(pick(15)))
 }
}
 if(F!==2){
 const u=(F===3?252+37*w:F===1?232+60*w:321+65*w)+cut*15-17
 const start=(F===3?470:451)+offset
 rock([start,143],[510,114],[u,514],[523,510],5,false)
 slope([start,143],[529,126],[u,512],[535,516])
 for(let k=0;k<3;k++){
 const X=u+23+k*42,Y=244+k*84,M=471+k*26
 rock([M,Y],[525,Y-59],[X,514],[537,517],5-k%2,false)
 slope([M,Y],[540,Y-44],[M+25,Y+6],[540,Y-29])
 }
 for(let i=0;i<12;i++)tuft(424+r(76),476+r(30),6+r(10),true)
 }

 // One anchor per authored layout. No link to a token number.
 if(t){
 const [x,y]=[67,174]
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

 const [ox,oy,width]=[[0,0,500],[28,48,447],[58,80,410]][o.model.crop]
 s=s.replace('0 0 500 500',[ox,oy,width,width].join(' '))
 if(o.model.bank)s=s.replace('><path','><g transform="translate(500 0) scale(-1 1)"><path')+'</g>'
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
const struct={span:['Close','Open'],depth:['Shelf','Deep'],route:['Direct','Suspended'],fracture:['Ledges','Splintered'],workshop:['Print house','Open canopy'],coast:['Headland','Village']}
const controls=Object.keys(struct)
function valid(n){try{decode(n);return true}catch{return false}}
function code24(t,s){
 if(Object.keys(s).length!==controls.length)throw Error('structure')
 return controls.reduce((n,k)=>{if(![0,1].includes(s[k]))throw Error(k);return 2*n+s[k]},encode(t))
}
function read24(n){
 if(!Number.isSafeInteger(n)||n<0)throw Error('code')
 const s={}
 for(const k of [...controls].reverse()){s[k]=n%2;n=Math.floor(n/2)}
 return {t:decode(n),s}
}
function plan(t,s){
 const {span:w,depth:d,route:b}=s
 const family=t.layout%4,alt=t.layout>=4
 const y=215+63*d+(alt?12:0),x=320+(alt?-33:0),turn=171+48*b
 // Each stair flight is defined by two shared edges. Neighbouring flights use the same join.
 const edge=(X,Y,W=44,K=6)=>[[X,Y],[X+W,Y+K]]
 let route,light
 if(family===0){
 const a=342+35*w
 route=[edge(a,136,33),edge(a-24,y-26,38),edge(a-26-26*b,356,46),edge(218-52*b,413,57),edge(92-36*b,521,67)]
 light=[a-44,y-66]
 }else if(family===1){
 route=[edge(x-18,y-9,37),edge(x-73-36*b,y+79,47),edge(158+41*b,522,69)]
 light=[x-34,y-58]
 }else if(family===2){
 const h=211+b*89
 route=[edge(36,200,30),edge(84,h+33,40),edge(144+39*w,y+146,49),edge(161+27*w,520,55)]
 light=[69,h-19]
 }else{
 route=[edge(394,110,39),edge(311-36*b,169,42),edge(283-42*b,y-8),edge(turn-44,y+32),edge(turn+43,y+115),edge(134+44*b,521,59)]
 light=[turn-18,y-34]
 }
 return {...s,route,light,family,alt,x,y,turn}
}
function variation(n){const v=base(n);return {...v,...require('./history.cjs')(n,v)}}
function base(n){
 let z=(n^262626)>>>0
 function pick(k){z=(Math.imul(z^(z>>>16),2246822507)+3266489909)>>>0;return (z>>>8)%k}
 return {style:((Math.imul(n,2654435761)>>>16)%4),cut:pick(4),access:pick(3),state:pick(4),roof:pick(3),bank:pick(2),crop:pick(3),offset:pick(55)-27}
}
function plate(n){
 const {t,s}=read24(n),base=recipes.find(o=>o.id===order[t.layout]),c=rock[t.geology],skyline=sky[t.light]
 return render({...base,stone:c.slice(0,8),vein:c[8],sky:skyline.slice(0,4),sea:skyline[4],sun:54,traits:{...t,suspended:s.route},model:{...plan(t,s),...variation(n)}})
}
const examples=Array.from({length:8},(_,layout)=>[0,1].map(v=>code24({layout,geology:[0,1,2,5,3,2,1,2][layout],light:[2,1,2,2,0,2,1,3][layout],weather:[0,0,2,0,1,0,0,0][layout],architecture:layout%3,vegetation:layout%3,fixture:layout%3},Object.fromEntries(controls.map(k=>[k,v]))))).flat()

function draw24(seed){
 const baseline=require('../press23/lab.cjs').balanced(seed)
 return baseline.map((n,i)=>n*64+((i%500)*37+Math.floor(i/500)*13)%64)
}


module.exports={variation,axes,plate,encode,decode,valid,examples,struct,plan,code24,read24,draw24}
