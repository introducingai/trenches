import sys,subprocess,json
from pathlib import Path
kit,tide,run=map(lambda p:Path(p).resolve(),sys.argv[1:])
sys.path.insert(0,str(kit/'parcels'))
from relief import STEP,parse,contains,near
def cases():
 for id in range(1,4001):
  b=(run/'trenches'/f'{id}.bin').read_bytes()
  _,_,_,r,_,hull,path,slots,windows=parse(b)
  edges=slots+[(a,b,r) for a,b in zip(path,path[1:])]
  points=[]
  xs,zs=zip(*hull)
  stride=1 if id in (6,9,43,3132) else 14
  for x in range(min(xs)//STEP,max(xs)//STEP+1,stride):
   for z in range(min(zs)//STEP,max(zs)//STEP+1,stride):
    a=x*STEP+STEP//2;c=z*STEP+STEP//2
    if not contains(a,c,hull):continue
    hit=any(2*abs(a-i)<=w and 2*abs(c-j)<=h for i,j,w,h in windows) or any(near(a,c,u,v,width) for u,v,width in edges)
    points.append([a,c,hit])
  assert points
  yield [id,b.hex(),points]
subprocess.run(['node','-e',"""
const kit=require(process.argv[1]+'/render.cjs'),model=require('./model.cjs')
let counts=[0,0,0,0],misses=0
for(const [id,hex,points] of JSON.parse(require('fs').readFileSync(0,'utf8'))){
 const b=Buffer.from(hex,'hex'),m=[6,9].includes(id)?kit.model(b,false):model(b)
 for(const [x,y,hit] of points){
  const [u,v]=m.project([x,y])
  if(hit!==m.slice(u).some(([a,z])=>a<=v&&v<=z))misses++
  if(hit&&(u<0||u>627||v<0||v>627))throw Error('crop '+id)
  counts[b[6]]++
 }
}
console.log(counts,misses)
if(misses)process.exit(1)
""",str(tide)],cwd=Path(__file__).resolve().parent,input=json.dumps(list(cases())),text=True,check=True)
