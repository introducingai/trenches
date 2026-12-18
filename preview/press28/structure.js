 const style=o.model.style
 function vault(X,Y,R,H){
 const arc=(j,r)=>[X-r*Math.cos(j*Math.PI/13),Y-r*Math.sin(j*Math.PI/13)]
 B('211e2b',X-R,Y-1,2*R,H+1);oval('211e2b',X,Y,R,R)
 for(let j=0;j<13;j++){
 const a=arc(j,R),b=arc(j+1,R),c=arc(j+1,R+9),d=arc(j,R+9)
 P(['dab181','bd8866','f1d4a1','b8825a'][j%4],a,b,c,d);flush()
 L('593333',1,a,d);L('ffdd9b',1,d,c)
 }
 for(let x of [X-R-9,X+R])for(let j=0;j<5;j++){
 B(j%2?'b57c55':'e1ba85',x,Y+j*H/5,9,H/5-.7)
 }
 for(let j=0;j<7;j++)B(j%2?'744335':'47303a',X-R+5+j*(2*R-10)/7,Y, (2*R-10)/7-1,H)
 B('251d27',X-12,Y+3,24,H-3)
 if(condition!==0){
 for(let j=0;j<3;j++)B('fdad52',X-9+j*7,Y+7,5,11)
 L('b67d43',1,[X,Y-R],[X,Y-9]);oval('ffcd68',X,Y-8,5,3)
 }
 B('d2a06d',X-R-11,Y+H,2*R+22,4);flush()
 }
 function stoneFlight(a,b,u,v){
 const n=Math.max(3,Math.ceil(Math.hypot(a[0]-u[0],a[1]-u[1])/14))
 for(const [p,q] of [[a,u],[b,v]]){
 for(let k=0;k<n;k+=5){const [X,Y]=mix(p,q,k/n);for(let j=0;Y+36+j*16<525;j++){B(j%2?"533434":"603937",X-7,Y+36+j*16,14,15.5);B("99624a",X-7,Y+36+j*16,3,15.5)}B("3c2933",X-10,Y+35,20,6)}flush()
 const down=([x,y])=>[x,y+40]
 P('493238',p,q,down(q),down(p));flush()
 for(let j=0;j<n;j++){
 const A=mix(p,q,j/n),B=mix(p,q,(j+1)/n)
 P(j%2?'865244':'734342',A,B,down(B),down(A));flush()
 L('422834',1,A,down(A))
 }
 }
 for(let j=0;j<n;j++){
 const A=mix(a,u,j/n),B=mix(b,v,j/n),C=mix(a,u,(j+1)/n),D=mix(b,v,(j+1)/n)
 const lift=([x,y])=>[x,y-Math.max(0,Math.min(6,(C[1]-A[1])*.45))]
 const E=lift(C),G=lift(D)
 P('885242',C,D,G,E);flush()
 P(['ddbb8f','efcfa1','cda97f'][j%3],A,B,G,E);flush()
 L('764a36',1,A,B);L('fff0be',1.6,E,G)
 L('ab855f',.8,mix(A,B,j%2?.32:.67),mix(E,G,j%2?.32:.67))
 }
 flush()
 }
 function shelter(a,b,u,v){
 const rise=([x,y])=>[x,y-52]
 for(const [p,q] of [[a,u],[b,v]])for(let j=0;j<=3;j++){
 const A=mix(p,q,j/3);L('43242b',5,A,rise(A));L('c68a53',1.4,A,rise(A))
 }
 const A=rise(a),B=rise(b),C=rise(u),D=rise(v)
 P('622f2c',A,B,D,C);flush()
 for(let j=0;j<28;j++)L(j%4?'ae4731':'e59354',3,mix(A,C,j/28),mix(B,D,j/28))
 L('ffc17a',3,A,C);L('542731',4,B,D);flush()
 }
