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

test('the same decision seed and inherited layer produce distinct room layouts and blind drafts',async()=>{
  const {revisePrint}=await import('../web/cut-room-tools.mjs');
  const fragment=materials.find(m=>m.name==='Trollface Cutout');
  const sceneFor=(id,candidate='span')=>composeScene('billposter',{},{
    stageRumor:false,prompt:'Give a rumor somewhere to sleep.',fieldRound:3,decisionSeed:19,candidate,
    inherited:{motif:'chair'},seats:[{character:'billposter',editionId:id,parent:{assetUrl:fragment.url}}]
  });
  const first=sceneFor(3),second=sceneFor(3003),reply=sceneFor(3,'reply');
  for(const s of [first,second,reply]){
    assert.ok(s.nodes.some(n=>n.assetUrl===fragment.url));
    assert.ok(s.nodes.some(n=>n.text==='RESERVED'));
    assert.ok(s.nodes.every(n=>!/(TRENCH \d|BILLPOSTER|FIELD \d)/i.test(n.text??'')));
    assert.equal(readMethod(s),readMethod(first));
  }
  assert.deepEqual(first.nodes.map(n=>n.name??n.text),second.nodes.map(n=>n.name??n.text));
  assert.notDeepEqual(first.nodes.map(n=>[n.x,n.y]),second.nodes.map(n=>[n.x,n.y]));
  assert.notDeepEqual(first.nodes.map(n=>[n.x,n.y]),reply.nodes.map(n=>[n.x,n.y]));
  const before=structuredClone(reply),final=revisePrint(reply,'Flip one face horizontally.','goblin');
  assert.deepEqual(reply,before);
  assert.ok(final.nodes.some(n=>n.scaleX===-1));
});

test('the Billposter rumor uses an echo behind the corner and a second witness across the court',()=>{
  const stage=id=>composeScene('billposter',{},{
    stageRumor:true,prompt:'Give a rumor somewhere to sleep.',fieldRound:1,decisionSeed:3,
    seats:[{character:'billposter',editionId:id}]
  });
  const bend=stage(3),court=stage(3003);
  const cast=s=>s.nodes.filter(n=>n.type==='asset').map(n=>n.assetUrl);
  const lines=s=>s.nodes.filter(n=>n.type==='text').map(n=>n.text);
  assert.deepEqual(lines(bend),['MY SOURCE?','MY OWN ECHO.']);
  assert.deepEqual(lines(court),['WHO TOLD YOU?','YOU DID.']);
  assert.equal(cast(bend)[0],cast(court)[0]);
  assert.equal(cast(bend)[0],cast(bend)[1]);
  assert.notEqual(cast(court)[0],cast(court)[1]);
});

