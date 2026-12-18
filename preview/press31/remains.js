 if(o.model.bank){
 const X=F===2?132:277,Y=F===3?270:290
 const q=(u,v)=>[X+u,Y+v-.21*u]
 for(let j=0;j<12;j++){
 const u=-89+j*15
 P(c[1],q(u,59),q(u+16,58),q(u+8,230),q(u-8,233))
 P(c[2],q(u,60),q(u+8,58),q(u-7,165))
 }
 flush()
 for(let j=0;j<580;j++){
 const v=r(155),u=r(174)-89-v*.13
 stone(...q(u,62+v),2+r(10),1+Math.floor(r(3)))
 }
 flush()
 // The abutment survives, but its span and roof have fallen.
 for(let j=0;j<9;j++){
 const x=-66+j*15,h=[7,6,4,2,1,0,1,3,5][j]
 for(let i=0;i<h;i++){
 const y=64-i*13,d=r(2)
 P(c[3+j%2],q(x,y),q(x+14,y),q(x+14,y-12+d),q(x,y-12))
 P(c[5],q(x,y-12),q(x+14,y-12+d),q(x+10,y-17),q(x-5,y-17))
 L(c[0],1,q(x,y),q(x+14,y))
 }
 flush()
 }
 for(let j=0;j<10;j++){
 const x=-71+j*16,h=j===3?21:5+r(12)
 P('4a3029',q(x,5),q(x+13,5),q(x+14,h),q(x+8,h-4),q(x,h))
 L('ab7046',2,q(x,6),q(x,h))
 }
 for(let j of [-69,-36,58]){
 const top=q(j+4,1-r(37))
 L('36262a',6,q(j,25),top);L('b58453',2,q(j-2,25),top)
 }
 flush()
 for(let j=0;j<106;j++){
 const u=r(169)-85
 stone(...q(u,58+r(23)),r(9)+2,1+Math.floor(r(4)))
 }
 for(let u of [-67,-40,19,55])tuft(...q(u,62),10,true)
 flush()
 }
