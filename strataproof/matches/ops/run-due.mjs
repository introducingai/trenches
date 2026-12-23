// The unattended caller selects no input and never supplies keys or signatures.
import {fileURLToPath} from 'node:url';
import {replay} from './replay.mjs';
const base='https://strataproof.z3c4.chatgpt.site';
const route='/api/proof/fleet';
const mode=process.argv[2]??'--run';
if(!['--run','--inspect'].includes(mode)) throw Error('Use --run or --inspect');
const root=process.argv[3]||fileURLToPath(new URL('../../',import.meta.url));
async function json(path,method='GET') {
  const response=await fetch(base+path,{method,redirect:'error',signal:AbortSignal.timeout(30000)});
  if(!response.ok) throw Error('Fleet endpoint returned '+response.status);
  return response.json();
}
let board=await json(route);
if(board.state==='ready' && mode==='--run') {
  const oldCount=board.completed;
  try {
    await json(route+'/run','POST');
  } catch(error) {
    // Recover an uncertain successful write via the durable public checkpoint.
    board=await json(route);
    if(board.completed<=oldCount) throw error;
  }
  board=await json(route);
  if(board.completed<=oldCount) throw Error('No new sealed receipt; check the active lease and retry after its expiry');
}
if(board.state==='running') throw Error('A writer holds the lease until '+board.leaseUntil);
let checked=null;
if(board.latest) {
  const pin=board.latest.receiptSha256;
  if(!/^[a-f0-9]{64}$/.test(pin) || route+'/receipts/'+pin+'.json'!==board.latest.receiptUrl)
    throw Error('Invalid receipt reference');
  checked=await replay(await json(board.latest.receiptUrl),pin,root);
}
console.log(JSON.stringify({campaign:board.campaign,state:board.state,completed:board.completed,
  limit:board.limit,nextEligibleAt:board.nextEligibleAt,latest:board.latest,replay:checked},null,2));
