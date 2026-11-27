import test from 'node:test';
import assert from 'node:assert/strict';
import {composeScene,readMethod,remember} from '../web/cut-room-tools.mjs';
import {materials as office} from '../web/office-kit.mjs';
import {materials} from '../web/studio-kit.mjs';
const briefs=['Give a rumor somewhere to sleep.','Leave room for a missing regular at the table.',
  'Pass the notice to the next resident.','Mend the last owner’s print.',
  'Broadcast an apology to the empty seats.','Print an eviction notice.'];
const roles=['vandal','splicer','billposter','captionist'];
const ids=new Map(materials.map(m=>[m.id,m]));
function play(role,editionId,fieldRound,prompt,history=[],studioKit){
  return composeScene(role,{}, {fieldRound,prompt,studioKit,seats:[{character:role,editionId,name:role}],history:{[role]:history}});
}
test('a different brief can change the actual editing procedure at a fixed seat and round',()=>{
  for(const [i,role] of roles.entries()){
    const methods=briefs.map(brief=>readMethod(play(role,i+1,3,brief)));
    assert.ok(new Set(methods).size>1,role);
  }
});
test('private kit materials, emoji and distinct strategies survive repeated rounds',()=>{
  const chosen=new Set();let emoji=0;
  for(const [i,role] of roles.entries()){
    let history=[];const moves=new Set();
    for(let round=1;round<=64;round++){
      const scene=play(role,i+1,round,briefs[(round-1)%briefs.length],history,'goblin');
      const memory=remember(scene);
      assert.notEqual(memory.method,history[0]?.method);
      moves.add(memory.method);history=[memory,...history].slice(0,2);
      assert.ok(scene.nodes.length<80&&scene.strokes.length<160);
      for(const n of scene.nodes){
        if(n.type==='text'){if(/\p{Extended_Pictographic}/u.test(n.text))emoji++;continue;}
        assert.equal(ids.get(n.materialAssetId)?.url,n.assetUrl);
        chosen.add(n.materialAssetId);
      }
    }
    assert.equal(moves.size,4);
  }
  assert.ok(emoji>100);assert.ok(chosen.size>60);
  for(const family of ['Milady','Remilio','BAYC','Penguin','Wojak','Trollface']){
    assert.ok([...chosen].some(id=>ids.get(id).name.includes(family)),family);
  }
  console.log('256 composed scenes used '+chosen.size+' of '+ids.size+' native assets, with '+emoji+' emoji stamps.');
});

test('each commission selects one original kit for the entire roster',()=>{
  const allowed=new Map(office.map(m=>[m.id,m.url]));
  const picked=new Set();
  for(let round=1;round<=64;round++){
    for(const [i,role] of roles.entries()){
      const scene=play(role,i+1,round,'Print an office notice about a missing receipt.');
      for(const n of scene.nodes.filter(n=>n.type==='asset')){
        assert.equal(allowed.get(n.materialAssetId),n.assetUrl);
        picked.add(n.materialAssetId);
      }
      const rumor=play(role,i+1,2,briefs[0]);
      assert.ok(rumor.nodes.filter(n=>n.type==='asset').every(n=>ids.get(n.materialAssetId)?.url===n.assetUrl));
    }
  }
  console.log('Office brief: '+picked.size+' of '+allowed.size+' native assets used.');
  assert.ok(office.some(m=>m.category==='office-objects'&&picked.has(m.id)));
});
