// Preview codes only. The ordered lists define this study's code space.
const axes={
 layout:['Console','Lobo','Vozinha','Graft','Heart','Hook','Spire','Cowl'],
 geology:['Terra Roxa','Chalk','Shale','Malachite','Ochre','Porphyry'],
 light:['Morning','High sun','Dusk','Moonlight'],
 weather:['Clear','Sea mist','Rain'],
 architecture:['Breakwater','Light station','Net sheds'],
 vegetation:['Salt grass','Aloe','Sea lavender'],
 fixture:['Pennant','Beacon','Wind vane']
}
const rock=[
 ['341e2a','592932','843530','af4530','d35e38','ed8047','ffb469','ffda94','87ac91'],
 ['302039','483346','73515c','987677','be9984','ebc398','ffdfae','fff3d9','683757'],
 ['151522','242031','332d40','423c50','555064','706477','978184','c59c81','f1843f'],
 ['111e2a','172c34','204049','2b5350','417163','739879','bdbc8a','f8dda3','f0ba61'],
 ['271b2b','442332','633742','86452c','b86d2c','d89a44','e9be78','ffe19e','546984'],
 ['1e1726','382336','503044','714051','904958','bf6c65','ed9c78','ffd5a1','a2cfc0']
]
const sky=[
 ['9891a1','d29387','ffbb88','ffdea1','47647a'],
 ['89adc1','acc5c9','e4dcbe','fcf1cd','18476b'],
 ['483656','855370','e37e72','ffa272','34335a'],
 ['11142d','1b2341','302e50','575172','181e38']
]
const keys=Object.keys(axes),limit=keys.reduce((n,k)=>n*axes[k].length,1)
function legal(t){return !(t.light===1&&t.weather===2)}
function encode(t){
 if(!t||Object.keys(t).length!==keys.length||!legal(t))throw Error('invalid combination')
 return keys.reduce((n,k)=>{
 if(!Number.isInteger(t[k])||t[k]<0||t[k]>=axes[k].length)throw Error(k)
 return n*axes[k].length+t[k]},0)
}
function unpack(n){
 if(!Number.isInteger(n)||n<0||n>=limit)throw Error('code')
 const t={}
 for(const k of [...keys].reverse()){t[k]=n%axes[k].length;n=Math.floor(n/axes[k].length)}
 return t
}
function decode(n){
 const t=unpack(n)
 if(!legal(t))throw Error('high sun and rain')
 return t
}
const order=[3132,6,43,9,'Heart','Hook','Spire','Cowl']
function plate(code){
 const t=decode(code),base=recipes.find(o=>o.id===order[t.layout])
 const c=rock[t.geology],s=sky[t.light]
 return render({...base,stone:c.slice(0,8),vein:c[8],sky:s.slice(0,4),sea:s[4],traits:t})
}
function catalogue(){
 const groups=axes.layout.map(()=>[])
 for(let i=0;i<limit;i++){
 if(!legal(unpack(i)))continue
 const t=decode(i)
 groups[t.layout].push(i)
 }
 return groups
}
function draw(seed,count=500){
 let state=seed>>>0
 return catalogue().flatMap(g=>{
 if(!Number.isInteger(count)||count<0||count>g.length)throw Error('count')
 for(let i=g.length-1;i>0;i--){
 state=(Math.imul(state,1664525)+1013904223)>>>0
 const j=Math.floor((i+1)*state/4294967296)
 ;[g[i],g[j]]=[g[j],g[i]]
 }
 return g.slice(0,count)})
}
const examples=axes.layout.flatMap((_,layout)=>[0,1].map(j=>encode({layout,
 geology:[[3,5,1,2,0,4,3,5],[1,3,5,4,2,3,0,1]][j][layout],
 light:[[0,2,2,3,1,3,1,2],[2,1,0,0,3,0,2,3]][j][layout],
 weather:[[1,0,2,1,0,2,0,1],[2,1,1,0,1,2,2,0]][j][layout],
 architecture:(layout+j)%3,vegetation:(layout+2*j)%3,fixture:(layout+j+1)%3})))

// Within each 500-row layout, give each light 125 slots and each weather 166–167.
// Rotate spare slots between layouts. Preserve seeded order within a cell.
function balanced(seed){
 const shuffled=draw(seed,catalogue()[0].length)
 const used=new Map()
 return shuffled.filter(code=>{
 const {layout,light,weather}=decode(code)
 const k=layout*12+light*3+weather
 const cell=layout%2?62:63
 const quota=light===1?[cell,125-cell,0]:[[35,34,56],[34,35,56],[35,35,55]][([0,2,3].indexOf(light)+layout)%3]
 const seen=used.get(k)||0
 used.set(k,seen+1)
 return seen<quota[weather]
 })
}