test('256 revised prints clear every caption and printed slip in both drafts and the submission',async()=>{
  const {chooseRevision}=await import('../web/cut-room-tools.mjs');
  const {inkBounds,printedSlip}=await import('../web/print-legibility.mjs');
  const {edition,archivedEdition}=await import('../web/edition.mjs');
  const rules={
    goblin:['Use at least one face organ.','Use exactly two chain organs.','Invert one object.','Add a censor bar.',
      'Make the image look like a medical warning.','Add one caption graft.','Flip one face horizontally.','Make the chart the villain.'],
    office:['Add one error popup.','Use at least one office object.','Add a fake warning label.',
      'Make the image look older.','Remove all green.','Add a red censor bar.','Include exactly one chart object.']
  };
  const layouts={},history={},carries={},families=new Set(),actions=new Set();
  const split={goblin:0,office:0};
  let checked=0;
  for(let round=1;round<=64;round++){
    const kit=round%2?'goblin':'office',catalog=kit==='office'?office:materials;
    const rule=rules[kit][split[kit]++%rules[kit].length];
    for(const [i,role] of roles.entries()){
      const serial=1+((round*61+i*887)%4000);
      families.add(edition(serial).family);
      const previous=history[role]??[];
      const plan={prompt:briefs[round%briefs.length],studioKit:kit,fieldRound:round,
        inherited:{motif:['bowl','chair','banner','radio'][round%4]},history:{[role]:previous},
        seats:[{editionId:serial,character:role,parent:{assetUrl:catalog.find(x=>x.name==='Trollface Cutout').url}}]};
      const draft=composeScene(role,{},plan),reply=composeScene(role,{},{...plan,candidate:'reply'});
      const {scene,index,scores,action}=chooseRevision(role,draft,reply,rule,kit);
      actions.add(action);
      assert.equal(scores[index],Math.max(...scores));
      (layouts[role]??=[0,0])[index]++;
      const memory=remember(scene);(carries[role]??=[0,0])[Number(memory.carried)]++;
      history[role]=[memory,...previous].slice(0,2);
      for(const artwork of [draft,reply,scene]){
        for(const [j,n] of artwork.nodes.entries()){
          if(n.type!=='text'&&!printedSlip(n))continue;
          const a=inkBounds(n);
          assert.ok(a.l>=0&&a.r<=1080&&a.t>=0&&a.b<=1080);
          for(const [k,m] of artwork.nodes.entries()){
            if(k===j)continue;
            const b=inkBounds(m);
            assert.ok(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t,role+' '+rule+' '+(n.text??n.name));
          }
        }
      }
      if(rule.includes('two chain'))assert.equal(scene.nodes.filter(n=>n.category==='crypto-objects').length,2);
      if(rule.includes('one chart'))assert.equal(scene.nodes.filter(n=>n.name==='Red Candle Chart').length,1);
      checked++;
    }
  }
  assert.equal(checked,256);assert.equal(actions.size,4);assert.equal(families.size,4);
  for(const role of roles)assert.ok([...layouts[role],...carries[role]].every(n=>n>0),role);
  console.log('256 final prints and 512 drafts, all 15 halftime rules; chosen A/B',layouts,'declined/carried',carries);
});

test('four hands answer the same chart rule with four visible edits',async()=>{
  const {chooseRevision}=await import('../web/cut-room-tools.mjs');
  const results={};
  for(const role of roles){
    const plan={prompt:briefs[0],fieldRound:3,decisionSeed:19,inherited:{motif:'bowl'},
      seats:[{character:role,editionId:3}]};
    const recipe={[role]:['','RUMOR','TO LET.','','']};
    const draft=composeScene(role,recipe,plan),reply=composeScene(role,recipe,{...plan,candidate:'reply'});
    results[role]=chooseRevision(role,draft,reply,'Make the chart the villain.','goblin').scene;
  }
  assert.ok(results.vandal.nodes.some(n=>n.name==='Censor Bar'&&n.rotation<0));
  assert.ok(results.vandal.nodes.some(n=>/candle/i.test(n.name)&&n.inverted));
  assert.equal(results.splicer.strokes.filter(s=>s.size===116).length,2);
  assert.ok(results.billposter.nodes.some(n=>n.name==='Liquidation Stamp'));
  assert.ok(results.billposter.strokes.some(s=>s.color==='#f8e8ca'&&s.points.length===26));
  assert.ok(results.captionist.nodes.some(n=>n.text==='WHO MOVED THE AXIS?'));
  const count=Object.values(results).filter(scene=>remember(scene).carried).length;
  assert.ok(count>0&&count<4);
});
test('impossible type is rejected and a surviving alternative can still win',async()=>{
  const {chooseRevision}=await import('../web/cut-room-tools.mjs');
  const {UnreadablePrint}=await import('../web/print-legibility.mjs');
  const draft=play('captionist',4,3,briefs[1]);
  const covered={...draft,nodes:[...structuredClone(draft.nodes),{
    ...draft.nodes.find(n=>n.type==='asset'),category:'backgrounds',x:540,y:540,width:4000,height:4000
  }]};
  const args=['Flip one face horizontally.','goblin'];
  assert.equal(chooseRevision('captionist',covered,draft,...args).index,1);
  assert.equal(chooseRevision('captionist',draft,covered,...args).index,0);
  assert.throws(()=>chooseRevision('captionist',covered,covered,...args),UnreadablePrint);
});
test('the House printer gets two distinct arrangements on its open sheet',()=>{
  const plan={prompt:briefs[0],fieldRound:1,seats:[{character:'vandal',editionId:null}]};
  const span=composeScene('vandal',{},plan),reply=composeScene('vandal',{},{...plan,candidate:'reply'});
  assert.deepEqual(span.nodes.map(n=>n.name??n.text),reply.nodes.map(n=>n.name??n.text));
  assert.notDeepEqual(span.nodes.map(n=>[n.x,n.y]),reply.nodes.map(n=>[n.x,n.y]));
});

