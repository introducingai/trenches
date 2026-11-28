import test from 'node:test';
import assert from 'node:assert/strict';
import {pressScore,originalResult} from '../web/press-jury-v3.mjs';
import {originalRound} from '../web/original-game-v2.mjs';
import {decodeRecipe} from '../web/original-press-v2.mjs';
import {edition} from '../web/edition.mjs';
import {printSite} from '../web/print-room.mjs';

const sample=originalRound({seed:475}),entry=sample.entries[0];
const page=decodeRecipe(entry.recipe),site=printSite(edition(entry.editionId,2));
const roles=['vandal','splicer','billposter','captionist'];

test('a duplicate guide, optional speech slip and seat metadata never earn a free point',()=>{
  const expanded=structuredClone(page);
  expanded.layers.push({...expanded.layers[0]}, {...page.layers.find(l=>l.kind==='text'),text:'ONE MORE'});
  for(const role of roles)assert.equal(pressScore(role,expanded,site),pressScore(role,page,site));
  const renamed={...sample,entries:sample.entries.map(e=>({...e,revision:'Cut harder',method:'Other method',carried:!e.carried,artist:'Guest'}))};
  assert.deepEqual(originalResult(renamed),originalResult(sample));
});
test('a depicted callback changes the captionist reading; a joint reflection preserves the room reading',()=>{
  const plain=structuredClone(page),line=plain.layers.filter(l=>l.kind==='text')[1];
  line.text='THE ARCHIVE';
  const linked=structuredClone(plain);
  const name=linked.layers.find(l=>l.kind==='cut'&&l.asset>=17).asset;
  const room={kind:'court',geometry:{anchors:[[.2,.5],[.8,.5]]}};
  return import('../web/original-kit-v2.mjs').then(({cuts})=>{
    linked.layers.filter(l=>l.kind==='text')[1].text='THE '+cuts[name-1].name.toUpperCase().split(/[^A-Z]+/)[0];
    assert.ok(pressScore('captionist',linked,room)>pressScore('captionist',plain,room));
    const mirrored=structuredClone(linked);
    for(const l of mirrored.layers)l.x=240-l.width-l.x;
    const reflected={kind:'court',geometry:{anchors:[[.8,.5],[.2,.5]]}};
    for(const role of roles)assert.ok(Math.abs(pressScore(role,linked,room)-pressScore(role,mirrored,reflected))<1e-10);
  });
});
test('native and guest ballots retain medal totals, no self-votes, and true joint wins',()=>{
  const same=sample.entries.map(e=>({...entry,seat:e.seat,role:e.role}));
  const tie=originalResult({...sample,entries:same});
  assert.equal(tie.ranking.reduce((n,e)=>n+e.points,0),24);
  for(const {seat,picks} of tie.votes){assert.equal(new Set(picks).size,3);assert.ok(!picks.includes(seat));}
  assert.deepEqual(originalResult(originalRound({seed:10})).winners,['B','D']);
  const voted=originalResult(sample,['B','A','D']);
  assert.equal(voted.ranking.reduce((n,e)=>n+e.points,0),30);
  assert.deepEqual(voted.votes.at(-1),{seat:'guest',picks:['B','A','D']});
  assert.throws(()=>originalResult(sample,['A','A','B']));
  const key=r=>[r.points,r.gold,r.silver,r.bronze].join();
  assert.deepEqual(voted.winners,voted.ranking.filter(row=>key(row)===key(voted.ranking[0])).map(r=>r.seat));
});
