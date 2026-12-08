import * as core from './core.mjs';
import {sender, explorer, activePayer, connectNetwork, commissionNonce, transactionAtNonce, feeQuote, checkBeforeSend} from './wallet.mjs';
const el = id => document.getElementById(id);
const base = '/proof/pq-01/press/artifact.json';
const storage = 'strata-pq01-46630-first-batch-v1';
const offered = new Map();
window.addEventListener('eip6963:announceProvider', event => {
  const {info,provider}=event.detail||{};
  if (provider?.request && info?.uuid) offered.set(info.uuid,{provider,info});
});
window.dispatchEvent(new Event('eip6963:requestProvider'));
let wallet,plan,busy=false;
const rpc = (method,params) => wallet.request({method,params});
const status = text => {el('status').textContent=text;};
const setReady = yes => {el('send').disabled=!yes;};
const saved = () => JSON.parse(localStorage.getItem(storage)||'null');
const save = attempt => localStorage.setItem(storage,JSON.stringify(attempt));
const time = timestamp => new Date(timestamp*1000).toISOString();
const eth = wei => {
  const value=BigInt(wei).toString().padStart(19,'0');
  return value.slice(0,-18)+'.'+value.slice(-18).replace(/0+$/,'').padEnd(1,'0');
};
function show(values) {
  el('details').replaceChildren();
  for(const [label,value] of Object.entries(values)) {
    const term=document.createElement('dt'), detail=document.createElement('dd');
    term.textContent=label;detail.textContent=value;el('details').append(term,detail);
  }
}
function link(hash) {
  const a=document.createElement('a');
  a.href=explorer+'/tx/'+hash;a.target='_blank';a.rel='noopener';
  a.textContent='View testnet transaction';el('link').replaceChildren(a);el('hash').value=hash;
}
async function network() {
  if(!wallet) {
    if(window.top!==window.self) throw Error('Open this page in its own tab to connect a wallet.');
    const options=Array.from(offered.values());
    wallet=options.find(x=>x.info.rdns==='io.rabby')?.provider||window.rabby||
      window.ethereum?.providers?.find(x=>x.isRabby)||window.ethereum||options[0]?.provider;
    if(!wallet) throw Error('Open this page in a browser with Rabby or an Ethereum wallet extension.');
    const invalidate=()=>{plan=null;setReady(false);status('The wallet changed. Connect and preview again.');};
    wallet.on?.('accountsChanged',invalidate);wallet.on?.('chainChanged',invalidate);
  }
  await connectNetwork(rpc);
}
async function verify(hash,expected) {
  if(!/^0x[\da-f]{64}$/i.test(hash)) throw Error('Enter the full public transaction hash.');
  link(hash);
  if(!expected) {
    const tx=await rpc('eth_getTransactionByHash',[hash]);
    if(!tx?.blockHash) {status('Waiting for the mined transaction. Use Verify receipt to refresh.');return;}
    expected=core.identifyIssue(tx);
  }
  if(expected.sender?.toLowerCase()!==sender) throw Error('This transaction belongs to a different payer.');
  const result=await core.confirmReceipt(rpc,hash,expected);
  if(result.state==='pending') {status('Transaction submitted. Waiting for a mined receipt.');return result;}
  setReady(false);plan=null;
  save({hash,expected,status:'confirmed'});
  status('Confirmed on Robinhood testnet. One ML-DSA-65 check issued both numbered impressions.');
  show({'Transaction hash':hash,'Block':result.blockNumber,'Contract':result.contractAddress,'Gas used':result.gasUsed});
  el('result').textContent=JSON.stringify(result,null,2);return result;
}
async function preview() {
  setReady(false);plan=null;status('Connecting to Robinhood testnet…');
  await network();await activePayer(rpc,true);
  const previous=saved();
  if(previous?.hash) {
    const observed=await rpc('eth_getTransactionByHash',[previous.hash]);
    const head=await rpc('eth_getBlockByNumber',['latest',false]);
    if(observed || Number(BigInt(head.timestamp))<previous.expected.expiresAt) {
      await verify(previous.hash,previous.expected);return;
    }
  }
  status('Checking the studio wallet for an earlier batch…');
  const state=await commissionNonce(rpc,core);
  if(state.priorNonce!==undefined) {
    const hash=await transactionAtNonce(rpc,state.priorNonce);
    if(!hash) throw Error('A press already exists. Verify its creation hash using the receipt field.');
    await verify(hash);return;
  }
  if(previous) {
    if(BigInt(previous.expected.nonce)<BigInt(state.nonce)) {
      const hash=await transactionAtNonce(rpc,Number(BigInt(previous.expected.nonce)));
      if(hash) {link(hash);status('The wallet nonce was used. Inspect the transaction in the explorer before starting another operation.');return;}
    }
    const head=await rpc('eth_getBlockByNumber',['latest',false]);
    if(Number(BigInt(head.timestamp))<previous.expected.expiresAt) {
      throw Error('A previous wallet request is unresolved. Check wallet activity for its hash. After the authorization expires at '+time(previous.expected.expiresAt)+', preview again.');
    }
    // No mined print or pending nonce, and the earlier authorization can no longer execute.
    localStorage.removeItem(storage);
  }
  status('Signing the research authorization locally and estimating the network fee…');
  const [res,block]=await Promise.all([fetch(base,{cache:'no-cache'}),rpc('eth_getBlockByNumber',['latest',false])]);
  if(!res.ok) throw Error('Unable to load the published contract bytecode.');
  const artifact=await res.json();
  const prepared=core.prepareIssue({sender,nonce:state.nonce,timestamp:Number(BigInt(block.timestamp)),bytecode:artifact.bytecode});
  const fee=await feeQuote(rpc,prepared,block);
  plan={...prepared,fee};
  show({'Network':'Robinhood Chain Testnet · 46630','Transaction':'Create one contract · 0 ETH value','Research impressions':'1 and 2, both to the studio wallet','New contract':prepared.expected.address,'Wallet nonce':state.nonce,
    'Batch expires (UTC)':time(prepared.expected.expiresAt),'Estimated gas':fee.estimatedGas,'Execution fee limit':eth(fee.executionFeeWei)+' test ETH'});
  status('Review the batch, then confirm the single transaction in your wallet.');setReady(true);
}
async function send() {
  if(!plan) return;
  const intent=plan;
  setReady(false);await checkBeforeSend(rpc,core,intent);
  if(saved()) throw Error('Another request is recorded. Connect and preview to recover its receipt.');
  // Record before opening the extension so a disconnected window cannot silently send twice.
  save({expected:intent.expected,status:'requested'});plan=null;
  let hash;
  try {
    hash=await rpc('eth_sendTransaction',[{...intent.transaction,gas:intent.fee.gas,gasPrice:intent.fee.gasPrice,chainId:'0xb626'}]);
  }catch(error) {
    if(error.code===4001) {localStorage.removeItem(storage);status('Wallet confirmation declined. You can preview a new batch.');return;}
    throw error;
  }
  if(!/^0x[0-9a-f]{64}$/i.test(hash)) throw Error('Check wallet activity for the submitted transaction hash.');
  save({hash,expected:intent.expected,status:'submitted'});link(hash);
  for(let poll=0;poll<18;poll++) {
    const result=await verify(hash,intent.expected);
    if(result?.state==='confirmed') return;
    await new Promise(resolve=>setTimeout(resolve,3000));
  }
  status('The wallet returned a transaction hash. Use Verify receipt to refresh its on-chain status.');
}
async function run(operation) {
  if(busy) return;
  busy=true;el('prepare').disabled=true;el('check').disabled=true;
  try {await operation();}catch(e){status(e.shortMessage||e.message||String(e));}
  finally {busy=false;el('prepare').disabled=false;el('check').disabled=false;}
}
el('prepare').addEventListener('click',()=>run(preview));
el('send').addEventListener('click',()=>run(send));
el('check').addEventListener('click',()=>run(async()=>{await network();await verify(el('hash').value.trim());}));
