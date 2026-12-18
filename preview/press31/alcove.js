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
