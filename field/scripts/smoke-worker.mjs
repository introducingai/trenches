import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import {createHash} from 'node:crypto';
import {originalGameRound,originalResult,originalRoles,renderRecipe,resultVersion} from '../web/press-versions.mjs';
import { readFile } from 'node:fs/promises';
import worker from '../dist/server/index.js';
import {verifyThemeReceipt} from '../archive/theme-v1/theme-replay-v1.mjs';
import { atlas } from '../web/atlas-records.mjs';
import { studies } from '../web/characters-studies.mjs';

const sqlite = new DatabaseSync(':memory:');
sqlite.exec(await readFile('drizzle/0000_field_archive.sql','utf8'));
sqlite.exec(await readFile('drizzle/0001_chamber_wall.sql','utf8'));
const db = {prepare(sql) {
  function stmt(params=[]) {
    return {
      bind: (...values) => stmt(values),
      first: () => sqlite.prepare(sql).get(...params),
      run: () => ({meta:sqlite.prepare(sql).run(...params)}),
      all: () => ({results:sqlite.prepare(sql).all(...params)})
    };
  }
  return stmt();
}, async batch(items) {
  sqlite.exec('BEGIN');
  try {const out=items.map(i=>i.run());sqlite.exec('COMMIT');return out;}
  catch(error){sqlite.exec('ROLLBACK');throw error;}
}};
async function get(path,form) {
  return worker.fetch(new Request('https://stage.invalid'+path,form ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(form)} : undefined),{DB:db});
}
const originalFetch = globalThis.fetch;
try {
  globalThis.fetch = async url => {
    assert.equal(url, 'https://archipelago-foundry.z3c4.chatgpt.site/');
    return new Response('<!doctype html><head></head><div id="root"></div>', { headers: { 'content-type': 'text/html' } });
  };
  const entry = await get('/');
  assert.equal(entry.status, 200);
  assert.match(await entry.text(), /<div id="root">/);
} finally { globalThis.fetch = originalFetch; }
for (const path of ['/guide','/field','/inside-world.mjs','/pairs','/pair-profile','/pairs.mjs','/pair-profile.mjs','/pair-census.mjs','/commission-briefs.mjs','/app.mjs','/sculpture.mjs','/relief-geometry.mjs','/relief-render.mjs','/relief-software.mjs','/slate.mjs','/chamber.mjs','/field.mjs','/source.mjs','/style.css','/product','/provenance','/materials','/characters','/characters.mjs','/characters-studies.mjs','/atlas','/atlas.mjs','/atlas-records.mjs','/surgery','/surgery.mjs','/surgery.css','/wall-view.mjs','/wall-mount.mjs']) assert.equal((await get(path)).status,200,path);
for(const route of ['/canary','/canary-wallet.mjs','/canary-package.json','/press?study=supply']) {
  assert.equal((await get(route)).status,200,route);
}
const specimen=await (await get('/canary-package.json')).json();
assert.equal(specimen.chainId,4663);
assert.equal(specimen.bytes,(specimen.deploy.length-2)/2);
const replay=await (await get('/sponsored-round-v4.json')).json();
const archive=await (await get('/sponsored-checkpoint-v4.json')).json();
const digest=bytes=>'0x'+createHash('sha256').update(bytes).digest('hex');
assert.equal(digest(JSON.stringify(replay.record)),replay.receiptSha256);
assert.equal(archive.checkpoint.message.result.receiptHash,replay.receiptSha256);
assert.equal(archive.checkpoint.brief,replay.record.brief);
const winner=replay.record.entries.find(entry=>entry.seat===replay.record.winners[0]);
assert.equal(digest(renderRecipe(winner.recipe)),archive.checkpoint.svgSha256);
for(const route of ['/print-study','/print-study/v1','/print-study/v2','/recognition-study.mjs','/print-study.mjs','/print-study.css']){
  assert.equal((await get(route)).status,200,route);
}
for(const api of ['/api/print-study','/api/print-study/courts']){
  assert.equal((await (await get(api)).json()).completed,0);
  const {questions}=await (await get(api+'/start',{})).json();
  assert.equal(questions.plans.length,2);
  assert.equal(questions.prints.length,2);
  assert.equal(questions.makerPrints.length,4);
  for(const image of [...questions.plans,...questions.prints,...questions.makerPrints]){
    assert.equal((await get(image)).headers.get('content-type'),'image/webp');
  }
  assert.equal((await (await get(api)).json()).completed,0);
}
const recognitionStatus=await (await get('/api/print-study/rooms')).json();
assert.equal(recognitionStatus.completed,0);assert(!('report' in recognitionStatus));
const {questions:productionStudy}=await (await get('/api/print-study/rooms/start',{})).json();
assert.equal(productionStudy.trials.length,3);assert.equal(productionStudy.makerPrints.length,4);
for(const trial of productionStudy.trials){
  assert.equal(trial.plans.length,2);assert.equal(trial.prints.length,2);
  for(const file of [...trial.plans,...trial.prints])assert.equal((await get(file)).headers.get('content-type'),'image/webp');
}
for(const file of ['/server/recognition-materials.mjs','/recognition-materials.mjs'])assert.equal((await get(file)).status,404);
assert.equal((await get('/server/court-study-materials.mjs')).status,404);
assert.equal(studies.length,6);
for (const study of studies) {
  const image = '/characters-' + study.id.toLowerCase() + '.jpg';
  assert.equal((await get(image)).headers.get('content-type'),'image/jpeg',image);
}
assert.equal(atlas.records.find(record=>record.id==='DUN-01').trace.points.length,168);
for (const plate of atlas.records) assert.equal((await get(plate.image)).headers.get('content-type'),'image/jpeg',plate.id);
assert.equal((await get('/api/surgery/room?code=bad')).status,400);
const broadcast = await (await get('/api/cutroom/latest')).json();
assert.equal(broadcast.sheet.mode,'replay');
const broadcastWall = (await (await get('/api/wall?include=pilot')).json()).works;
assert.equal(broadcastWall[0].commitment,broadcast.sheet.commitment);
for(const paper of broadcast.sheet.papers) {
  for(const media of [paper.opening,paper.revision]) {
    const response = await get(media.url);
    assert.equal(response.headers.get('content-type'),'image/png');
    assert.equal(createHash('sha256').update(Buffer.from(await response.arrayBuffer())).digest('hex'),media.sha256);
  }
}
const wall = await get('/api/wall');
assert.equal(wall.status,200); assert.deepEqual((await wall.json()).works,[]);
for (const name of ['stone-study.jpeg','stone-color.jpg','stone-normal.jpg']) {
  const response = await get('/'+name);
  assert.equal(response.headers.get('content-type'),'image/jpeg');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile('web/'+name));
}
const config=await (await get('/api/press')).json();
const fresh=await (await get('/api/press/start',{brief:config.briefs[0],staged:true})).json();
assert.equal(fresh.entries.length,4);
assert.equal(fresh.phase,'draft');
assert.equal(fresh.rule,undefined);
for(const entry of fresh.entries)assert.deepEqual(Object.keys(entry).sort(),['draft','seat']);
const ballot={id:fresh.id,key:fresh.key,picks:['D','B','A']};
assert.equal((await get('/api/press/vote',ballot)).status,409);
const revealed=await (await get('/api/press/revise',{id:fresh.id,key:fresh.key})).json();
assert.equal(revealed.phase,'revised');
assert.deepEqual(revealed.entries.map(({seat,draft})=>({seat,draft})),fresh.entries);
for(const entry of revealed.entries){
  assert.deepEqual(Object.keys(entry).sort(),['draft','recipe','seat']);
  assert.ok(entry.recipe.startsWith('0x02'),'Worker issued the current print kit');
}
const frozen=await (await get('/api/press/vote',ballot)).json();
assert.deepEqual(frozen,await (await get('/api/press/results/'+fresh.id)).json());
assert.equal(frozen.record.schema,'trenches/press-result/4');
for(const entry of frozen.record.entries){
  assert.ok(entry.halfway.alternatives.length>=3);
  assert.equal(entry.halfway.alternatives[entry.halfway.selected].recipe,entry.recipe);
}
assert.ok(frozen.record.winners.length && frozen.receiptSha256.length===66);
// Worker inlining must use the exact same policy as the offline witness and browser.
const proofResponse=await get('/press-proof-v4.json');assert.equal(proofResponse.status,200);
const proof=await proofResponse.json();
const sha256=text=>'0x'+createHash('sha256').update(text).digest('hex');
for(const envelope of [proof,frozen]){
  const r=envelope.record,actual=originalGameRound(resultVersion(r.schema),r);
  assert.equal(sha256(JSON.stringify(r)),envelope.receiptSha256);
  assert.deepEqual(r.entries,actual.entries.map(e=>({...e,roleIndex:originalRoles.indexOf(e.role),
    svgSha256:sha256(renderRecipe(e.recipe))})));
  const verdict=originalResult(actual,r.votes.at(-1).picks);
  for(const key of ['votes','ranking','winners'])assert.deepEqual(verdict[key],r[key]);
}
for(const path of ['/press','/press-proof','/impressions','/impressions.mjs','/print-study'])assert.equal((await get(path)).status,200);
const first=await (await get('/api/state')).json();
assert.equal(first.roster.length,4);
const played=await (await get('/api/play',{round:1,role:'cook',motif:'chair',move:'place'})).json();
assert.equal(played.human.role,'cook');
assert.ok(played.workbench.some(entry=>entry.authorId==='guest'));
assert.equal((await get('/not-a-route')).status,404);
// Exercise the bundled Worker graph against the independently loaded Node
// verifier. Receipt data travels as JSON across the same boundaries as production.
for(const page of ['/theme-press','/theme-workshop','/theme-core.json','/theme-ferry.json','/theme-workshop.mjs']){
  assert.equal((await get(page)).status,200,page);
}
const catalogue=await (await get('/api/themes')).json();
assert.deepEqual(catalogue.themes.map(t=>t.id).sort(),['after-the-last-ferry','founding-season']);
for(const theme of catalogue.themes){
  const start=await get('/api/themes/start',{themeId:theme.id,briefId:theme.briefs[0].id});
  assert.equal(start.status,201);
  const open=await start.json(),auth={id:open.id,key:open.key};
  for(const e of open.entries)assert.deepEqual(Object.keys(e).sort(),['draft','seat']);
  const rule=open.ruleOptions?.[0]?.id;
  if(theme.id==='after-the-last-ferry')assert.equal(open.ruleOptions?.length,2);
  const revise=await get('/api/themes/revise',{...auth,...(rule?{ruleId:rule}:{})});assert.equal(revise.status,200);
  const revised=await revise.json();
  for(const e of revised.entries)assert.deepEqual(Object.keys(e).sort(),['draft','recipe','seat']);
  const voted=await get('/api/themes/vote',{...auth,picks:['A','C','D']});assert.equal(voted.status,200);
  const receipt=await voted.json(),key=receipt.record.bundleSha256;
  const snapshot=await (await get('/api/themes/bundles/'+key)).json();
  assert.equal(await verifyThemeReceipt(receipt,snapshot),true);
  const proof=await (await get('/api/themes/replay/'+open.id)).json();assert.equal(proof.verified,true);
}
assert.equal((await (await get('/api/themes/archive')).json()).items.length,2);
sqlite.close();
console.log('Packaged Worker verified: sculpture, six character studies, atlas plates, original-game routes, chamber wall and guest entry.');
