// EIP-6963 discovery is passive. Only the selected provider receives the account request.
export function walletChooser(win, trigger, onAccount) {
  const providers = new Map();
  let selected, account = '', busy = false, restoring = 0;
  const dialog = document.createElement('dialog');
  dialog.className = 'wallet-dialog';
  dialog.setAttribute('aria-labelledby','wallet-title');
  dialog.innerHTML = '<h2 id="wallet-title">Choose a wallet</h2><p>Connect to view your holdings on Robinhood Chain.</p><div class="wallet-options"></div><p role="status"></p><button type="button" data-close>Close</button>';
  document.body.append(dialog);
  const list = dialog.querySelector('.wallet-options'), status = dialog.querySelector('[role=status]');
  const remember = key => {try{key ? sessionStorage.setItem('strata.wallet',key) : sessionStorage.removeItem('strata.wallet')}catch{}};
  function accounts(values) {
    account = Array.isArray(values) && /^0x[0-9a-f]{40}$/i.test(values[0]) ? values[0].toLowerCase() : '';
    trigger.textContent = account ? account.slice(0,6)+'…'+account.slice(-4) : 'Connect wallet';
    onAccount(account);
  }
  function detach() {
    selected?.provider.removeListener?.('accountsChanged',accounts);
    selected?.provider.removeListener?.('disconnect',disconnect);
    selected = undefined;
  }
  function disconnect(){++restoring;detach();remember('');accounts([]);draw();}
  function bind(entry,values) {
    detach();selected=entry;
    entry.provider.on?.('accountsChanged',accounts);
    entry.provider.on?.('disconnect',disconnect);
    remember(entry.key);accounts(values);
  }
  function draw() {
    list.replaceChildren();
    for(const entry of providers.values()){
      const button=document.createElement('button');button.type='button';
      button.textContent=entry.name+(selected===entry&&account?' (connected)':'');button.disabled=busy;
      button.onclick=async()=>{
        ++restoring;busy=true;draw();status.textContent='Waiting for '+entry.name+'…';
        try{
          const values=await entry.provider.request({method:'eth_requestAccounts'});
          if (!/^0x[0-9a-f]{40}$/i.test(values?.[0])) throw Error();
          bind(entry,values);dialog.close();
        }catch(e){status.textContent=e.code===4001?'Connection cancelled.':'Could not connect. Unlock the wallet and try again.';}
        finally{busy=false;draw();}
      };list.append(button);
    }
    if(!providers.size){const p=document.createElement('p');p.textContent='No browser wallets detected. Open this address in your wallet browser, or enable a wallet extension.';list.append(p);}
    if(account){const b=document.createElement('button');b.textContent='Disconnect from Strata';b.onclick=()=>{disconnect();dialog.close()};list.append(b);}
  }
  function add(provider,name,key) {
    if(typeof provider?.request!=='function'||providers.has(provider))return;
    const entry={provider,name:String(name||'Browser wallet').slice(0,64),key};providers.set(provider,entry);draw();
    let saved;try{saved=sessionStorage.getItem('strata.wallet')}catch{}
    if(key&&saved===key&&!selected&&!busy){const seq=restoring;provider.request({method:'eth_accounts'}).then(values=>{if(seq===restoring&&!selected&&!busy&&values?.length)bind(entry,values)}).catch(()=>{});}
  }
  win.addEventListener('eip6963:announceProvider',e=>{if(e.detail?.info?.uuid)add(e.detail.provider,e.detail.info.name,e.detail.info.rdns||'')});
  const discover=()=>win.dispatchEvent(new Event('eip6963:requestProvider'));
  discover();
  function openChooser(){
    discover();
    const old=win.ethereum?.providers;
    for(const p of Array.isArray(old)?old:win.ethereum?[win.ethereum]:[]){
      const name=p.isRabby?'Rabby':p.isPelagus?'Pelagus':p.isCoinbaseWallet?'Coinbase Wallet':p.isMetaMask?'MetaMask-compatible wallet':'Browser wallet';
      if(!providers.size||Array.isArray(old)) add(p,name,'');
    }
    status.textContent='';draw();dialog.showModal();
  };
  trigger.onclick=()=>{
    if(account) win.location.assign('./profile.html');
    else openChooser();
  };
  dialog.querySelector('[data-close]').onclick=()=>dialog.close();
  function onBackdrop(event) {
    if (event.target !== dialog) return false;
    const {left, right, top, bottom} = dialog.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
  }
  let backdropPointer = null, releasedOutside = false;
  dialog.onpointerdown = event => {
    backdropPointer = event.isPrimary && event.button === 0 && onBackdrop(event) ? event.pointerId : null;
    releasedOutside = false;
  };
  dialog.onpointerup = event => { releasedOutside = backdropPointer === event.pointerId && onBackdrop(event); };
  dialog.onpointercancel = () => { backdropPointer = null; releasedOutside = false; };
  dialog.onclick = event => {
    if (releasedOutside && onBackdrop(event)) dialog.close();
    releasedOutside = false;
  };
  return {open:openChooser,disconnect};

}
