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
 const top=open?-40:-52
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
 cabin(F===1?183:303,F===1?140:107,1,workshop)
 P(c[0],[-5,229],[325,118],[505,142],[505,511],[-5,511]);flush()
 for(let j=0;j<1300;j++){
 const X=r(500),Y=y+r(330)
 stone(X,Y,2+r(8),1+Math.floor(r(3)))
 }flush()
 function rock(a,b,A,D,k=4,vein=true){wall(a,b,A,D,k,vein)}
 function slope(a,b,A,D){
 P(c[5],a,b,D,A);flush()
 for(let i=0;i<460;i++){
 const u=r(1),v=r(1)
 stone(...mix(mix(a,b,u),mix(A,D,u),v),1+r(f?9:6),4+Math.floor(r(3)))
 }flush()
 }
 function flight(a,b,u,v,stairs,side,span=false){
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
 if(F===0){
 const X=312+34*w,T=253+alt*30
 rock([0,218],[263,119],[2,510],[215,y+60])
 rock([263,119],[479,148],[215,y+60],[460,y+91])
 rope([0,211],[262,114],7,18);rope([262,114],[479,141],6,17)
 const lip=[103-28*w,T],near=[193-22*w,T+36],end=[X,182]
 rock(lip,near,[34,491],[134,509],5,false)
 rock(near,end,[134,509],[X-43,370],4)
 slope(lip,near,[X-96,161],end)
 for(let i=0;i<8;i++)tuft(...mix([144,T],[X-48,177],r(1)),4+r(11),true)
 if(h)bridge([X-91,183],route[1][0],22)
 }else if(F===1){
 const l=x-62-35*w
 rock([0,218],[l,126],[0,492],[l-16,y+54],5)
 rock([l,126],[439,122],[l-16,y+54],[442,y+47],4,false)
 rope([0,209],[l,119],7,19)
 B('36222a',x-28,y-76,65,80);flush()
 for(let j=0;j<8;j++)B('6d4532',x-23+j*7,y-70,6,66)
 for(let j=0;j<3;j++)B(I,x-24,y-66+21*j,58,3)
 flush();oval('c99149',x+4,y-38,10,10);oval('392429',x+4,y-38,6,6)
 for(let X of [x-48,x+47])B('64412d',X,77,6,50)
 oval('ffe2a6',x,70,71,44,-24)
 for(let j=0;j<42;j++)oval(tint(alt?'6f8ac2':'f8d592',alt?'1d2545':'875334',j/42),x-j*.52,70-j*.32,69-1.63*j,42-j,-23+j*.54)
 for(let j=0;j<20;j++){const a=j*Math.PI/10;L('ad8e74',.65,[x-20,56],[x+68*Math.cos(a),70+41*Math.sin(a)-23*Math.cos(a)])}flush()
 if(h)bridge([34,209],route[1][0],23)
 }else if(F===2){
 rock([0,220],[293,116],[0,495],[263,y+91])
 rock([293,116],[510,118],[263,y+91],[520,y+122],4,false)
 rope([0,214],[292,111],8,19)
 for(let j=0;j<3;j++){
 const X=333+j*67,U=94+j*174+(alt?22:0),W=66-28*w
 rock([X,118],[U,521],[X-45,y+65],[U-35,527],5)
 slope([X,118],[X+W*.51,118],[U,520],[U+W,520])
 }
 const Y=211+h*89
 bridge([36,Y],[502,Y+53],31)
 if(h)bridge([245,152],[500,172],16)
 }else{
 const X=turn+25+w*29
 rock([X-63,109],[350,82],[X-99,318],[310,251])
 rock([350,82],[510,107],[310,251],[511,264],3,false)
 rock([X-63,109],[X,149],[X-99,318],[X-36,393],2,false)
 rock([-9,230],[X,149],[-5,509],[X-36,393],4)
 rope([321,84],[472,94],4,19)
 if(h)bridge([X-64,121],route[1][0],20)
 }
 for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[p,q]=route[i]
 flight(a,b,p,q,p[1]-a[1]>50,i%2?1:2)
 }
 lamp(...light)
 if(F!==2){
 const u=F===3?236+37*w:F===1?232+60*w:321+65*w
 const start=F===3?471:447
 rock([start,143],[510,114],[u,514],[523,510],5,false)
 slope([start,143],[529,126],[u,512],[535,516])
 for(let k=0;k<3;k++){
 const X=u+23+k*42,Y=244+k*84,M=471+k*26
 rock([M,Y],[525,Y-59],[X,514],[537,517],5-k%2,false)
 slope([M,Y],[540,Y-44],[M+25,Y+6],[540,Y-29])
 }
 for(let i=0;i<12;i++)tuft(424+r(76),476+r(30),6+r(10),true)
 }
