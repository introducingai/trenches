import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {campaign} from './pack.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const enginePin='4ffe086f32789e593ff6ba2c556fb6110299152672253f9fe04b24ad76ad540d';

export async function replay(receipt,expectedHash,projectRoot) {
  const evidence=receipt.evidence;
  assert.match(expectedHash,/^[a-f0-9]{64}$/);
  assert.equal(receipt.sha256,expectedHash);
  assert.equal(sha(JSON.stringify(evidence)),expectedHash);
  assert.equal(evidence.campaign,campaign);
  assert.equal(evidence.schema,'strata.studio.press-receipt/1');
  assert.equal(evidence.engineSha256,enginePin);
  assert.ok(Number.isInteger(evidence.ordinal) && evidence.ordinal>=1 && evidence.ordinal<=7);
  const engine=resolve(projectRoot,'engine/batch-contest.mjs');
  assert.equal(sha(await readFile(engine)),enginePin);
  const {commissionFor,proposeBatch,verifyBatch}=await import(pathToFileURL(engine));
  const jobs=Array.from({length:7},(_,i)=>{
    const ordinal=i+1,seed=sha(campaign+'/'+ordinal),problem=commissionFor({round:ordinal+3,seed});
    return {ordinal,problem,commissionHash:sha(JSON.stringify(problem))};
  });
  const rules={id:campaign,engineHash:enginePin,job:'batch-scheduling',metric:'unsigned authorizations',
    startsAt:'2026-12-07T12:00:00.000Z',openingUtcHour:12,localOpening:'09:00 America/Sao_Paulo',jobs};
  assert.equal(evidence.rulesSha256,sha(JSON.stringify(rules)));
  const expected=jobs[evidence.ordinal-1];
  assert.deepEqual(evidence.problem,expected.problem);
  assert.deepEqual(evidence.candidate,proposeBatch(expected.problem));
  const judge=verifyBatch(expected.problem,evidence.candidate);
  assert.equal(judge.ok,true);
  assert.deepEqual(evidence.measured,judge.evidence.entries);
  assert.deepEqual(evidence.optimalSolvers,judge.evidence.optimalSolvers);
  assert.equal(evidence.optimum,judge.evidence.optimum);
  assert.equal(evidence.rawCalls,judge.evidence.unbatched);
  return {receiptSha256:expectedHash,ordinal:evidence.ordinal,optimalCalls:evidence.optimum,verified:true};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const [file,pin,root]=process.argv.slice(2);
  if(!file || !pin) throw Error('Use replay.mjs RECEIPT.json SHA256 [STRATAPROOF_DIRECTORY]');
  console.log(JSON.stringify(await replay(JSON.parse(await readFile(file,'utf8')),pin,root||fileURLToPath(new URL('../../',import.meta.url)))));
}
