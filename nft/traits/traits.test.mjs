import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { currentCatalogueVersion } from '../../field/web/edition.mjs';
import { residentBirth, residentPlate, trenchPlate } from '../../field/web/pair-profile.mjs';
import { census } from '../../field/web/pair-census.mjs';
import { pilotArtwork } from './artwork.mjs';
import { fieldBirth, fieldCensus } from './census.mjs';
import { previewPairs } from './pairing.mjs';

test('the proof keeps the four v11 specimen inputs byte-for-byte',()=>{
  const art=pilotArtwork();
  const digest=x=>createHash('sha256').update(typeof x==='string'?x:JSON.stringify(x)).digest('hex');
  assert.deepEqual([art.plan,art.resident,art.trenchAttributes,art.residentAttributes].map(digest),[
    '6824ba87c47615e0db1532cf92b9c2e92108cb0809155cda736a90317a3d9db2',
    '48d23b5946a3cb9faee4763d21c9bad3dfaaa8b63dcb7546f3d7de6f80bd1a4c',
    '9a2c0c2c4778219e6aee5ceda9eb4af01cfebac75c1e72feac7a9da31b26c372',
    'b18ca075cb47d9af822e02f23afbb10e73dcf6d0823139144c4b1c36ad26385f',
  ]);
  assert.equal(art.plan,trenchPlate(3,1).svg);
  assert.equal(art.plan,trenchPlate(3,2).svg);
  assert.notEqual(art.plan,trenchPlate(3,currentCatalogueVersion).svg);
  assert.notEqual(art.resident,residentPlate(3).svg);
});

test('catalogues 1 and 2 preserve every original trench image and metadata byte',()=>{
  const expected = ['6c325c5c647645485d9325ae30df9d6483a43f2c194d0e79b5cb9213cda155c1',
    '466bbfe4439e080971173ef106889b2d2d66edd9ec60107c21bab0349db0cddf'];
  for (const [index,hash] of expected.entries()) {
    const digest=createHash('sha256');
    for(let id=1;id<=4000;id++) digest.update(JSON.stringify(trenchPlate(id,index+1))+'\n');
    assert.equal(digest.digest('hex'),hash);
  }
});

test('the extended census reproduces the four real plate families and the published totals',()=>{
  const oldRows=Array.from({length:4000},(_,i)=>fieldBirth(i+1,1));
  const old=fieldCensus(oldRows);
  assert.deepEqual(old,JSON.parse(readFileSync(new URL('./field-census-v1.json',import.meta.url),'utf8')));
  assert.equal(old.alternateShapeSeeds,30);assert.equal(old.distinctTraverseCrops,845);
  const archived=fieldCensus(Array.from({length:4000},(_,i)=>fieldBirth(i+1,2)));
  assert.deepEqual(archived,JSON.parse(readFileSync(new URL('./field-census-v2.json',import.meta.url),'utf8')));
  const rows=Array.from({length:4000},(_,i)=>fieldBirth(i+1));
  assert.throws(()=>fieldCensus([oldRows[0],rows[1]]),/catalogue version/);
  const report=fieldCensus(rows);
  assert.deepEqual(report,JSON.parse(readFileSync(new URL('./field-census.json',import.meta.url),'utf8')));
  assert.equal(report.catalogueVersion,currentCatalogueVersion);assert.equal(report.alternateShapeSeeds,84);assert.equal(report.distinctTraverseCrops,846);
  assert.deepEqual(report.pigment,census.trench.Pigment);
  assert.equal(Object.values(report.pigment).reduce((a,b)=>a+b,0),4000);
  assert.deepEqual(report.form,census.trench['Plan family']);
  for(const [role,counts] of Object.entries(report.characters)) {
    assert.equal(counts.count,census.resident.Role[role]);
    assert.equal(counts.distinctSeededPlateSVGs,1000);
    assert.equal(Object.keys(counts.inks).length,4);
    for(const [ink,count] of Object.entries(counts.inks))assert.equal(count,census.resident.Ink[ink]);
  }
});

test('the proposed post-close draw permutes the published cabinet IDs and preserves every character card',()=>{
  const seed='00'.repeat(32), pairs=previewPairs(seed);
  assert.deepEqual(previewPairs(seed),pairs);
  assert.notDeepEqual(previewPairs('01'.repeat(32)).slice(0,5),pairs.slice(0,5));
  assert.deepEqual(pairs.slice(0,4).map(x=>[x.place,x.resident.card]),[[632,2924],[2067,2142],[2741,1535],[2726,3783]]);
  assert.equal(new Set(pairs.map(p=>p.place)).size,4000);
  assert.equal(new Set(pairs.map(p=>p.resident.card)).size,4000);
  for(const pair of pairs){
    const birth=residentBirth(pair.resident.card);
    assert.deepEqual(pair.resident,{card:birth.id,role:birth.craft.name,plateSeed:birth.seed,
      habit:birth.habit,preferredMethod:birth.preferredMethod});
  }
  assert.throws(()=>previewPairs('00'));
});
