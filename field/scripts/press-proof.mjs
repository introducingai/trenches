// Produce the inspector's explicitly local sample through the same staged HTTP
// handler as a visitor. Fixed random inputs exist only inside this database.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {pressRequest,localPress} from '../server/press.mjs';
import {openingRound,originalGameRound,originalResult,renderRecipe} from '../web/press-versions.mjs';

const brief='Leave a place at the table for a missing regular.';
const rule='Every print must show a visible seam.';
const input={seed:2086303456731718,editionIds:[697,3106,3,852],motif:'bowl',brief,rule};
const id='20ae9104-1313-4d99-a7a4-284d056a1d0c',key='disposable local comparison';
const hash=text=>'0x'+createHash('sha256').update(text).digest('hex');
const db=new DatabaseSync(':memory:'),store=localPress(db);
const url='http://field.test/api/press/';
const vote=['B','C','A']; // Same guest ranking of the same editions as the v2/v3 example.
const request=(action,fields)=>pressRequest(new Request(url+action,fields?
  {method:'POST',headers:{Origin:'http://field.test'},body:JSON.stringify(fields)}:{}),store);
try {
  await request('results/'+id);
  const opening=openingRound(input);opening.phase='draft';
  db.prepare('INSERT INTO press_games(seq,id,capability,opened,round) VALUES(1,?,?,?,?)')
    .run(id,hash(key),Date.now(),JSON.stringify(opening));
  assert.equal((await request('revise',{id,key})).status,200);
  const res=await request('vote',{id,key,picks:vote});assert.equal(res.status,200);
  const proof=await res.json(),r=proof.record;
  assert.equal(r.schema,'trenches/press-result/4');
  assert.equal(hash(JSON.stringify(r)),proof.receiptSha256);
  const rebuilt=originalGameRound(4,input);
  for(const entry of r.entries){
    const other=rebuilt.entries.find(e=>e.seat===entry.seat);
    assert.deepEqual(entry.halfway,other.halfway);
    assert.equal(hash(renderRecipe(other.recipe)),entry.svgSha256);
  }
  assert.deepEqual(originalResult(rebuilt,vote).winners,r.winners);
  assert.deepEqual(await (await request('results/'+id)).json(),proof);
  // Never send this record to a public game database or the chain.
  await writeFile(new URL('../web/press-proof-v4.json',import.meta.url),JSON.stringify(proof,null,2)+'\n');
  console.log('Local fixture '+proof.receiptSha256+' · winners '+r.winners.join(', '));
}finally{db.close();}
