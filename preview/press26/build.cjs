const fs=require('fs')
let src=fs.readFileSync('press24/lab.cjs','utf8')
function sub(a,b){if(src.split(a).length!==2)throw Error(a);src=src.replace(a,()=>b)}
sub('function plate(n){',`function variation(n){
 let z=(n^262626)>>>0
 function pick(k){z=(Math.imul(z^(z>>>16),2246822507)+3266489909)>>>0;return (z>>>8)%k}
 return {cut:pick(4),access:pick(3),state:pick(4),roof:pick(3),bank:pick(2),crop:pick(3),offset:pick(55)-27}
}
function plate(n){`)
sub('model:plan(t,s)','model:{...plan(t,s),...variation(n)}')
sub('module.exports={axes','module.exports={variation,axes')
sub(' let state=o.seed',' let state=o.seed+o.model.cut*137')
sub(' const {x,y,route,',' const {cut,access,state:condition,roof,offset}=o.model\n const {x,y,route,')
sub(' const top=open?-40:-52',` if(roof===1){rect('482f2c',-19,-67,7,29);rect('b85436',-20,-68,9,4)}
 if(roof===2){line('382329',2,10,-25,10,-75);line('462b25',1,-6,-64,24,-64);line('462b25',1,-3,-69,22,-69)}
 const top=roof===2?-33:open?-40:-52`)
sub(' const edge=(X,Y,W=44,K=6)', ' const edge=(X,Y,W=44,K=6)')
sub(' cabin(F===1?183:303,F===1?140:107,1,workshop)',` if(condition!==0)cabin((F===1?183:303)+offset,F===1?140:107,roof===1?1.25:1,workshop)
 else for(let k=0;k<8;k++){const X=243+k*13;B('593727',X,93+r(20),4,22);stone(X,122,10,4)}flush()`)
sub(' function rock(a,b,A,D,k=4,vein=true)',` if(condition===1){
 P('153446',[0,y+67],[500,y+30],[510,510],[-5,510]);flush()
 for(let i=0;i<1700;i++){
 const a=r(500),b=y+67+r(247)
 const glow=Math.abs(a-light[0]+.22*(b-y))<12+r(8)
 B(glow?(i%3?'bc7745':'ffdf82'):['386376','25475c','477277'][i%3],a,b,r(22)+1,.45+r(1.1))
 }flush()
 }
 if(condition===3)for(let i=0;i<260;i++)stone(50+r(360),406+r(106),4+r(14),2+Math.floor(r(4)))
 flush()
 function rock(a,b,A,D,k=4,vein=true)`)
sub(' const X=312+34*w,T=253+alt*30',' const X=302+29*w+offset,T=215+alt*22+cut*29')
sub('const lip=[103-28*w,T],near=[193-22*w,T+36]','const lip=[87-24*w+offset,T],near=[156+cut*17-22*w,T+36]')
sub(' const l=x-62-35*w',' const l=x-47-35*w-cut*23')
sub(' const X=333+j*67,U=94+j*174+(alt?22:0),W=66-28*w',' const X=311+j*(62+cut*5),U=48+j*(149+cut*12)+(alt?22:0)+offset,W=49+cut*8-23*w')
sub(' const X=turn+25+w*29',' const X=turn+10+w*29+cut*21')
sub('const start=F===3?471:447','const start=(F===3?470:451)+offset')
sub('const u=F===3?236+37*w:F===1?232+60*w:321+65*w','const u=(F===3?252+37*w:F===1?232+60*w:321+65*w)+cut*15-17')
sub(' if(F===0){',` // Independent access variants. Preserve both ends of every adjoining span.
 if(access===1){
 const mid=route.length-2
 const dx=[-58,-86,53,42][F]
 route[mid]=route[mid].map(([X,Y])=>[X+dx,Y])
 }else if(access===2){
 const last=route.pop(),prev=route.at(-1)
 const mid=prev.map((p,i)=>mix(p,last[i],.46))
 const dx=[-55,65,-72,-62][F]
 route.push(mid.map(([X,Y])=>[X+dx,Y]),last)
 }
 if(F===0){`)
sub(' lamp(...light)',` if(condition===2||condition===1)lamp(...light)
 if(condition===2){
 const [X,Y]=route[1][0]
 B('623729',X-12,Y-16,14,16);L('d7995d',1.6,[X-12,Y-16],[X+2,Y])
 B('eed098',X-10,Y-14,6,4);flush()
 }
 if(access===2){
 const a=F===2?[184,154]:[53,204],b=[a[0]-16,a[1]+105+cut*11]
 for(let j of [0,18]){L('492c24',5,[a[0]+j,a[1]],[b[0]+j,b[1]]);L('d19758',2,[a[0]+j,a[1]],[b[0]+j,b[1]])}
 for(let i=0;i<14;i++){const [X,Y]=mix(a,b,i/14);L('f3c885',2.5,[X,Y],[X+18,Y])}flush()
 }`)
sub('const light=bell(x,y,model.light','const light=(model.state===0||model.state===3?0:1)*bell(x,y,model.light')
sub(' let grain=',` const [ox,oy,width]=[[0,0,500],[28,48,447],[58,80,410]][o.model.crop]
 s=s.replace('0 0 500 500',[ox,oy,width,width].join(' '))
 if(o.model.bank)s=s.replace('><path','><g transform="translate(500 0) scale(-1 1)"><path')+'</g>'
 let grain=`)
fs.writeFileSync('press26/lab.cjs',src)
