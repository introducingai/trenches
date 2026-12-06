import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {edition,archivedEdition,metadata,planSvg} from '../web/edition.mjs';
import {kenanUnits} from '../web/kenan-study.mjs';
import {sculptureGlb} from '../web/edition-glb.mjs';
import {buildRelief} from '../web/relief-geometry.mjs';
import {fresh,toggle,advance,project} from '../engine.mjs';
function pointInSlab({x,z},outline) {
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++){
    const [ax,az]=outline[j],[bx,bz]=outline[i];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;
  }
  return inside;
}
test('all 4000 births retain their family and resident, with distinct walks on the slab',()=>{
  const profiles=new Set(), groups=new Set(),counts=[0,0,0,0];
  for(let id=1;id<=4000;id++){
    const e=edition(id);
    assert.equal(e.family,(((id-1)*2389+1637)%4096)>>10);
    assert.equal(e.resident.slot,['graft','lobo','avo','console'][(id-1)%4]);
    counts[e.family]++;
    assert.ok(e.path.every(p=>pointInSlab(p,e.silhouette)), 'route on slab '+id);
    if(e.family===1)groups.add(e.sourceSelection.id);
    profiles.add(createHash('sha256').update(JSON.stringify(e.path)).digest('hex'));
  }
  assert.deepEqual(counts,[1000,1000,1000,1000]);
  assert.equal(groups.size,4);
  assert.equal(profiles.size,4000);
  for(const id of [0,-1,4001,1.5])assert.throws(()=>edition(id));
});
test('the founding cabinet changes only the 56 audited seed assignments',()=>{
  const changed=[];
  for(let id=1;id<=4000;id++){
    const {catalogueVersion,...current}=edition(id,2),old=archivedEdition(id);
    assert.equal(catalogueVersion,2);
    if(current.shapeSeed===old.shapeSeed){assert.deepEqual(current,old);continue;}
    changed.push([id,current.shapeSeed]);
    for(const key of ['id','family','resident','stone','width','depth','module','pieces','bends'])
      assert.deepEqual(current[key],old[key]);
    assert.notEqual(planSvg(current),planSvg(old));
  }
  assert.equal(changed.length,56);
  assert.equal(createHash('sha256').update(JSON.stringify(changed)).digest('hex'),'9a9d203b86120ea3868bb3dc092f658a9a23d4803921b885624b7d1ef6fff64f');
  const current=edition(1357,2),old=edition(1357,1);
  assert.equal(metadata(current).properties.catalogueVersion,2);
  assert.deepEqual(old,archivedEdition(1357));
  assert.throws(()=>edition(1357,4),/catalogue version/);
});
test('each pigment catalogue record preserves its founding shape and identifies the plan and material',()=>{
  const counts=new Map();
  for(let id=1;id<=4000;id++){
    const e=edition(id), {pigment,catalogueVersion,...identity}=e;
    const {catalogueVersion:foundingVersion,...founding}=edition(id,2);
    assert.equal(foundingVersion,2);assert.equal(catalogueVersion,3);
    assert.deepEqual(identity,founding);
    const record=metadata(e);
    const plan=atob(record.image.split(',')[1]);
    assert.equal(plan,planSvg(e));
    assert.ok([pigment.surface,pigment.seam,pigment.edge,pigment.floor,pigment.ink].every(color=>plan.includes(color)));
    assert.deepEqual(record.properties.pigment,pigment);
    for(const [key,value] of [['Pigment',pigment.name],['Pigment origin',pigment.origin]])
      assert.ok(record.attributes.some(attribute=>attribute.trait_type===key && attribute.value===value));
    counts.set(pigment.name,1+(counts.get(pigment.name)??0));
  }
  assert.equal(edition(3).pigment.name,'Acid Press');
  assert.deepEqual(Object.fromEntries(counts),{'Acid Press':1334,Ultraviolet:1333,'Solar Ink':1333});
});
test('all three pigments reach the sculpture mesh and portable GLB',()=>{
  for(const id of [1,2,3]){
    const e=edition(id),mesh=buildRelief(e),old=buildRelief(edition(id,2));
    assert.deepEqual(mesh.positions,old.positions);assert.deepEqual(mesh.normals,old.normals);
    assert.notDeepEqual(mesh.colors,old.colors);
    assert.ok(mesh.colors.every(channel=>channel>=0 && channel<=1));
    const crown=mesh.materials.indexOf(0)*3;
    const rgb=[1,3,5].map(i=>parseInt(e.pigment.surface.slice(i,i+2),16));
    const scale=mesh.colors[crown]/rgb[0];
    for(let i=1;i<3;i++)assert.ok(Math.abs(mesh.colors[crown+i]-rgb[i]*scale)<1e-5);
    const bytes=sculptureGlb(mesh,e),length=new DataView(bytes.buffer).getUint32(12,true);
    const gltf=JSON.parse(new TextDecoder().decode(bytes.subarray(20,20+length)));
    assert.deepEqual(gltf.extras.pigment,e.pigment);
  }
});
test('both historical press versions replay four revised IDs against their original goldens',async()=>{
  const first=await import('../web/original-game.mjs'),second=await import('../web/original-game-v2.mjs');
  const options={editionIds:[1357,298,3091,416],seed:3};
  for(const [game,hash] of [[first,'fdd568e1ae24da84d43fbd7b825624e3173e1f323bbe387a12b014166e119232'],
    [second,'8e17cb28b62f4653ba9eee64b6598e26a6548ec902820e4d2457f2be2d73fd4f']]){
    assert.equal(createHash('sha256').update(JSON.stringify(game.originalRound(options))).digest('hex'),hash);
  }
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

test('a court carries unit names, observed distance ratios, dimensions and citations into the exports',()=>{
  for(const id of [1467,3003]){
    const e=edition(id),rooms=e.windows;
    assert.deepEqual(rooms.map(w=>w.sourceUnit),e.sourceSelection.units);
    let scale;
    for(const [i,room] of rooms.entries()){
      const observed=kenanUnits[room.sourceUnit], aspect=observed.sizeM[0]/observed.sizeM[1];
      assert.ok(Math.min(Math.abs(room.w/room.h-aspect),Math.abs(room.h/room.w-aspect))<1e-8);
      if(!i)continue;
      const first=kenanUnits[rooms[0].sourceUnit];
      const ratio=Math.hypot(room.x-rooms[0].x,room.z-rooms[0].z)/Math.hypot(observed.x-first.x,observed.z-first.z);
      scale??=ratio;
      assert.ok(Math.abs(scale-ratio)<1e-8);
    }
    const packet=metadata(e).properties;
    assert.equal(packet.schema,'trenches/sculpture-study/3');
    assert.ok(packet.evidence.url.endsWith('#page=21'));
    assert.deepEqual(packet.sourceSelection.units,e.sourceSelection.units);
    const binary=sculptureGlb(buildRelief(e),e);
    const chunkLength=new DataView(binary.buffer).getUint32(12,true);
    const gltf=JSON.parse(new TextDecoder().decode(binary.subarray(20,20+chunkLength)));
    assert.deepEqual(gltf.extras.sourceSelection,packet.sourceSelection);
  }
});

test('previously near-identical siblings now carve different floors and walks',()=>{
  for(const [leftId,rightId] of [[3,2563],[3003,1467]]){
    const a=buildRelief(edition(leftId)),b=buildRelief(edition(rightId));
    const fa=floorMask(a),fb=floorMask(b);
    const intersection=[...fa].filter(key=>fb.has(key)).length;
    assert.ok(intersection/(fa.size+fb.size-intersection)<.65);
    assert.notDeepEqual(a.stations.map(s=>s.pathIndex),b.stations.map(s=>s.pathIndex));
    const walkDifference=a.path.reduce((sum,p,i)=>sum+Math.hypot(p.x-b.path[i].x,p.z-b.path[i].z),0)/a.path.length;
    assert.ok(walkDifference>.7);
    for(const mesh of [a,b]){
      const indices=mesh.stations.map(s=>s.pathIndex).sort((x,y)=>x-y);
      for(let i=1;i<indices.length;i++)assert.ok(indices[i]-indices[i-1]>=6);
    }
  }
});

test('a chosen fragment follows its posting at the next boundary',()=>{
  const state=fresh(0,[]);
  toggle(state,'avo',true,0,3);
  const carry={work:1,entry:'entry-1',asset:'trollface.png'};
  const slot=()=>project(state).roster.find(s=>s.id==='avo');
  toggle(state,'avo',true,1,3,carry);
  assert.equal(slot().carry,null);
  assert.deepEqual(slot().nextCarry,carry);
  assert.throws(()=>toggle(state,'avo',true,2,3,{...carry,asset:'bad/path'}));
  assert.deepEqual(slot().nextCarry,carry);
  advance(state,state.closesAt);
  assert.deepEqual(slot().carry,carry);
  toggle(state,'avo',true,state.observedAt,7);
  assert.equal(slot().nextCarry,null);
});
