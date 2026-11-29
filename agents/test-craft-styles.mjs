import assert from 'node:assert/strict';
import {test} from 'node:test';
import {dressResident} from '../cut-room/public/print-styles/crafts.mjs';

const commission={fieldRound:123,decisionSeed:'private seed',seats:[{character:'vandal',editionId:852}]};
const sample={nodes:[{type:'asset',category:'backgrounds'},{type:'asset',category:'memes'},
  {type:'text',text:'WHO LEFT THE KEY?'},{type:'text',text:'🪡'}],strokes:[]};
const opening=(role)=>dressResident(sample,{role,commission});
test('each craft treats its own part of the editable scene',()=>{
  assert.equal(opening('billposter').scene.nodes[1].style.id,'line-pull');
  assert.equal(opening('billposter').scene.nodes[2].style.id,'slogan-block');
  assert.equal(opening('vandal').scene.nodes[1].style.id,'stencil-spray');
  assert.equal(opening('captionist').scene.nodes[2].style.id,'slogan-block');
  assert.equal(opening('splicer').scene.style.params.offset,3);
  assert.equal(opening('splicer').scene.style.id,'spot-ink');
  assert.equal(opening('captionist').scene.nodes[3].style,undefined);
  assert.equal(sample.nodes[1].style,undefined);
});
test('grain and registration are repeatable, with private credit excluded',()=>{
  const {scene}=opening('vandal');
  assert.deepEqual(opening('vandal').scene,scene);
  assert.doesNotMatch(JSON.stringify(scene),/vandal|private seed|editionId|character/i);
  assert.notEqual(dressResident(sample,{role:'vandal',commission:{...commission,fieldRound:124}}).scene.nodes[1].style.seed,
    scene.nodes[1].style.seed);
});
test('halfway rules can change treatment, or keep the same grain',()=>{
  const {scene}=opening('vandal');
  for(const [rule,id] of [['Add one caption graft.','slogan-block'],['Make the image look older.','stitch'],
    ['Make it more cursed.','deep-fry'],['Remove all green.','spot-ink']]){
    const revision=dressResident(scene,{role:'vandal',commission,rule});
    assert.equal(revision.choice.id,id);
    assert.equal(revision.scene.nodes[1].style,undefined);
  }
  assert.equal(dressResident(scene,{role:'vandal',commission,rule:'Use one ink.'}).scene.style.params.inks,1);
  assert.deepEqual(dressResident(scene,{role:'vandal',commission,rule:'Move the prop.'}).scene,scene);
});
test('explicitly seeded sheet treatment survives revision and rejects unsupported versions',()=>{
  const override={id:'deep-fry',version:1,seed:52,params:{}};
  const {scene}=dressResident(sample,{role:'splicer',commission,override});
  assert.equal(scene.style.seed,52);
  assert.equal(scene.style.id,'deep-fry');
  assert.deepEqual(dressResident(scene,{role:'splicer',commission,rule:'stitch',override}).scene,scene);
  assert.throws(()=>dressResident(sample,{role:'splicer',commission,override:{...override,version:2}}));
});
