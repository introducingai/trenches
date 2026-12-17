const struct={span:['Close','Open'],depth:['Shelf','Deep'],route:['Direct','Suspended'],fracture:['Ledges','Splintered'],workshop:['Print house','Open canopy'],coast:['Headland','Village']}
const controls=Object.keys(struct)
function valid(n){try{decode(n);return true}catch{return false}}
function code24(t,s){
 if(Object.keys(s).length!==controls.length)throw Error('structure')
 return controls.reduce((n,k)=>{if(![0,1].includes(s[k]))throw Error(k);return 2*n+s[k]},encode(t))
}
function read24(n){
 if(!Number.isSafeInteger(n)||n<0)throw Error('code')
 const s={}
 for(const k of [...controls].reverse()){s[k]=n%2;n=Math.floor(n/2)}
 return {t:decode(n),s}
}
function plan(t,s){
 const {span:w,depth:d,route:b}=s
 const family=t.layout%4,alt=t.layout>=4
 const y=215+63*d+(alt?12:0),x=320+(alt?-33:0),turn=171+48*b
 // Each stair flight is defined by two shared edges. Neighbouring flights use the same join.
 const edge=(X,Y,W=44,K=6)=>[[X,Y],[X+W,Y+K]]
 let route,light
 if(family===0){
 const a=342+35*w
 route=[edge(a,136,33),edge(a-24,y-26,38),edge(a-26-26*b,356,46),edge(218-52*b,413,57),edge(92-36*b,521,67)]
 light=[a-44,y-66]
 }else if(family===1){
 route=[edge(x-18,y-9,37),edge(x-73-36*b,y+79,47),edge(158+41*b,522,69)]
 light=[x-34,y-58]
 }else if(family===2){
 const h=211+b*89
 route=[edge(36,200,30),edge(84,h+33,40),edge(144+39*w,y+146,49),edge(161+27*w,520,55)]
 light=[69,h-19]
 }else{
 route=[edge(394,110,39),edge(311-36*b,169,42),edge(283-42*b,y-8),edge(turn-44,y+32),edge(turn+43,y+115),edge(134+44*b,521,59)]
 light=[turn-18,y-34]
 }
 return {...s,route,light,family,alt,x,y,turn}
}
function plate(n){
 const {t,s}=read24(n),base=recipes.find(o=>o.id===order[t.layout]),c=rock[t.geology],skyline=sky[t.light]
 return render({...base,stone:c.slice(0,8),vein:c[8],sky:skyline.slice(0,4),sea:skyline[4],sun:54,traits:{...t,suspended:s.route},model:plan(t,s)})
}
const examples=Array.from({length:8},(_,layout)=>[0,1].map(v=>code24({layout,geology:[0,1,2,5,3,2,1,2][layout],light:[2,1,2,2,0,2,1,3][layout],weather:[0,0,2,0,1,0,0,0][layout],architecture:layout%3,vegetation:layout%3,fixture:layout%3},Object.fromEntries(controls.map(k=>[k,v]))))).flat()

function draw24(seed){
 const baseline=require('../press23/lab.cjs').balanced(seed)
 return baseline.map((n,i)=>n*64+((i%500)*37+Math.floor(i/500)*13)%64)
}
