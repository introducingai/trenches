const $=id=>document.getElementById(id);
const packageResponse=await fetch('/canary-package.json');
if(!packageResponse.ok)throw Error('Canary package unavailable');
const pkg=await packageResponse.json();
const chain='0x1237',explorer='https://robinhoodchain.blockscout.com',endpoint='https://rpc.mainnet.chain.robinhood.com/';
const namespace='trenches/canary/4663/'+pkg.keccak256+'/';
const wallets=new Map();
let provider,account,venue,readHash,quote,poll,busy=false;
const req=(method,params=[])=>provider.request({method,params});
async function read(method,params){
  if(provider&&BigInt(await req('eth_chainId'))===4663n)return req(method,params);
  const r=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(15000)});
  if(!r.ok)throw Error('Robinhood RPC unavailable');const body=await r.json();
  if(body.error)throw Error(body.error.message);return body.result;
}
function status(text){$('status').textContent=text;}
function clearQuote(){quote=null;$('deploy').hidden=true;$('mark').hidden=true;}
function reset(){clearInterval(poll);clearQuote();account=null;venue=null;readHash=null;$('account').textContent='';$('observation').hidden=true;$('estimate').disabled=true;$('estimate-mark').disabled=true;}
function changed(){reset();status('Wallet or network changed. Reconnect to continue.');}
function announce(id,name,p){
  if(!p?.request||wallets.has(id))return;
  wallets.set(id,p);$('wallet').add(new Option(name,id));
  if(!account&&name==='Rabby Wallet')$('wallet').value=id;
  $('connect').disabled=false;
  if(!account)status('');
}
window.addEventListener('eip6963:announceProvider',e=>announce(e.detail.info.uuid,e.detail.info.name,e.detail.provider));
window.dispatchEvent(new Event('eip6963:requestProvider'));
if(!wallets.size&&window.ethereum)announce('injected','Browser wallet',window.ethereum);
if(!wallets.size){$('connect').disabled=true;status('Open this page in a browser with an EVM wallet to issue a pair.');}
function action(fn){return async()=>{if(busy)return;busy=true;try{await fn();}catch(e){status(e.shortMessage||e.message||'Request failed.');}finally{busy=false;}};}
const saved=k=>localStorage.getItem(namespace+k);
function save(k,v){if(v)localStorage.setItem(namespace+k,v);else localStorage.removeItem(namespace+k);}
function link(label,url){const a=document.createElement('a');a.href=url;a.textContent=label;$('items').append(a);}
function follow(hash){clearInterval(poll);poll=setInterval(()=>{if(!busy&&!document.hidden)action(()=>inspect(hash))();},8000);}
async function inspect(hash){
  if(!/^0x[0-9a-f]{64}$/i.test(hash))throw Error('Enter the full deployment transaction hash.');
  const [tx,receipt]=await Promise.all([read('eth_getTransactionByHash',[hash]),read('eth_getTransactionReceipt',[hash])]);
  if(tx&&(tx.to!=null||tx.input?.toLowerCase()!==pkg.deploy.toLowerCase()))throw Error('This transaction does not deploy this canary.');
  if(!receipt){status('Waiting for deployment confirmation · '+hash);follow(hash);return;}
  if(!tx)throw Error('Missing deployment transaction. Retry the receipt.');
  if(BigInt(receipt.status)!==1n){clearInterval(poll);if(account&&saved(account)===hash){save(account,null);$('estimate').disabled=false;}throw Error('Deployment reverted. Check its receipt before retrying.');}
  const coordinator=receipt.contractAddress;
  const getter=(to,data)=>read('eth_call',[{to,data},'latest']);
  const addresses=await Promise.all(['trench','resident'].map(async key=>{
    const r=await getter(coordinator,pkg.selectors[key]);
    if(!/^0x0{24}[0-9a-f]{40}$/i.test(r))throw Error('Invalid collection response');
    return '0x'+r.slice(-40);
  }));
  const marked=BigInt(await getter(addresses[0],pkg.selectors.marked))===1n;
  const markKey='mark/'+coordinator;
  const pending=saved(markKey),confirmed=pending?await read('eth_getTransactionReceipt',[pending]):null;
  if(confirmed&&BigInt(confirmed.status)===0n)save(markKey,null);
  readHash=hash;venue=coordinator;$('observation').hidden=false;
  $('receipt').textContent='Pair issued in block '+Number(BigInt(receipt.blockNumber))+'.';
  $('items').replaceChildren();link('Deployment receipt',explorer+'/tx/'+hash);
  for(const [i,name] of ['Trench','Resident'].entries()){
    link(name+' on OpenSea','https://opensea.io/assets/robinhood/'+addresses[i]+'/1');
    link(name+' contract',explorer+'/address/'+addresses[i]);
  }
  if(account===tx.from.toLowerCase()){save(account,hash);$('estimate').disabled=true;}
  $('estimate-mark').disabled=marked||!account||tx.from.toLowerCase()!==account||Boolean(pending&&!confirmed);
  $('mark-state').textContent=marked?'Wall mark confirmed. Check both items for the update.':pending&&!confirmed?'Mark pending · '+pending:'Both items are at birth.';
  status('');
  if(pending&&!confirmed&&!marked)follow(hash);else clearInterval(poll);
}
$('restore').onclick=action(async()=>{
  clearInterval(poll);clearQuote();venue=null;readHash=null;
  $('observation').hidden=true;$('estimate-mark').disabled=true;
  await inspect($('restore-hash').value.trim());
});
$('wallet').onchange=changed;
$('connect').onclick=action(async()=>{
  provider?.removeListener?.('accountsChanged',changed);provider?.removeListener?.('chainChanged',changed);reset();
  provider=wallets.get($('wallet').value);if(!provider)throw Error('An EVM wallet is required.');
  if(BigInt(await req('eth_chainId'))!==4663n){
    try{await req('wallet_switchEthereumChain',[{chainId:chain}]);}catch(e){
      if(e.code!==4902)throw e;
      await req('wallet_addEthereumChain',[{chainId:chain,chainName:'Robinhood Chain',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:[endpoint],blockExplorerUrls:[explorer]}]);
    }
  }
  if(BigInt(await req('eth_chainId'))!==4663n)throw Error('Select Robinhood mainnet in your wallet.');
  account=(await req('eth_requestAccounts'))[0]?.toLowerCase();if(!account)throw Error('No account connected.');
  provider.on?.('accountsChanged',changed);provider.on?.('chainChanged',changed);$('account').textContent=account;
  const existing=saved(account);$('estimate').disabled=Boolean(existing);
  if(existing)await inspect(existing);else status('Connected to Robinhood mainnet.');
});
async function signer(){
  if(!account||BigInt(await req('eth_chainId'))!==4663n||(await req('eth_accounts'))[0]?.toLowerCase()!==account)throw Error('Reconnect to Robinhood mainnet before signing.');
}
const transaction=kind=>kind==='deploy'?{from:account,value:'0x0',data:pkg.deploy}:{from:account,to:venue,value:'0x0',data:pkg.selectors.mark};
async function estimate(kind){
  clearQuote();await signer();const tx=transaction(kind);
  if(kind==='deploy'&&saved(account))throw Error('Recover the existing deployment first.');
  const [gas,rate]=await Promise.all([req('eth_estimateGas',[tx]),req('eth_gasPrice')]);
  const wei=BigInt(gas)*BigInt(rate),eth=(wei/10n**18n)+'.'+(wei%10n**18n).toString().padStart(18,'0');
  quote={kind,from:account,to:tx.to,time:Date.now()};
  status(Number(BigInt(gas)).toLocaleString()+' estimated gas · '+eth+' ETH at the current gas price. Your wallet shows the final fee.');
  $(kind==='deploy'?'deploy':'mark').hidden=false;
}
async function send(kind){
  await signer();const tx=transaction(kind);
  if(quote?.kind!==kind||quote.from!==account||quote.to!==tx.to||Date.now()-quote.time>120000)throw Error('Refresh the fee estimate.');
  const key=kind==='deploy'?account:'mark/'+venue,dep=readHash;
  if(saved(key))throw Error('This transaction is already recorded. Recover its receipt.');
  clearQuote();
  const hash=await req('eth_sendTransaction',[{...tx,chainId:chain}]);save(key,hash);status('Submitted · '+hash);
  if(kind==='deploy')$('estimate').disabled=true;else $('estimate-mark').disabled=true;
  await inspect(kind==='deploy'?hash:dep);
}
$('estimate').onclick=action(()=>estimate('deploy'));$('estimate-mark').onclick=action(()=>estimate('mark'));
$('deploy').onclick=action(()=>send('deploy'));$('mark').onclick=action(()=>send('mark'));
