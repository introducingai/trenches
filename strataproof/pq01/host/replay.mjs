import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {pathToFileURL} from 'node:url';
import {createEngine} from './engine.mjs';
import {pqCrypto} from './crypto/vendor.mjs';
import {readRules} from './pack.mjs';

function requireMatch(test, message) { if (!test) throw Error(message); }
export async function replay(record, expectedSha256) {
  requireMatch(/^[a-f0-9]{64}$/.test(expectedSha256), 'Supply the expected evidence digest');
  const evidence = record.evidence;
  const digest = createHash('sha256').update(JSON.stringify(evidence)).digest('hex');
  requireMatch(record.sha256 === digest && digest === expectedSha256, 'Receipt digest mismatch');
  const rules = await readRules();
  requireMatch(evidence.schema === 'strata.pq01.hosted-receipt/1' && evidence.campaign === rules.campaign &&
    evidence.rulesSha256 === rules.rulesSha256, 'Wrong campaign, schema or frozen programs');
  const stamps = [evidence.frozenAt,evidence.drawnAt,evidence.completedAt].map(Date.parse);
  requireMatch(stamps.every(Number.isFinite) && stamps[0] <= stamps[1] && stamps[1] <= stamps[2], 'Invalid freeze/draw order');
  const judge = createEngine(pqCrypto);
  const spec = judge.createSpec(evidence.seed);
  requireMatch(isDeepStrictEqual(spec, evidence.spec), 'Actions or research keys differ from seed');
  requireMatch(evidence.entries.length === 2, 'Wrong number of strategies');
  const measured = [];
  for (const [index, entry] of evidence.entries.entries()) {
    const firstCursor = index === 0 ? 0 : spec.actions.length;
    const expectedCount = index === 0 ? spec.actions.length : judge.controllers.length;
    requireMatch(entry.strategy === judge.strategies[index] && entry.problem === 'PQ-01' &&
      entry.batches.length === expectedCount, 'Wrong solver or batch count');
    for (const [i, batch] of entry.batches.entries()) {
      const {sig, ...unsigned} = batch;
      requireMatch(isDeepStrictEqual(judge.plan(spec,firstCursor+i), unsigned), 'Batch differs from frozen strategy');
    }
    measured.push({strategy:entry.strategy,...judge.checkEntry(spec,entry),rejectedControls:judge.negativeChecks(spec,entry)});
  }
  requireMatch(isDeepStrictEqual(measured, evidence.measured), 'Scores differ from verified evidence');
  return {verified:true,receiptSha256:digest,rulesSha256:rules.rulesSha256,seed:evidence.seed,actionCount:spec.actions.length,measured};
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 4) throw Error('Use: node replay.mjs <receipt.json> <expected evidence SHA-256>');
  const result = await replay(JSON.parse(await readFile(process.argv[2],'utf8')),process.argv[3]);
  console.log(JSON.stringify(result,null,2));
}