test('native stage follows the edition trace, measured court openings and slot endpoints',async()=>{
  const {printSite,siteInk,courtPanels}=await import('../web/print-room.mjs');
  const {edition,archivedEdition}=await import('../web/edition.mjs');
  const {createHash}=await import('node:crypto');
  const digest=createHash('sha256');
  for(let i=1;i<=4000;i++){
    const e=edition(i);
    const {geometry}=printSite(e);
    const archived=printSite(archivedEdition(i));
    digest.update(JSON.stringify([i,archived.kind,archived.label,archived.split,archived.reverse,archived.tilt])+'\n');
    assert.deepEqual(geometry.route[0],[.5+e.path[0].x*.137,.5+e.path[0].z*.137]);
    assert.equal(geometry.openings.length,e.windows.length);
    assert.equal(geometry.slots.length,e.slots.length);
  }
  assert.equal(digest.digest('hex'),'a336d5593dc43aac95109ac4ff32b8d048de5cd967c15a78b8ef8b10729e846b');
  const scene=id=>composeScene('billposter',{},{
    prompt:'Give a rumor somewhere to sleep.',fieldRound:1,decisionSeed:3,seats:[{character:'billposter',editionId:id}]
  });
  const horizontal=scene(3003),vertical=scene(1467);
  const actors=s=>s.nodes.filter(n=>n.type==='asset');
  assert.deepEqual(actors(horizontal).map(n=>n.assetUrl),actors(vertical).map(n=>n.assetUrl));
  const vector=s=>{const [a,b]=actors(s);return [Math.abs(b.x-a.x),Math.abs(b.y-a.y)];};
  const [hx,hy]=vector(horizontal),[vx,vy]=vector(vertical);
  assert.ok(hx>2*hy&&vy>2*vx);
  for(const id of [3003,1467]){
    const site=printSite(edition(id)),ink=siteInk(site);
    const expected=site.geometry.route.map(p=>p.map(v=>Math.round(v*1080)));
    const n=Math.ceil((expected.length-1)/42);
    const observed=ink.slice(0,n).flatMap((s,i)=>i?s.points.slice(2):s.points);
    assert.deepEqual(observed,expected.flat());
    assert.deepEqual(courtPanels(site,true),courtPanels(site,false).toReversed());
    assert.ok(!Object.hasOwn(site.geometry.openings[0],'sourceUnit'));
  }
});

test('older five-slot caption recipes print only the same anonymous setup and reply as current drafts',()=>{
  const plan={prompt:'Who checks the cupboard?',fieldRound:2,seats:[{character:'vandal',editionId:1}]};
  const ink=recipe=>composeScene('vandal',{vandal:recipe},plan).nodes.filter(n=>n.type==='text').map(n=>n.text);
  const current=ink(['HELLO','AGAIN']);
  assert.deepEqual(ink(['THE BEND / VANDAL','HELLO','AGAIN','ED. 0002','OLD FOOTER']),current);
  assert.ok(current.includes('HELLO'));
  assert.ok(!current.some(line=>/THE BEND|VANDAL|ED\. 0002|OLD FOOTER/.test(line)));
});
