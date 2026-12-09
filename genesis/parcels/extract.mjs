/** Regenerate compact plate parameters from the frozen edition-v3 catalogue.
 * The canonical SVG renderer only reads the binary recipe, not this utility.
 */
import fs from 'node:fs';
import {edition,planSvg} from './catalogue/edition.mjs';
import {createHash} from 'node:crypto';
const dir = new URL('./recipes/',import.meta.url);
fs.mkdirSync(dir,{recursive:true});
function simplify(points) {
  const keep = new Set([0, points.length-1]);
  function reduce(a,b) {
    const [x,z]=points[a], dx=points[b][0]-x, dz=points[b][1]-z;
    let worst=0, index;
    for(let k=a+1;k<b;k++) {
      const xk=points[k][0]-x,zk=points[k][1]-z;
      const t=Math.max(0,Math.min(1,(xk*dx+zk*dz)/(dx*dx+dz*dz||1)));
      const error=(xk-t*dx)**2+(zk-t*dz)**2;
      if(error>worst){worst=error;index=k;}
    }
    if(worst>0.000035**2){keep.add(index);reduce(a,index);reduce(index,b);}
  }
  reduce(0,points.length-1);
  return [...keep].sort((a,b)=>a-b).map(k=>points[k]);
}
const digest=x=>createHash('sha256').update(x).digest('hex');
for(const id of [3132,43]) {
  const g=edition(id,3), route=simplify(g.path.map(p=>[p.x,p.z]));
  const dims=[g.relief,g.width,g.depth];
  const points=[...g.silhouette.flat(),...route.flat(),
    ...g.slots.flatMap(s=>[...s.a,...s.b,s.r]), ...g.windows.flatMap(w=>[w.x,w.z,w.w,w.h])];
  const b=Buffer.alloc(11+2*(dims.length+points.length));
  b.write('STP1');b.writeUInt16LE(id,4); b.set([g.family,g.silhouette.length,route.length,g.slots.length,g.windows.length],6);
  [...dims,...points].forEach((v,i)=>b.writeInt16LE(Math.round(v*4096),11+i*2));
  if(b.length>500)throw Error('Recipe over budget');
  fs.writeFileSync(new URL(id+'.bin',dir),b);
  const evidence={editionId:id,catalogueVersion:3,family:g.form,source:g.evidence,referencePlanSha256:digest(planSvg(g)),
    recipeSha256:digest(b),recipeBytes:b.length,sourceRouteSamples:g.path.length,encodedCorners:route.length,slots:g.slots.length,windows:g.windows.length,
    simplificationTolerance:0.000035,fixedPointUnits:4096};
  fs.writeFileSync(new URL(id+'.json',dir),JSON.stringify(evidence,null,2)+'\n');
  console.log(id,g.form,b.length,route.length);
}
