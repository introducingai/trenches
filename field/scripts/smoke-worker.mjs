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
const first=await (await get('/api/state')).json();
assert.equal(first.roster.length,4);
const played=await (await get('/api/play',{round:1,role:'cook',motif:'chair',move:'place'})).json();
assert.equal(played.human.role,'cook');
assert.ok(played.workbench.some(entry=>entry.authorId==='guest'));
assert.equal((await get('/not-a-route')).status,404);
sqlite.close();
console.log('Packaged Worker verified: sculpture, six character studies, atlas plates, original-game routes, chamber wall and guest entry.');
