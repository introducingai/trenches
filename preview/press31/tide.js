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
