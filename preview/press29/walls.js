{
 // Landing and first flight share the same edge.
 const X=[349, x, 150, 349][F]+Math.round(offset*.38)
 const Y=[242,y,252,205][F]+cut*4
 const W=style===0?44:style===3?62:75
 const lampX=X+(style===2?-28:12)
 light[0]=lampX;light[1]=Y-62
 function box(c,u,v,w,h){B(c,X+u,Y+v,w,h)}
 function seg(c,w,u,v,a,b){L(c,w,[X+u,Y+v],[X+a,Y+b])}
 const active=condition!==0
 const wall=['685040','473741','30434a','443039'][style]
 const trim=['ab6543','abc3ac','c76340','dcaa61'][style]
 // Retaining piers, rock shoulders and overhang
 for(const k of [-1,1]){
 const u=k*(W-5)
 for(let j=0;j<18;j++){
 box(j%3?'53363a':'443038',u-9,18+16*j,18,15.8)
 box('97674b',u-9,18+16*j,4,15.8)
 }
 seg('37242a',9,u,65,u-k*35,21)
 seg('ad7245',2,u-3,65,u-k*35,21)
 }
 flush()
 for(let j=-W-12;j<W+8;j+=14){
 const h=6+Math.abs((j*7+cut*3)%13)
 P(o.stone[3],[X+j-4,Y-92],[X+j,Y-96-h],[X+j+11,Y-97-h],[X+j+17,Y-93])
 P(o.stone[1],[X+j-4,Y-92],[X+j,Y-96-h],[X+j+4,Y-96-h],[X+j+2,Y-94])
 }
 flush()
 // Recess, timber lintel and chipped stone surround
 box('211c28',-W-8,-94,2*W+16,98);flush()
 box(wall,-W+14,-79,2*W-28,69)
 P('372635',[X-W,Y-89],[X-W+14,Y-79],[X-W+14,Y-10],[X-W,Y])
 P('714636',[X+W,Y-89],[X+W-14,Y-79],[X+W-14,Y-10],[X+W,Y])
 P('965738',[X-W,Y],[X-W+14,Y-10],[X+W-14,Y-10],[X+W,Y]);flush()
 for(let k of [-1,1])for(let j=0;j<6;j++){
 const u=k<0?-W-10:W
 box(['b48465','c79d75','966950'][(j+cut)%3],u,-89+j*15,11,14)
 seg('ecd198',1,u,-89+j*15,u+10,-89+j*15)
 }
 box('4c2c28',-W-14,-96,W*2+28,10)
 box(trim,-W-14,-96,W*2+28,4);flush()
 for(let j=-W;j<W;j+=16)seg('301f25',2,j,-92,j+3,-87)
 if(style===0){
 box('1c1b27',-25,-67,50,58)
 for(let k=0;k<7;k++)box(k%2?'634034':'724836',-23+7*k,-65,6,56)
 for(let v of [-56,-23])box('33232a',-23,v,47,4)
 oval('ddb06a',X,Y-41,10,10);oval('1a1d25',X,Y-41,7,7)
 }else{
 const right=style===2
 const a=right?-W+18:W-56
 box('211a24',a,-71,38,62)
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
 if(style===3){
 for(let j=0;j<17;j++){
 const u=-W-7+j*8
 P(j%2?'b3452b':'e7be88',[X+u,Y-94],[X+u+8,Y-94],[X+u+13,Y-77],[X+u+5,Y-77])
 box(j%2?'8a3523':'bd9468',u+5,-77,8,5)
 }
 }
 flush()
 if(active)lamp(lampX,Y-62)
 for(let j=0;j<6;j++){
 const y0=Y+j*4
 P(j%2?'bc7c4e':'d6995d',[X-W-9,y0],[X+W+9,y0],[X+W+10,y0+4],[X-W-10,y0+4])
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
