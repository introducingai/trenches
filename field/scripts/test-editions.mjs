import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {edition,metadata} from '../web/edition.mjs';
import {buildRelief} from '../web/relief-geometry.mjs';
import {fresh,toggle,advance,project} from '../engine.mjs';
test('all 4000 births have distinct carved centerlines',()=>{
  const profiles=new Set();
  for(let id=1;id<=4000;id++)profiles.add(createHash('sha256').update(JSON.stringify(edition(id).path)).digest('hex'));
  assert.equal(profiles.size,4000);
  for(const id of [0,-1,4001,1.5])assert.throws(()=>edition(id));
});
test('the birth profile drives mesh, route and exported print',()=>{
  for(const id of [1,2,3,4,4000]){
    const e=edition(id),mesh=buildRelief(e);
    assert.deepEqual(mesh.path.map(({x,z})=>({x,z})),e.path);
    assert.ok(mesh.positions.every(Number.isFinite));assert.equal(mesh.stations.length,4);
    assert.equal(metadata(e).properties.edition,id);
  }
});
test('a repost takes effect at the boundary and an unrelated edition cannot rest it',()=>{
  const state=fresh(0,[]);toggle(state,'avo',true,0,3);toggle(state,'avo',true,1,7);
  assert.throws(()=>toggle(state,'avo',false,2,3));
  const slot=()=>project(state).roster.find(x=>x.id==='avo');
  assert.equal(slot().editionId,3);assert.equal(slot().nextEditionId,7);
  advance(state,state.closesAt);assert.equal(slot().editionId,7);
});

// Sample the horizontal earthen triangles of the exported mesh. This catches a
// renderer silently continuing to carve the old path after the metadata changes.
function floorMask(mesh){
  const p=mesh.positions, mask=new Set(), step=.085;
  for(let i=0;i<p.length;i+=9){
    if(mesh.materials[i/3]!==2 || mesh.normals[i+1]<.5)continue;
    const ax=p[i],az=p[i+2],bx=p[i+3],bz=p[i+5],cx=p[i+6],cz=p[i+8];
    const d=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    for(let row=Math.ceil(Math.min(az,bz,cz)/step);row<=Math.floor(Math.max(az,bz,cz)/step);row++)
      for(let col=Math.ceil(Math.min(ax,bx,cx)/step);col<=Math.floor(Math.max(ax,bx,cx)/step);col++){
        const x=col*step,z=row*step;
        const a=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/d, b=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/d;
        if(a>=0 && b>=0 && a+b<=1)mask.add(col+row*100);
      }
  }
  return mask;
}
test('0003 and 3003 have recognisably different excavations in the actual meshes',()=>{
  const enclosure=edition(3),court=edition(3003);
  assert.equal(enclosure.form,'Returned enclosure');
  assert.equal(court.form,'Sounding court');
  assert.ok(court.windows.length>=4);
  const a=floorMask(buildRelief(enclosure)),b=floorMask(buildRelief(court));
  assert.ok(a.size>400 && b.size>400);
  const intersection=[...a].filter(k=>b.has(k)).length;
  assert.ok(intersection/(a.size+b.size-intersection)<.45);
  for(const e of [enclosure,court])assert.equal(metadata(e).properties.evidence.url,e.evidence.url);
});
