import {setTimeout as sleep} from 'node:timers/promises';
import {readRules} from './pack.mjs';
import {replay} from './replay.mjs';

const base = 'https://strataproof.z3c4.chatgpt.site';
const route = '/api/proof/pq01';
const mode = process.argv[2] ?? '--inspect';
if (!['--run','--inspect'].includes(mode)) throw Error('Use --run or --inspect.');
async function fetchJson(path, method='GET') {
  const reply = await fetch(base+path,{method,redirect:'error',signal:AbortSignal.timeout(30000)});
  if (!reply.ok) throw Error(method+' '+path+' returned '+reply.status);
  return reply.json();
}
const pinnedRules = await readRules();
const publishedRules = await fetchJson(route+'/rules.json');
if (pinnedRules.rulesSha256 !== publishedRules.rulesSha256) throw Error('Published release differs from this kit');
let board = await fetchJson(route);
let uncertainWrites = 0;
for (let attempt = 0; mode === '--run' && board.state !== 'complete' && attempt < 80; attempt++) {
  if (board.rulesSha256 !== pinnedRules.rulesSha256) throw Error('Ledger freeze changed');
  const operation = {unfrozen:'freeze',frozen:'draw',drawn:'run',running:'run',checking:'run'}[board.state];
  if (!operation) throw Error('Unknown ledger state');
  // Leave room between conditional writes to the same object. Recover timeouts via the durable cursor.
  if (attempt) await sleep(1200);
  try {
    board = await fetchJson(route+'/'+operation,'POST');
    uncertainWrites = 0;
  } catch (error) {
    if (++uncertainWrites > 5) throw error;
    await sleep(2000);
    board = await fetchJson(route);
  }
}
if (mode === '--run' && board.state !== 'complete') throw Error('Pilot has not reached a final receipt');
let checked = null;
if (board.latest) {
  const {receiptUrl,receiptSha256} = board.latest;
  if (!/^[a-f0-9]{64}$/.test(receiptSha256) || receiptUrl !== route+'/receipts/'+receiptSha256+'.json') throw Error('Invalid receipt URL');
  checked = await replay(await fetchJson(receiptUrl),receiptSha256);
}
console.log(JSON.stringify({board,checked},null,2));
