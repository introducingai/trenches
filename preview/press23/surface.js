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
