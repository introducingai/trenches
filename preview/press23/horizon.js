 if(t){
 const x=rain?445:54,y=rain?73:83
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
