{
 // Landing and first flight share the same edge.
 const X=[349, x, 150, 349][F]+Math.round(offset*.38)
 const Y=[242,y,252,205][F]+cut*4
 const W=style===0?44:style===3?62:75
 const lampX=X+(style===2?-5:style===1?-8:5)
 light[0]=lampX;light[1]=Y-51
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
 const door=X+(style===0?0:style===2?-W+37:W-37)
 const entry=[[door-21,Y+22],[door+21,Y+22]]
 const end=[[F===2?77:115,520],[F===2?141:181,520]]
 const bend=[[X-(F===2?46:96),Y+105],[X-(F===2?2:46),Y+105]]
 route.splice(0,route.length,entry,...(style===2||F===3||cut===2?[bend]:[]),end)
 for(let i=1;i<route.length;i++){
 const [a,b]=route[i-1],[p,q]=route[i]
 flight(a,b,p,q,true,i===1?1:2)
 if(style===1||style===3)rail(a,p,5,17)
 }
}
