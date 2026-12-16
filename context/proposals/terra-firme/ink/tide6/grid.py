"""Run with the production kit parcels directory as the argument."""
import sys,json,subprocess
from pathlib import Path
kit=Path(sys.argv[1]).resolve()
sys.path.insert(0,str(kit))
from relief import STEP,parse,contains,near
for id in (6,9):
 b=(kit/'recipes'/f'{id}.bin').read_bytes()
 _,_,_,r,_,hull,path,slots,windows=parse(b)
 assert not slots
 points=[]
 for x in range(min(p[0] for p in hull)//STEP,max(p[0] for p in hull)//STEP+1):
  for z in range(min(p[1] for p in hull)//STEP,max(p[1] for p in hull)//STEP+1):
   a=x*STEP+STEP//2;c=z*STEP+STEP//2
   if not contains(a,c,hull):continue
   hit=any(2*abs(a-i)<=w and 2*abs(c-j)<=h for i,j,w,h in windows) or any(near(a,c,u,v,r) for u,v in zip(path,path[1:]))
   points.append([a,c,hit])
 subprocess.run(['node','-e',"""
 const [hex,points]=JSON.parse(require('fs').readFileSync(0,'utf8'))
 const b=Buffer.from(hex,'hex'),m=require('./render.cjs').model(b,false)
 let misses=0
 for(const [a,c,hit] of points){
 const [x,y]=m.project([a,c])
 if(hit!==m.slice(x).some(([l,h])=>y>=l&&y<=h))misses++
 }
 console.log(b[4],points.length,points.filter(p=>p[2]).length,misses)
 if(misses)process.exit(1)
 """],input=json.dumps([b.hex(),points]),text=True,check=True)
