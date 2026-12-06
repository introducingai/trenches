import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { localPress } from './press.mjs';
import { themeRequest } from './theme-service.mjs';
import { verifyThemeReceipt } from '../archive/theme-v1/theme-replay-v1.mjs';
import { makeThemeRegistry } from '../web/theme-registry.mjs';
import { themeRegistry } from '../web/theme-catalogue.mjs';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {verifyThemeRuntime} from '../scripts/theme-runtime.mjs';

function studio(t) {
  const db = new DatabaseSync(':memory:');t.after(()=>db.close());
  const store=localPress(db), origin='https://test.invalid', base=origin+'/api/themes';
  let time=Date.now();
  const send=(route,body,registry=themeRegistry,headers={})=>themeRequest(
    new Request(base+route,{...(body===undefined?{}:{method:'POST',body:JSON.stringify(body),headers:{Origin:origin,...headers}})}),
    store,registry,()=>time);
  return {db,send,advance:()=>{time+=86400001;}};
}
test('two trial commissions publish only earned work and replay from archived components after retirement',async t=>{
  const {send,db}=studio(t);
  const {themes}=await (await send('')).json();
  assert.ok(themes.find(t=>t.id==='founding-season'));
  assert.ok(themes.find(t=>t.id==='after-the-last-ferry'));
  const removed={list:()=>[]};
  for(const theme of themes) {
    const inputs={themeId:theme.id,briefId:theme.briefs[0].id,requestKey:crypto.randomUUID(),templateId:'strip'};
    if(theme.loadouts.length>4)inputs.loadoutIds=theme.loadouts.slice(-4).map(l=>l.id);
    const first=await send('/start',inputs);
    assert.equal(first.status,201);
    const draft=await first.json(),auth={id:draft.id,key:draft.key};
    assert.equal(draft.phase,'draft');assert.equal(draft.rule,undefined);
    assert.deepEqual(draft.entries.map(e=>Object.keys(e).sort()),Array(4).fill(['draft','seat']));
    assert.equal((await send('/results/'+draft.id)).status,404);
    assert.deepEqual(await (await send('/start',inputs,removed)).json(),draft);
    assert.equal((await send('/start',{...inputs,templateId:'notice'})).status,409);
    assert.equal((await send('/revise',{...auth,key:crypto.randomUUID()})).status,403);
    assert.equal((await send('/vote',{...auth,picks:['A','B','C']})).status,409);

    let revise=auth;
    if(theme.interaction?.halfway==='visitor-choice'){
      assert.equal(draft.ruleOptions.length,2);
      assert.ok(draft.ruleOptions.every(r=>r.text&&r.id));
      assert.notEqual(draft.ruleOptions[0].id,draft.ruleOptions[1].id);
      assert.equal((await send('/revise',auth,removed)).status,400);
      assert.equal((await send('/revise',{...auth,ruleId:'invented'},removed)).status,400);
      revise={...auth,ruleId:draft.ruleOptions[1].id};
    }else{
      assert.equal(draft.ruleOptions,undefined);
      assert.equal((await send('/revise',{...auth,ruleId:'invented'},removed)).status,400);
    }
    const [revision,duplicate]=await Promise.all([send('/revise',revise,removed),send('/revise',revise,removed)]);
    assert.equal(revision.status,200);
    const revised=await revision.json();
    assert.deepEqual(revised,await duplicate.json());assert.equal(revised.phase,'revised');
    assert.ok(revised.rule);assert.deepEqual(revised.entries.map(({draft,seat})=>({draft,seat})),draft.entries);
    for(const e of revised.entries)assert.deepEqual(Object.keys(e).sort(),['draft','recipe','seat']);
    assert.equal((await send('/vote',{...auth,picks:['A','A','A']})).status,400);
    const picks=['C','A','B'],other=['B','A','C'];
    const [commit,competing]=await Promise.all([send('/vote',{...auth,picks},removed),send('/vote',{...auth,picks:other},removed)]);
    assert.deepEqual([commit.status,competing.status].sort(),[200,409]);
    const result=await (commit.status===200?commit:competing).json();
    const recorded=result.record.votes.find(v=>v.seat==='guest').picks;
    assert.deepEqual(await (await send('/vote',{...auth,picks:recorded},removed)).json(),result);
    assert.deepEqual(await (await send('/results/'+draft.id)).json(),result);
    assert.equal(result.record.theme.author,theme.author);
    if(draft.ruleOptions){
      assert.equal(revised.ruleId,revise.ruleId);
      assert.deepEqual(result.record.halfwayChoice,{mode:'visitor-choice',offers:draft.ruleOptions,chosen:revise.ruleId});
      assert.equal((await send('/revise',{...auth,ruleId:draft.ruleOptions[0].id})).status,409);
    }
    for(const e of result.record.entries){
      assert.ok(e.credits.scene);assert.ok(e.credits.loadout);assert.equal(e.templateId,'strip');
      assert.equal(e.halfway.alternatives[e.halfway.selected].recipe,e.recipe);
    }
    const snapshot=await (await send('/bundles/'+result.record.bundleSha256)).json();
    assert.equal(await verifyThemeReceipt(result,snapshot),true);
    assert.equal((await (await send('/replay/'+draft.id,undefined,removed)).json()).verified,true);
    const changed=structuredClone(result);
    changed.record.entries[0].credits.scene='Anonymous';
    changed.receiptSha256='0x'+createHash('sha256').update(JSON.stringify(changed.record)).digest('hex');
    await assert.rejects(verifyThemeReceipt(changed,snapshot),/replay/);
    const substitute=structuredClone(snapshot);substitute.objects.find(o=>o.kind==='theme').author='Another writer';
    await assert.rejects(verifyThemeReceipt(result,substitute));
    const {items}=await (await send('/archive')).json();
    assert.equal(items[0].id,draft.id);assert.deepEqual(items[0].winners.map(w=>w.seat),result.record.winners);
  }
  const archive=await (await send('/archive')).json();
  assert.equal(archive.items.length,2);
  const earlier=await (await send('/archive?before='+archive.items[0].trialRound)).json();
  assert.deepEqual(earlier.items,archive.items.slice(1));
  assert.equal(db.prepare('SELECT count(*) AS n FROM theme_bundles').get().n,2);
});
test('new theme requests protect stage, inputs, origin and a pending round’s lifetime',async t=>{
  const {send,advance}=studio(t);
  const {themes}=await (await send('')).json(), theme=themes[0];
  const fields={themeId:theme.id,briefId:theme.briefs[0].id};
  for(const extras of [{pins:[]},{version:0.25},{templateId:'bad'},{loadoutIds:['a','b','c','d']},{loadoutIds:[]},{requestKey:'short'}]){
    assert.equal((await send('/start',{...fields,...extras})).status,400);
  }
  assert.equal((await send('/start',fields,themeRegistry,{Origin:'https://other.invalid'})).status,403);
  assert.equal((await send('/start',{...fields,title:'x'.repeat(2048)})).status,413);
  assert.equal((await send('/archive?before=-1')).status,400);
  assert.equal((await send('/start',fields,{list:()=>[]})).status,400);
  const round=await (await send('/start',fields)).json();advance();
  assert.equal((await send('/revise',{id:round.id,key:round.key})).status,410);
  assert.equal((await send('/vote',{id:round.id,key:round.key,picks:['A','B','C']})).status,410);
  assert.deepEqual((await (await send('/archive')).json()).items,[]);
});
test('a new pack revision can pin a new template and author, while retired revisions still finish',async t=>{
  const {send}=studio(t);
  const src=themeRegistry.bundle('after-the-last-ferry');
  const originals=themeRegistry.records(src.pins);
  const strip2={...src.templates.find(t=>t.id==='strip'),version:2,title:'Second strip'};
  const clerk2={...src.loadouts.find(l=>l.id==='night-clerk'),version:2,author:'Second night editor',templates:['strip@2']};
  const theme2={...src.theme,version:2,author:'Second writer',templates:[...src.theme.templates,'strip@2'],
    loadouts:[...src.theme.loadouts,'night-clerk@2']};
  const objects=[...originals,strip2,clerk2,theme2];
  const key=o=>o.kind+'/'+o.id+'@'+o.version;
  const states=Object.fromEntries(objects.map(o=>[key(o),'trial']));
  const library=makeThemeRegistry({objects,states});
  const config=await (await send('',undefined,library)).json();
  assert.deepEqual(config.themes.map(t=>t.version).sort(),[1,2]);
  assert.ok(config.themes.find(t=>t.version===2).templates.some(t=>t.ref==='strip@2'));
  const origin={themeId:src.theme.id,briefId:src.theme.briefs[0].id};
  assert.equal((await send('/start',{...origin,version:7},library)).status,400);
  assert.equal((await send('/start',{...origin,version:1,templateId:'strip@2'},library)).status,400);
  const open=await (await send('/start',{...origin,templateId:'strip@2',
    loadoutIds:['vandal@1','splicer','billposter','night-clerk@2']},library)).json();
  assert.equal(open.theme.version,2);
  const later=makeThemeRegistry({objects,states:{...states,[key(theme2)]:'retired'}});
  assert.equal((await send('/start',{...origin,version:2},later)).status,400);
  const draftDependency=makeThemeRegistry({objects,states:{...states,[key(clerk2)]:'draft'}});
  assert.equal((await send('/start',{...origin,version:2},draftDependency)).status,400);
  const auth={id:open.id,key:open.key};
  const competing=await Promise.all(open.ruleOptions.map(opt=>send('/revise',{...auth,ruleId:opt.id},later)));
  assert.deepEqual(competing.map(x=>x.status).sort(),[200,409]);
  const result=await (await send('/vote',{...auth,picks:['A','C','D']},later)).json();
  assert.equal(result.record.theme.author,'Second writer');
  assert.equal(result.record.entries.find(e=>e.loadoutId==='night-clerk@2').credits.loadout,'Second night editor');
  assert.ok(result.record.entries.every(e=>e.templateId==='strip@2'));
  assert.equal((await (await send('/replay/'+open.id,undefined,later)).json()).verified,true);
});

test('the historical v1 runtime and Ferry specimen rebuild from the retained snapshot',async ()=>{
  verifyThemeRuntime();
  const read=file=>JSON.parse(readFileSync(new URL('../fixtures/themes/'+file,import.meta.url),'utf8'));
  const receipt=read('ferry-strip-receipt.json');
  const bundle=read('ferry-strip-bundle.json');
  assert.equal(await verifyThemeReceipt(receipt,bundle),true);
});
