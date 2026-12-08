import {readFile} from 'node:fs/promises';
import path from 'node:path';
import assert from 'node:assert/strict';

const explorer='https://explorer.testnet.chain.robinhood.com/tx/';
const number=value=>new Intl.NumberFormat('en-US',{maximumFractionDigits:3}).format(value);
const hash=/^0x[a-f0-9]{64}$/i;

export async function recurringEvidence(root,add) {
  let raw;
  try { raw=await readFile(path.join(root,'pq01/recurring/robinhood-comparison.json'),'utf8'); }
  catch(error) {
    if(error.code!=='ENOENT')throw error;
    return '<p>The ten-transaction workload passed its local rehearsal. The public eight-claim comparison is awaiting mined receipts.</p>';
  }
  const data=JSON.parse(raw);
  assert.equal(data.chainId,46630);
  assert.equal(data.openedOnce,true);
  assert.equal(data.signatureChecks,1);
  assert.match(data.contractAddress,/^0x[a-fA-F0-9]{40}$/);
  assert.equal(data.postState.cap,16);
  assert.equal(data.postState.issued,8);
  assert.equal(data.postState.spentMask,255);
  assert.deepEqual(data.claims.map(x=>x.id),[1,2,3,4,5,6,7,8]);
  const steps=[data.setup,data.open,...data.claims];
  for(const step of steps) {
    assert(hash.test(step.transactionHash));
    assert(Number.isSafeInteger(step.gasUsed)&&step.gasUsed>0);
    assert(Number.isSafeInteger(step.block)&&step.block>0);
  }
  assert.equal(new Set(steps.map(s=>s.transactionHash)).size,10);
  const claims=data.claims.reduce((sum,claim)=>sum+claim.gasUsed,0);
  const recurring=data.open.gasUsed+claims;
  assert.equal(data.gas.openPlusClaims,recurring);
  assert(hash.test(data.baseline.transactionHash));
  assert.equal(data.baseline.gasPerPrint,17945918/5);
  assert.equal(data.gas.openPlusClaimsPerPrint,recurring/8);
  const baseline=data.baseline.gasPerPrint, delta=100*(recurring/8/baseline-1);
  const url='/proof/pq-01/recurring/robinhood-comparison.json';
  add(url,'application/json; charset=utf-8',raw);
  const rows=steps.map((s,i)=>'<tr><th scope="row">'+(i===0?'One-time setup':i===1?'Open signed root':'Claim #'+(i-1))+'</th><td><a href="'+explorer+s.transactionHash+'">'+number(s.block)+'</a></td><td>'+number(s.gasUsed)+'</td></tr>').join('');
  return '<p>One setup, one root opening and eight claims succeeded on Robinhood testnet. Opening and claiming used <strong>'+number(recurring)+' gas</strong>, or <strong>'+number(recurring/8)+' gas per impression</strong>. That is '+number(Math.abs(delta))+'% '+(delta<0?'lower':'higher')+' per impression than the measured Captionist workload.</p>'+
    '<table><caption>Each block link opens its transaction receipt</caption><thead><tr><th>Operation</th><th>Block</th><th>Gas used</th></tr></thead><tbody>'+rows+'</tbody></table>'+
    '<p>Eight claims used '+number(claims)+' gas in total. Including the one-time deployment gives '+number(data.setup.gasUsed+recurring)+' gas for the full run, or '+number((data.setup.gasUsed+recurring)/8)+' per impression. At the eighth claim block the press recorded eight impressions against its cap of sixteen.</p>'+
    '<p><a href="https://explorer.testnet.chain.robinhood.com/address/'+data.contractAddress+'">Research press on the explorer</a> · <a href="'+explorer+data.baseline.transactionHash+'">Captionist v2 transaction</a></p>'+
    '<p><a href="'+url+'">Machine-readable comparison</a> · <a href="/api/proof/receipts/seal'+url+'">Verify the comparison’s ML-DSA-65 seal</a></p>';
}
