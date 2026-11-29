import test from 'node:test';
import assert from 'node:assert/strict';
import {sceneDiff} from './scene-diff.mjs';
import {composeScene, chooseRevision, revisePrint} from '../web/cut-room-tools.mjs';

const image=(id,x,asset='secret-vandal.svg')=>({id,type:'asset',x,y:500,width:100,height:120,assetUrl:asset,materialAssetId:asset});
const letters=(id,x,text)=>({id,type:'text',text,x,y:400,fontSize:24,fontFamily:'Arial',fill:'#333'});
const scene=(nodes=[],strokes=[])=>({version:1,width:1000,height:1000,background:'#fff',nodes,strokes});

test('shared identities describe content edits with safe, clipped normalized overlays',()=>{
  const opening=scene([image('resident-seat-7',40),letters('private-studio-node',525,'Captionist #0852')]);
  const revised=structuredClone(opening);
  Object.assign(revised.nodes[0],{x:280,width:200,scaleX:-1,rotation:10,grayscale:true});
  revised.nodes[1].text='Secret note from Captionist';
  const {caption,changes}=sceneDiff(opening,revised);
  assert.match(caption,/Lettering rewritten/);
  assert.deepEqual(changes[0].kinds,['moved','resized','re-inked','flipped','rotated']);
  assert.deepEqual(changes[0].before,{x:0,y:0.44,w:0.09,h:0.12});
  assert.deepEqual(changes[1].kinds,['rewritten']);
  assert.doesNotMatch(JSON.stringify({caption,changes}),/private|seat|vandal|Captionist|secret|#333|\.svg/i);
});

test('when surviving layers share UUIDs, replacing an image with a new copy is a removal + addition',()=>{
  const a=scene([image('gone',400),image('survives',800)]);
  const b=scene([image('new',410),image('survives',800)]);
  assert.deepEqual(sceneDiff(a,b).changes.map(c=>c.kinds),[['removed'],['added']]);
});

test('alternate layout UUIDs pair repeated kit assets and labels by identity/content then nearest position',()=>{
  const a=scene([image('a',100),image('b',900),letters('c',500,'First line')]);
  const b=scene([image('x',120),image('y',865),letters('z',505,'Second line')]);
  const {changes}=sceneDiff(a,b);
  assert.deepEqual(changes.map(c=>c.kinds),[['moved'],['moved'],['moved','rewritten']]);
  assert.ok(changes[0].after.x < changes[1].after.x);
  const far=sceneDiff(scene([letters('a',80,'First')]),scene([letters('b',920,'Unrelated')]));
  assert.deepEqual(far.changes.map(c=>c.kinds),[['removed'],['added']]);
});

test('brush, paper and overlaid image order remain visible in a revision',()=>{
  const a=scene([image('a',500),image('b',520)],[{id:'x',points:[10,10,60,80],size:6,color:'red'}]);
  const b=structuredClone(a);
  Object.assign(b.strokes[0],{points:[20,10,80,100],color:'blue',size:9});
  b.background='#999';
  b.nodes.reverse();
  const delta=sceneDiff(a,b);
  assert.deepEqual(delta.changes.map(c=>c.kinds),[['moved','resized','redrawn','re-inked'],['reordered'],['reordered'],['re-inked']]);
  assert.ok(delta.caption.length < 120);
});

test('refuses malformed geometry without echoing input in the error',()=>{
  assert.throws(()=>sceneDiff(scene(),scene([{type:'audio',id:'SECRET'}])),/Unknown canvas layer/);
  assert.throws(()=>sceneDiff(scene(),scene([{...image('a',100),width:NaN}])),/asset width/);
  assert.throws(()=>sceneDiff(scene(),scene([],[{color:'SECRET',points:[0,0,1],size:4}])),/Invalid brush path/);
});

test('actual composer produces stable surviving IDs on A and independent identities on B',()=>{
  const records=[];
  for (const role of ['vandal','splicer','billposter','captionist']) {
    const commission={fieldRound:9,studioKit:'goblin',prompt:'Who gets wall space?',seats:[{character:role,editionId:3}]};
    const a=composeScene(role,{},commission), b=composeScene(role,{},{...commission,candidate:'reply'});
    const ids=new Set([...a.nodes,...a.strokes].map(n=>n.id));
    assert.ok([...b.nodes,...b.strokes].every(n=>!ids.has(n.id)));
    for(const candidate of [a,b]) {
      const revision=revisePrint(candidate,'Flip the subject.', 'goblin',role);
      const actual=sceneDiff(a,revision), again=sceneDiff(a,revision);
      assert.deepEqual(actual,again);
      assert.ok(actual.changes.length > 0);
      assert.ok(actual.changes.length < a.nodes.length+b.nodes.length+a.strokes.length+b.strokes.length);
      assert.ok(actual.changes.every(c=>[c.before,c.after].filter(Boolean).every(box=>
        Object.values(box).every(v=>Number.isFinite(v)&&v>=0&&v<=1))));
      assert.doesNotMatch(JSON.stringify(actual), /vandal|splicer|billposter|captionist|\.svg|\/assets\//i);
    }
    const choice=chooseRevision(role,a,b,'Flip the subject.','goblin');
    const matched=choice.scene.nodes.filter(n=>ids.has(n.id)).length;
    records.push([choice.index,matched]);
    assert.equal(matched>0,choice.index===0);
  }
  assert.ok(records.some(([index])=>index===1));
  assert.ok(records.some(([index])=>index===0));
});
