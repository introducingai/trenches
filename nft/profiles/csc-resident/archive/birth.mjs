import {edition} from '../../../../field/web/edition.mjs';

// Closed route along the first torn sheet on the Billposter plate, traced in
// plate coordinates. Eight edges with 64 samples each, preserving each corner.
export function birthInputs(){
  const b=Buffer.alloc(2149);
  const sheet=[[51,73],[176,68],[179,173],[155,169],[139,175],[118,171],[97,176],[54,171]];
  for(let i=0;i<512;i++){
    const edge=i>>6, pos=i%64, a=sheet[edge], z=sheet[(edge+1)%8];
    for(let axis=0;axis<2;axis++){
      const coord=a[axis]*64+(z[axis]-a[axis])*pos;
      b.writeInt16LE((axis===0?1:-1)*(coord-115*64)*4,4*i+axis*2);
    }
  }
  // Survey a horizontal section through the midpoint of the central route.
  const e=edition(3003,2),station=e.path[Math.floor(e.path.length/2)];
  const radius=e.width, extent=3.5;
  for(let c=0;c<100;c++){
    const x=-extent+(c+0.5)*2*extent/100;
    let distance=Infinity;
    for(let i=1;i<e.path.length;i++){
      const a=e.path[i-1],b=e.path[i],dx=b.x-a.x,dz=b.z-a.z;
      const length=dx*dx+dz*dz;
      const t=length?Math.max(0,Math.min(1,((x-a.x)*dx+(station.z-a.z)*dz)/length)):0;
      distance=Math.min(distance,Math.hypot(x-a.x-t*dx,station.z-a.z-t*dz));
    }
    b[2048+c]=distance>radius?255:Math.round(30*(1-distance/radius));
  }
  b[2148]=Math.max(0,Math.min(99,Math.floor((station.x+extent)*100/(2*extent))));
  return b;
}
