import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import worker from '../dist/server/index.js';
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
for (const path of ['/','/pairs','/pair-profile','/pairs.mjs','/pair-profile.mjs','/pair-census.mjs','/commission-briefs.mjs','/app.mjs','/sculpture.mjs','/relief-geometry.mjs','/relief-render.mjs','/relief-software.mjs','/slate.mjs','/chamber.mjs','/field.mjs','/source.mjs','/style.css','/product','/provenance','/materials','/characters','/characters.mjs','/characters-studies.mjs','/atlas','/atlas.mjs','/atlas-records.mjs','/surgery','/surgery.mjs','/surgery.css','/wall-view.mjs','/wall-mount.mjs']) assert.equal((await get(path)).status,200,path);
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
const wall = await get('/api/wall');
assert.equal(wall.status,200); assert.deepEqual((await wall.json()).works,[]);
for (const name of ['stone-study.jpeg','stone-color.jpg','stone-normal.jpg']) {
  const response = await get('/'+name);
  assert.equal(response.headers.get('content-type'),'image/jpeg');
  assert.deepEqual(Buffer.from(await response.arrayBuffer()),await readFile('web/'+name));
}
const config=await (await get('/api/press')).json();
const fresh=await (await get('/api/press/start',{brief:config.briefs[0]})).json();
assert.equal(fresh.entries.length,4);
assert.ok(fresh.entries.every(e=>e.recipe.startsWith('0x02')),'Worker issued the current print kit');
assert.ok(fresh.entries.every(entry=>!('role' in entry)));
const frozen=await (await get('/api/press/vote',{id:fresh.id,key:fresh.key,picks:['D','B','A']})).json();
assert.deepEqual(frozen,await (await get('/api/press/results/'+fresh.id)).json());
assert.equal(frozen.record.schema,'trenches/press-result/3');
assert.ok(frozen.record.winners.length && frozen.receiptSha256.length===66);
for(const path of ['/press','/impressions','/impressions.mjs','/print-study'])assert.equal((await get(path)).status,200);
const first=await (await get('/api/state')).json();
assert.equal(first.roster.length,4);
const played=await (await get('/api/play',{round:1,role:'cook',motif:'chair',move:'place'})).json();
assert.equal(played.human.role,'cook');
assert.ok(played.workbench.some(entry=>entry.authorId==='guest'));
assert.equal((await get('/not-a-route')).status,404);
sqlite.close();
console.log('Packaged Worker verified: sculpture, six character studies, atlas plates, original-game routes, chamber wall and guest entry.');
