const recipes=[
 {id:3132,form:'return',seed:3132,sky:['bd7785','f99681','ffbe84','ffe098'],sea:'394c67',sun:48,stone:['341e2a','592932','843530','af4530','d35e38','ed8047','ffb469','ffda94'],vein:'87ac91'},
 {id:43,form:'comb',seed:43,sky:['232434','38384c','555469','918498'],sea:'28364d',sun:445,stone:['151522','242031','332d40','423c50','555064','706477','978184','c59c81'],vein:'f1843f'}
]
function render(o){
 let state=o.seed
 const r=n=>(state=(Math.imul(state,1664525)+1013904223)>>>0,state/4294967296*n)
 const rain=o.form==='comb',c=o.stone,I='201a25',G='ffb34f',Y='ffe3a1'
 const round=Math.round,pt=a=>a.map(x=>round(x*10)/10).join(' '),mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t)
 const bins=new Map()
 let s='<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 500 500">'
 function add(color,d){bins.set(color,(bins.get(color)||'')+d)}
 function flush(){for(const [color,d] of bins)s+='<path fill="#'+color+'" d="'+d+'"/>';bins.clear()}
 function P(color,...pts){add(color,'M'+pts.map(pt).join('L')+'Z')}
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
 // atmosphere
 for(let j=0;j<4;j++)B(o.sky[j],0,16*j,500,21)
 flush()
 for(let j=0;j<55;j++){
 let x=r(510)-10,y=r(51),k=o.sky[Math.min(3,Math.floor(y/16)+1)]
 for(let m=0;m<8;m++){P(k,[x,y],[x+7,y-2-r(5)],[x+16,y+1],[x+4,y+3]);x+=9;y+=r(4)-2}flush()
 }
 B(o.sea,0,59,500,150);flush()
 for(let j=0;j<770;j++)B(r(2)>1?'4b5970':'747583',r(500),60+r(100),2+r(23),.8)
 flush();water(o.sun,59,54,82,350)
 function hill(color,x,y,w,h){let points=[];for(let i=0;i<=40;i++)points.push([x+i*w/40,y-h*i/40-r(6)]);P(color,...points,[x+w,y+4],[x,y+4]);flush()}
 if(!rain){
 hill('8c6570',120,66,350,34);hill('5c4652',90,105,430,81)
 for(let j=0;j<270;j++){let x=r(415)+100,y=110-(x-100)*.21-r(12);stone(x,y,r(13)+2,1+Math.floor(r(4)))}flush()
 for(let [x,y,w] of [[219,71,21],[253,60,37],[306,66,25],[338,54,34],[395,39,26],[443,28,41]]){
 B('f8bd81',x,y-w*.5,w,w*.58);B('845153',x+w*.68,y-w*.5,w*.4,w*.58);P('91392b',[x-4,y-w*.45],[x+w*.4,y-w*.67],[x+w*.84,y-w*.69],[x+w*1.2,y-w*.48]);B(I,x+w*.4,y-6,4,7);B(I,x+3,y-w*.35,3,3);flush()}
 for(let x of [300,308,318,378,387]){let y=128-x*.23;P('233437',[x-4,y],[x,y-40],[x+4,y]);flush()}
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
 if(!rain){
 for(let j=0;j<330;j++){let x=r(500),y=Math.max(83,164-x*.29)-r(14);stone(x,y,1+r(6),3);B(['35443e','565334','977437','d39941'][j%4],x,y,3,4)}flush()
 for(let x of [392,464]){B('572e24',x,44,5,80);B('c47339',x,45,2,79)}
 L('522b22',6,[382,49],[475,43]);L('dc8d44',2,[382,47],[475,41]);flush()
 P('fff0bf',[400,55],[424,62],[456,51],[453,111],[399,104]);flush()
 L('cf8e5a',2,[400,56],[405,100]);L('cf8e5a',1,[453,55],[448,109]);flush()
 rope([0,207],[230,116],7,21);rope([230,116],[382,120],4,16)
 }else{
 B('514039',0,27,284,91);flush()
 for(let j=0;j<155;j++)B(['614a40','433839','785748'][j%3],r(280),35+r(75),r(13),r(6));flush()
 P('211c28',[0,5],[280,49],[296,58],[0,30]);flush()
 for(let i=0;i<44;i++)L(i%2?'855143':'594144',4,[i*6,-8+i*1.3],[i*6+26,23+i*.81]);flush()
 B(I,36,42,36,71);B(I,82,39,65,61);flush()
 for(let i=0;i<6;i++)for(let j=0;j<4;j++)B([Y,G,'df762a'][Math.floor(r(3))],88+i*9,46+j*12,7,10)
 for(let i=0;i<5;i++){let x=174+i*19;B('d4bc96',x,59,17,35);P(i%2?'a05238':'354153',[x,62],[x+16,59],[x+16,76],[x+2,91])}
 flush();water(114,98,28,60,130);rope([0,139],[171,113],4,24);rope([153,113],[495,132],7,20)
 }
 // Rock strata sampled on a ruled wall. Each course follows its own mineral seam.
 function wall(a,b,A,D,k,seam=true){
 const n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/11)
 const rows=[0,.067,.16,.205,.45,.74,1]
 const cols=Array.from({length:n+1},(_,j)=>rows.map((v,m)=>{
 const t=j/n,q=mix(mix(a,b,t),mix(A,D,t),v)
 if(j&&j<n)q[0]+=r(5)-2.5
 if(m<6)q[1]+=m===4||m===5?r(16)-8:r(4)-2
 return q}))
 P(c[0],a,b,D,A);flush()
 for(let m=0;m<6;m++)for(let j=0;j<n;j++){
 let u=cols[j][m],v=cols[j+1][m],w=cols[j+1][m+1],z=cols[j][m+1]
 let f=Math.max(0,Math.min(6,k+[1,0,0,-1,-2,-3][m]+Math.floor(r(2))))
 let stripe=seam&&m===2
 P(stripe?o.vein:c[f],u,v,w,z)
 P(stripe?(rain?'b34d24':'56776b'):c[Math.max(0,f-1)],u,mix(u,v,.3+r(.55)),z)
 if(!m)L(c[7],1.4,u,v)
 if(m>=3){
 const anchor=mix(u,z,r(.8)),tip=mix(v,w,r(.9))
 P(c[Math.min(6,f+1)],anchor,mix(anchor,tip,.56),mix(anchor,z,.47))
 L(c[Math.max(0,f-1)],.86,anchor,mix(tip,z,.53))
 if(j%2===0)L(c[0],.7,mix(anchor,z,.7),z)
 }
 if(j%3===0)L(c[1],.6,u,mix(u,z,.82))
 for(let g=0;g<11;g++){
 let t=r(1),q=mix(mix(u,v,t),mix(z,w,t),r(1))
 L(stripe?Y:c[Math.min(7,f+1)],.74,q,[q[0]+.6,q[1]+r(6)])}
 }flush()
 }
 function deck(a,b,A,D,n,steps=false){
 P(I,a,b,D,A);flush()
 for(let j=0;j<n;j++){
 let t=j/n,u=(j+.94)/n,q=mix(a,A,t),v=mix(b,D,t),w=mix(b,D,u),z=mix(a,A,u)
 if(steps){w[1]-=4;z[1]-=4}
 P(rain?(steps?'836047':'905533'):['fabe70','e7a154','e9a35b'][j%3],q,v,w,z)
 L(rain?'dfab6c':'ffdc94',1,q,v)
 if(steps)P('543037',z,w,[w[0],w[1]+4],[z[0],z[1]+4])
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
 if(!rain){
 P(c[0],[0,227],[232,119],[478,136],[419,500],[40,500]);flush()
 for(let n=0;n<2200;n++){let x=24+r(390),y=252+r(253);stone(x,y,r(8),1+Math.floor(r(2)))}flush()
 wall([0,227],[232,119],[43,443],[244,239],3)
 wall([232,119],[477,136],[244,239],[407,301],4)
 wall([477,136],[408,460],[407,301],[350,500],5,false)
 wall([132,280],[196,308],[72,465],[151,486],5,false)
 wall([196,308],[342,188],[151,486],[332,333],4,false)
 P('df7542',[132,280],[261,171],[342,188],[196,308]);flush()
 for(let j=0;j<410;j++){let u=r(1),q=mix(mix([132,280],[261,171],u),mix([196,308],[342,188],u),r(1));stone(...q,r(5),4+Math.floor(r(3)))}flush()
 for(let j=0;j<25;j++){let u=r(1),[x,y]=mix([156,276],[304,185],u);for(let m=0;m<14;m++)L(['6a5029','ce8d2b','f5b844'][m%3],1.4,[x,y],[x+r(22)-11,y-r(13)])}flush()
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
 P('af492e',[0,402],[109,500],[0,500]);P('d96438',[276,500],[500,426],[500,500]);flush()
 for(let j=0;j<400;j++){let x=r(500),y=500-r(1)*Math.max(0,92-x*.94,(x-280)*.32);stone(x,y,2+r(8),3+Math.floor(r(4)))}flush()
 }else{
 P(c[0],[0,169],[245,122],[458,128],[500,148],[500,500],[0,500]);flush()
 for(let j=0;j<3;j++){
 let x=21+j*169,X=179+j*114
 P(c[3],[X-32,248],[X+29,248],[x+79,500],[x-43,500])
 for(let n=0;n<560;n++){let t=r(1);stone(X+(x-X)*t+(r(2)-1)*(24+32*t),252+248*t,1+r(6),2+Math.floor(r(3)))}flush()
 deck([X-23,247],[X+23,247],[mix([X,0],[x,0],.43)[0]-34,366],[mix([X,0],[x,0],.43)[0]+34,366],13,true)
 for(let n=0;n<120;n++){let t=r(1);B(n%2?G:Y,X+(x-X)*t+r(14)-8,274+t*222,r(14),1.3)}flush()
 }
 wall([0,169],[250,121],[0,307],[206,234],3)
 wall([250,121],[453,126],[206,234],[437,257],2)
 wall([0,169],[249,121],[0,457],[159,246],3)
 for(let [x,X,w] of [[47,267,53],[218,361,49],[407,464,105]]){
 let a=[x,500],b=[X,124],v=[X+27,125],q=[x+w,500]
 wall(b,a,[X-27,252],[x-25,500],2,false)
 wall(v,q,[X+5,266],[x+w-23,500],2,false)
 P(c[4],a,b,v,q);flush()
 for(let j=0;j<42;j++){let t=j/42,l=mix(a,b,t),m=mix(q,v,t);L(c[j%3===0?6:3],1.3,l,m)
 for(let n=0;n<7;n++){let z=mix(l,m,r(1));stone(...z,1+r(5),3+Math.floor(r(3)))}}
 flush()
 }
 for(let j=0;j<3;j++){
 let p=181+j*115,q=14+j*178
 for(let m=0;m<88;m++){
 const f=.44+r(.56),x=p+(q-p)*f-21+r(16)
 stone(x,275+225*f,1+r(7)*f,2+Math.floor(r(3)))
 }flush()
 for(let n=0;n<155;n++){
 let t=r(1),x=p+(q-p)*t-5+(r(1)-.5)*11
 B(n%6===0?Y:n%4===0?G:'986543',x,275+t*225,1+r(7),1.25)
 }flush()
 }
 for(let j=0;j<7;j++){let x=110+j*54;B('37252b',x,234+j*4,8,132);B('89542e',x,234+j*4,2,125)}flush()
 deck([95,136],[130,130],[140,215],[172,204],10,true)
 rail([131,132],[170,206],2,20)
 deck([113,203],[112,238],[456,227],[451,267],40)
 rail([114,204],[455,229],6,25);rail([112,238],[452,267],6,21)
 water(145,217,18,19,38)
 for(let [x,y] of [[120,72],[144,222],[394,240],[183,128]]){
 for(let j=0;j<110;j++){
 const a=r(6.28),z=r(24)
 B(j%2?G:Y,x+Math.cos(a)*z,y+Math.sin(a)*z,.6+r(1.2),.65)
 }flush()
 }
 for(let j=0;j<5;j++){let x=122+j*75;B(I,x,205+j*5,3,18);B(G,x-2,202+j*5,7,5);B(Y,x,202+j*5,3,5)}flush()
 for(let j=0;j<440;j++){let x=r(530),y=r(520);L(j%4?'918893':'a29b98',.62,[x,y],[x-8,y+27])}flush()
 }
 let grain=''
 for(let j=0;j<3;j++){
 let d=''
 for(let m=0;m<540;m++)d+='M'+pt([r(63),r(71)])+'l.48 .2'
 grain+='<path stroke="#'+[Y,c[1],c[4]][j]+'" stroke-width=".33" d="'+d+'"/>'
 }
 return s+'<defs><pattern id="grain" patternUnits="userSpaceOnUse" width="63" height="71">'+grain+'</pattern></defs><rect width="500" height="500" fill="url(#grain)"/></svg>'
}
module.exports={recipes,render}
