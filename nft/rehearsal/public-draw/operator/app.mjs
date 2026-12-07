import {formatEther, getAddress, isHexString} from 'ethers';
import {createDrawController,inspectDraw,verifyDrawArtwork} from './controller.mjs';

const $=id=>document.getElementById(id);
const chainId=46630;
const explorer='https://explorer.testnet.chain.robinhood.com';
const rpcUrl='https://rpc.testnet.chain.robinhood.com';
const params=new URLSearchParams(location.search);
const cache=new Map(), wallets=[];
let manifest, wallet, controller, account, network, wantedConnection=false, running=false, generation=0;
let active, state, quote, pending, poll;
let queryId=0, batch=[], scheduled=false;

async function flush() {
  scheduled=false;
  const queue=batch.splice(0), slices=[];
  while(queue.length) slices.push(queue.splice(0,20));
  await Promise.all(slices.map(async group=>{
    try{
      const response=await fetch(rpcUrl,{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(group.length===1?group[0].request:group.map(x=>x.request)),credentials:'omit',signal:AbortSignal.timeout(50000)});
      if(!response.ok) throw Error('The Robinhood testnet RPC returned HTTP '+response.status+'.');
      const payload=await response.json(), replies=new Map((Array.isArray(payload)?payload:[payload]).map(x=>[x.id,x]));
      for(const item of group){
        const r=replies.get(item.request.id);
        if(!r||r.error) item.reject(Error(r?.error?.message||'Incomplete public RPC response.'));
        else item.resolve(r.result);
      }
    }catch(error){for(const item of group)item.reject(error);}
  }));
}
function publicRpc(method,params=[]) {
  return new Promise((resolve,reject)=>{
    batch.push({resolve,reject,request:{jsonrpc:'2.0',id:++queryId,method,params}});
    if(!scheduled){scheduled=true;queueMicrotask(flush);}
  });
}
function msg(text='',error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function helpError(e){return e?.code===4001||e?.code==='ACTION_REJECTED'?'Wallet request declined.':String(e?.shortMessage||e?.message||e).slice(0,420);}
function element(tag,value){const node=document.createElement(tag);node.textContent=value;return node;}
function fact(title,value){const node=document.createElement('div');node.className='fact';node.append(element('dt',title),element('dd',value));return node;}
function addressLink(label,a){
  const l=element('a',label);l.href=explorer+'/address/'+getAddress(a);l.target='_blank';l.rel='noopener noreferrer';return l;
}
function addSeatRows(){
  $('seats').replaceChildren();
  if (!state?.seats?.length)return;
  $('seats').append(element('h3',state.revealed?'Drawn pairs':'Reserved seats'));
  for (const seat of state.seats) {
    const node=document.createElement('div');node.className='seat';
    if(!seat.designs){
      node.append(element('span','Seat '+seat.id),addressLink(seat.holder,seat.holder));
      $('seats').append(node);continue;
    }
    const resident=manifest.records.find(r=>r.kind===1&&r.design===seat.designs[1]);
    const link=element('a','Trench #'+seat.designs[0]+' · '+(resident?.name||'Resident #'+seat.designs[1]));
    link.href='/pairs?'+new URLSearchParams({trench:seat.designs[0],resident:seat.designs[1],catalogue:3,art:'gen0-v2',view:'plan'});
    node.append(link,element('span',seat.minted?'Minted · Resident locked in its Trench account':'Reserved · awaiting mint'));
    const address=document.createElement('span');
    address.append('Seat '+seat.id+' · ',addressLink(seat.minted?seat.controller:seat.holder,seat.minted?seat.controller:seat.holder));
    node.append(address);$('seats').append(node);
  }
}
function populateSeats(){
  const current=Number($('seat-count').value);
  $('seat-control').hidden=state?.phase!=='reservations';
  if(state?.phase!=='reservations')return;
  const left=state.size-state.reserved;
  const opts=[];
  for(let i=1;i<=left;i++)opts.push(new Option(i===left&&i>1?i+' · all remaining':String(i),String(i)));
  $('seat-count').replaceChildren(...opts);$('seat-count').value=String(current>0&&current<=left?current:1);
}
function facts(){
  if (!state) return;
  const names={undeployed:'Awaiting deployment',artwork:'Registering artwork',reservations:'Reservations open',beacon:'Awaiting fixed round',minting:'Pairs ready to mint',complete:'Draw complete',pending:'Awaiting confirmation'};
  $('stage').textContent=names[state.phase]||'Draw status';
  const rows=[fact('Trench contract',state.address)];
  if (state.block!=null) rows.push(fact('Observed at block',state.block.toLocaleString('en-US')));
  if (state.creation) {
    rows.push(fact('Artwork pages',state.pageCount+' / '+manifest.pages.length),fact('Design recipes',state.recordCount+' / '+manifest.records.length),fact('Reserved seats',state.reserved+' / '+state.size),fact('Minted pairs',state.minted+' / '+state.size));
    $('share').href=location.pathname+'?'+new URLSearchParams({batch:active,deployment:state.creation.hash});
    $('share').hidden=false;
  } else $('share').hidden=true;
  if(state.round) rows.push(fact('Fixed drand round',String(state.round)),fact('Scheduled publication',new Date(state.roundTime*1000).toUTCString()));
  if(state.randomness) rows.push(fact('Verified beacon randomness',state.randomness),fact('Draw seed',state.seed));
  $('facts').replaceChildren(...rows);addSeatRows();populateSeats();
}
function paint(){
  $('inspect').disabled=running||!manifest;
  $('provider').disabled=running||wallets.length<2||Boolean(account);
  $('provider-field').hidden=Boolean(account);
  $('connect').hidden=Boolean(account);$('connect').disabled=running||!manifest||!wallet;
  $('network').hidden=!account||network===chainId;
  $('wallet-actions').hidden=!controller;
  $('account').textContent=account||'';
  $('wallet-status').textContent=account?(network===chainId?'Connected on Robinhood testnet.':'Switch the connected account to Robinhood testnet.'):(wallet?'Connect a wallet to prepare or participate in a draw.':'Open in a browser with Rabby or another EVM wallet to issue or reserve.');
  $('working').hidden=!active||!state;
  $('operate').hidden=!controller||state?.phase==='complete';
  $('download').hidden=state?.phase!=='complete';
  $('proof-control').hidden=state?.phase!=='beacon';
  $('next').hidden=!controller||!!pending||state?.phase==='complete';
  $('pending').hidden=!pending;
  $('send').hidden=!quote;
  $('send').textContent=quote?'Review '+quote.label+' in wallet':'';
  $('recover-deploy').hidden=!(state?.phase==='undeployed'&&state?.reason?.includes('consumed'));
  for(const id of ['prepare','next','send','network','refresh','release','reconcile','recover-deploy','seat-count','download'])$(id).disabled=running;
  if (state)facts();
}
async function task(fn){
  if(running)return;
  running=true;msg();paint();
  const start=generation;
  try{await fn(start);}catch(error){if(start===generation)msg(helpError(error),true);}
  finally{running=false;paint();}
}
function unquote(){quote=null;$('quote').textContent='';}
function walletsChanged(){
  ++generation;clearTimeout(poll);controller=undefined;account=undefined;network=undefined;pending=null;unquote();wantedConnection=false;
  $('last').hidden=true;paint();msg('Wallet session changed. Reconnect the account to review a new transaction.');
}
function select(i){
  if(wallet)for(const event of ['accountsChanged','chainChanged','disconnect'])wallet.removeListener?.(event,walletsChanged);
  wallet=wallets[i]?.provider;
  if(wallet)for(const event of ['accountsChanged','chainChanged','disconnect'])wallet.on?.(event,walletsChanged);
  $('provider').value=String(i);paint();
}
function offer(provider,name,prefer){
  if(!provider?.request || wallets.some(w=>w.provider===provider))return;
  if(!wallets.length)$('provider').replaceChildren();
  wallets.push({provider,name});$('provider').add(new Option(name,String(wallets.length-1)));
  if(!wallet || (prefer&&!account&&!wantedConnection&&!running))select(wallets.length-1);else paint();
}
window.addEventListener('eip6963:announceProvider',e=>offer(e.detail?.provider,String(e.detail?.info?.name||'Browser wallet').slice(0,70),e.detail?.info?.rdns==='io.rabby'||e.detail?.provider?.isRabby));
function discover(){
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  for(const w of window.ethereum?.providers||[window.ethereum])offer(w,w?.isRabby?'Rabby':'Browser wallet',w?.isRabby);
}
async function connect(explicit){
  const selected=wallet;wantedConnection=true;
  if(explicit) await selected.request({method:'eth_requestAccounts'});
  const [accounts,id]=await Promise.all([selected.request({method:'eth_accounts'}),selected.request({method:'eth_chainId'})]);
  if(selected!==wallet||!accounts.length)return;
  wantedConnection=true;account=getAddress(accounts[0]);network=Number(id);
  if(network!==chainId)return;
  // Fail before presenting any transaction if its intent cannot be stored.
  localStorage.setItem('trenches:draw-storage-test','1');
  if(localStorage.getItem('trenches:draw-storage-test')!=='1')throw Error('Enable local storage before using the wallet operator.');
  localStorage.removeItem('trenches:draw-storage-test');
  controller=createDrawController({wallet:selected,manifest,storage:localStorage});await controller.connect();
  if(active)await refresh();
  else if(controller.getDeployment())await selectAddress(controller.getDeployment().address);
}
function setLast(){
  const row=active&&controller?.getLatest(active), hash=pending?.hash||row?.hash;
  $('last').hidden=!hash;
  if(hash){
    $('last').href=explorer+'/tx/'+hash;
    $('last').textContent=pending?.hash?'View pending transaction':'View last '+(row.confirmed?'confirmed':'reconciled')+' transaction';
  }
}
function options(){return {seats:Number($('seat-count').value||1),signature:$('signature').value.trim()||undefined,deploymentHash:$('birth').value.trim()||undefined};}
async function refresh(){
  if(!active)return;
  const g=generation,a=active,c=controller;unquote();
  msg('Reading the canonical draw state…');
  const opts=options();
  const p=c?await c.recover(a):null;
  const result=p?{phase:'pending',address:a}:(c?await c.inspect(a,opts):await inspectDraw({rpc:publicRpc,manifest,address:a,deploymentHash:opts.deploymentHash,cache}));
  if(a!==active||g!==generation||c!==controller)return;
  state=result;pending=p;
  if(state.creation){
    $('birth').value=state.creation.hash;
    history.replaceState(null,'',location.pathname+'?'+new URLSearchParams({batch:a,deployment:state.creation.hash}));
  }
  setLast();msg(p?'A transaction is awaiting confirmation.':state.phase==='undeployed'&&!controller?'No deployment is visible at this address.':'');
  paint();
}
async function selectAddress(value,hash){
  const a=getAddress(value);
  if(hash&&!isHexString(hash,32))throw Error('Enter a full deployment hash or leave it empty.');
  if(a!==active){state=null;pending=null;unquote();$('signature').value='';}
  $('batch').value=a;$('birth').value=hash||'';active=a;
  history.replaceState(null,'',location.pathname+'?'+new URLSearchParams({batch:a,...(hash?{deployment:hash}:{})}));
  await refresh();
}
async function review(){
  const c=controller,a=active,g=generation;requireConnected(c);
  unquote();msg('Checking the next transaction and estimating its testnet fee…');
  const r=await c.next(a,options());
  if(c!==controller||a!==active||g!==generation)return;
  pending=r.pending||null;state=r.state;state.reason=r.reason;quote=r.action;
  if(quote)$('quote').textContent=quote.label+' · fee allowance '+formatEther(quote.feeWei)+' test ETH · wallet balance '+formatEther(quote.balanceWei)+' test ETH.';
  setLast();msg(r.reason||'Review the estimated step before opening your wallet.');paint();
}
function requireConnected(c){if(!c)throw Error('Connect a Robinhood testnet wallet first.');}
function scheduleReceipt(hash,attempt=0){
  clearTimeout(poll);
  if(attempt>=6)return;
  poll=setTimeout(async()=>{
    if(!active||!controller||document.hidden)return;
    if(running){scheduleReceipt(hash,attempt+1);return;}
    try{if(await wallet.request({method:'eth_getTransactionReceipt',params:[hash]})) await task(refresh);
      else scheduleReceipt(hash,attempt+1);
    } catch{}
  },Math.min(3000+attempt*1500,10000));
}
$('provider').onchange=()=>select(Number($('provider').value));
$('connect').onclick=()=>task(()=>connect(true));
$('network').onclick=()=>task(async()=>{
  const w=wallet,hex='0xb626';
  try{await w.request({method:'wallet_switchEthereumChain',params:[{chainId:hex}]});}
  catch(e){
    if(Number(e.code)!==4902&&Number(e.data?.originalError?.code)!==4902)throw e;
    await w.request({method:'wallet_addEthereumChain',params:[{chainId:hex,chainName:'Robinhood Testnet',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[rpcUrl],blockExplorerUrls:[explorer]}]});
  }
  await connect(false);
});
$('lookup').onsubmit=e=>{e.preventDefault();task(()=>selectAddress($('batch').value.trim(),$('birth').value.trim()));};
$('batch').oninput=()=>{
  if($('batch').value.trim().toLowerCase()!==active?.toLowerCase() && $('birth').value===state?.creation?.hash) $('birth').value='';
};
$('prepare').onclick=()=>task(async()=>{await selectAddress(await controller.prepareDeployment());msg('Deployment prepared. Estimate the next transaction to continue.');});
$('recover-deploy').onclick=()=>task(async()=>{await selectAddress(await controller.recoverDeployment());msg('Prepared the replacement deployment at its unused nonce.');});
$('refresh').onclick=()=>task(refresh);$('next').onclick=()=>task(review);
$('seat-count').onchange=()=>{unquote();paint();};$('signature').oninput=()=>{unquote();paint();};
$('send').onclick=()=>task(async()=>{
  const c=controller,a=active,q=quote,g=generation; requireConnected(c);
  msg('Review the transaction in your wallet.');
  try{
    const {hash}=await c.send(a,q,options());
    if(c!==controller||a!==active||g!==generation)return;
    unquote();pending=c.getPending(a);setLast();msg('Submitted. The next step unlocks after the receipt is confirmed.');scheduleReceipt(hash);
  }catch(e){
    unquote();if(c===controller&&a===active){pending=c.getPending(a);setLast();}throw e;
  }
});
$('reconcile').onclick=()=>task(async()=>{await controller.recover(active,$('tx-hash').value.trim()||undefined);await refresh();});
$('release').onclick=()=>task(async()=>{await controller.releaseUnsent(active);await refresh();});
$('download').onclick=()=>task(async()=>{
  msg('Recovering all eight NFT records and comparing the cabinet hashes…');
  const rpc=controller?(method,params)=>wallet.request({method,params}):publicRpc;
  const verified=await verifyDrawArtwork({rpc,manifest,state});
  const url=URL.createObjectURL(new Blob([JSON.stringify(verified,null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='trenches-public-draw-proof.json';document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),2000);msg('All eight artwork and metadata hashes matched. The proof is ready.');
});
discover();window.addEventListener('ethereum#initialized',discover,{once:true});paint();
try{
  const response=await fetch('./manifest.json');if(!response.ok)throw Error('The draw package did not load.');
  const bytes=await response.arrayBuffer(),digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if(Array.from(digest,x=>x.toString(16).padStart(2,'0')).join('')!==PUBLIC_DRAW_MANIFEST_SHA256)throw Error('The draw package could not be verified. Reload the published release.');
  manifest=JSON.parse(new TextDecoder().decode(bytes));
  if(manifest.schema!=='trenches/public-draw/1'||manifest.chainId!==chainId||manifest.size!==4)throw Error('Unexpected draw package.');
  for(const [kind,label] of ['Trench plans','Resident portraits'].entries())$('catalogue').append(element('h3',label),element('p',manifest.records.filter(r=>r.kind===kind).map(r=>r.name).join(' · ')));
  msg();paint();
  if(params.get('batch')) await task(()=>selectAddress(params.get('batch'),params.get('deployment')));
}catch(e){msg(helpError(e),true);}
