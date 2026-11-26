import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildRelief } from '../web/relief-geometry.mjs';
import { sourceTrace } from '../web/source.mjs';

const mesh = buildRelief();
const { positions, normals, materials } = mesh;

// Vertical line/triangle intersection for checking an inhabited cross-section.
function heightsAt(x,z) {
  const result=[];
  for(let i=0;i<positions.length;i+=9) {
    const ax=positions[i],az=positions[i+2],bx=positions[i+3],bz=positions[i+5],cx=positions[i+6],cz=positions[i+8];
    if (x<Math.min(ax,bx,cx)||x>Math.max(ax,bx,cx)||z<Math.min(az,bz,cz)||z>Math.max(az,bz,cz)) continue;
    const det=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if(Math.abs(det)<1e-9) continue;
    const u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/det;
    const v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/det;
    if(u<0||v<0||u+v>1)continue;
    const y=u*positions[i+1]+v*positions[i+4]+(1-u-v)*positions[i+7];
    result.push({y,material:materials[i/3]});
  }
  return result;
}

test('the stone body has finite renderable triangles, unit normals, six materials and a closed underside',()=>{
  assert.equal(positions.length%9,0);
  assert.equal(normals.length,positions.length);
  assert.equal(mesh.colors.length,positions.length);
  assert.equal(materials.length*3,positions.length);
  assert.ok(positions.length/9<140000);
  assert.deepEqual([...new Set(materials)].sort(),[0,1,2,3,4,5]);
  assert.ok(positions.every(Number.isFinite)&&mesh.colors.every(Number.isFinite));
  for(let i=0;i<normals.length;i+=9) assert.ok(Math.abs(Math.hypot(normals[i],normals[i+1],normals[i+2])-1)<1e-5);
  const section=heightsAt(.86,.85);
  assert.ok(section.some(hit=>Math.abs(hit.y+.9)<.001));
  assert.ok(section.some(hit=>hit.material===0 && hit.y>.7));
});

test('all source positions have walkable air above the earthen floor',()=>{
  assert.equal(mesh.path.length,sourceTrace.points.length);
  mesh.path.forEach((p,i)=>{
    const [u,v]=sourceTrace.points[i];
    assert.ok(Math.abs((p.x/6.38+.5)-u)<1e-8);
    assert.ok(Math.abs((p.z/4.36+.5)-v)<1e-8);
    const hits=heightsAt(p.x,p.z);
    assert.ok(hits.some(hit=>hit.material===2 && Math.abs(hit.y-p.y)<.05),'floor at vertex '+i);
    assert.ok(!hits.some(hit=>hit.y>p.y+.36),'free headroom at vertex '+i);
  });
});

test('each fictional station pairs a location on the line with an actual recessed light',()=>{
  assert.deepEqual(mesh.stations.map(station=>station.id),['graft','lobo','avo','console']);
  assert.equal(mesh.lamps.length,4);
  mesh.stations.forEach((station,i)=>{
    const point=mesh.path[station.pathIndex],lamp=mesh.lamps[i];
    assert.equal(station.x,point.x);
    assert.equal(station.y,point.y);
    assert.equal(station.z,point.z);
    assert.ok(Math.hypot(lamp.x-station.x,lamp.z-station.z)>.35);
    const hits=heightsAt(lamp.x,lamp.z);
    assert.ok(hits.some(hit=>hit.y>lamp.y+.25 && hit.material===0),'stone canopy over station '+station.id);
    assert.ok(hits.some(hit=>hit.y>lamp.y && hit.y<.65 && hit.material===1),'carved alcove ceiling at station '+station.id);
  });
});
