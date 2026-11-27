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
