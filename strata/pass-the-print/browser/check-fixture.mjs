import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import './dist/reader.js';

const [dir, externalPin] = process.argv.slice(2);
if (!dir || !externalPin) throw Error('Usage: node check-fixture.mjs BUNDLE_DIRECTORY TRUSTED_CHECKPOINT_SHA256');

const names = ['checkpoint.json','original.svg','revision.svg','handoff.json','handoff.old.sig',
  'handoff.new.sig','revision.json','candidate-a.sig','candidate-b.sig'];
const entries = await Promise.all(names.map(async name => [name, (await readFile(join(dir,name))).toString('base64')]));
const files = Object.fromEntries(entries);
const otherPin = (externalPin[0] === '0' ? '1' : '0') + externalPin.slice(1);
const check = (input,pin=externalPin) => globalThis.strataVerify(input,pin);
const valid = await check(files);
assert.deepEqual(Object.values(valid.candidates).map(d => d.accepted).sort(), [false,true]);
const retired = Object.entries(valid.candidates).find(([,d])=>d.retiredSignatureValid);
assert.ok(retired && !retired[1].accepted);
const current = Object.entries(valid.candidates).find(([,d])=>d.accepted);
assert.ok(current && !current[1].retiredSignatureValid);

await assert.rejects(check(files,''),{code:'PIN_REQUIRED'});
await assert.rejects(check(files,otherPin),{code:'PIN_MISMATCH'});

function changeByte(name) {
  const bytes = Buffer.from(files[name],'base64');
  bytes[bytes.length-1] ^= 1;
  return {...files,[name]:bytes.toString('base64')};
}
for (const name of ['original.svg','revision.svg','handoff.old.sig','handoff.new.sig','handoff.json','revision.json'])
  await assert.rejects(check(changeByte(name)),{code:'INVALID_BUNDLE'});
const altered = await check(changeByte('candidate-'+current[0]+'.sig'));
assert.deepEqual(altered.candidates[current[0]],{accepted:false,retiredSignatureValid:false});
const swapped = await check({...files, 'candidate-a.sig':files['candidate-b.sig'], 'candidate-b.sig':files['candidate-a.sig']});
assert.deepEqual(swapped.candidates.a,valid.candidates.b);
assert.deepEqual(swapped.candidates.b,valid.candidates.a);
const unknown = {...files,'recovery.json':'e30K'};
await assert.rejects(check(unknown),{code:'INVALID_BUNDLE'});
console.log('Passed original, handoff, both signatures, missing/wrong pin, altered artwork and records, altered signature, reordered candidates, and unknown-operation checks.');
