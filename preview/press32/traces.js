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
