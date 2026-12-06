import { createCanaryController } from '../wallet-controller.mjs';

const $ = id => document.getElementById(id);
const chainId = 46630;
const explorer = 'https://explorer.testnet.chain.robinhood.com';
const manifestDigest = 'c3edbc9b968e65d8424907dcd950046b6b73283d3d7da0a74bd436daa05c398d';
const wallets = [];
let manifest, manifestError, selected, connected = false, busy = false;
let account, network, controller, state, sessionChanged = false, poll;

function notice(message = '', error = false) {
  $('status').textContent = message;
  $('status').classList.toggle('error', error);
}

function errorText(error) {
  if (error?.code === 4001 || error?.code === 'ACTION_REJECTED') return 'Wallet request declined.';
  return String(error?.shortMessage || error?.message || error || 'Request failed.').slice(0, 380);
}

function eth(wei) {
  if (wei == null) return 'Unavailable';
  const raw = BigInt(wei).toString().padStart(19, '0');
  return (raw.slice(0,-18) + '.' + raw.slice(-18)).replace(/\.?0+$/, '') + ' test ETH';
}

function proofRow(label, value) {
  const row = document.createElement('div');
  const key = document.createElement('dt'), display = document.createElement('dd');
  key.textContent = label;
  display.textContent = String(value);
  display.className = 'address';
  row.append(key, display);
  return row;
}

function paint() {
  clearTimeout(poll);
  const onChain = Boolean(account && network === chainId);
  const active = Boolean(onChain && state && state.phase !== 'missing');
  $('connect').hidden = Boolean(account);
  $('connect').disabled = busy || !manifest || !selected;
  $('provider').disabled = busy || wallets.length < 2;
  $('wallet-picker').hidden = Boolean(account);
  $('network').hidden = !account || onChain;
  $('network').disabled = busy;
  $('account-box').hidden = !account;
  $('retry').hidden = !onChain || Boolean(controller && state) || !manifest;
  $('retry').disabled = busy;
  $('account').textContent = account || '';
  $('chain-state').textContent = onChain ? 'Chain 46630' : account ? 'Switch network' : 'Disconnected';
  $('wallet-help').textContent = manifestError || (!wallets.length ? 'Open this page in a browser with Rabby or another EVM wallet installed.' :
    !account ? 'Connect the issuing wallet to start or resume.' : !onChain ? 'Select Robinhood testnet in this wallet.' : '');
  $('wallet-help').hidden = !$('wallet-help').textContent;
  $('import-checkpoint').disabled = busy || !controller;
  $('setup').hidden = !controller || state?.phase !== 'missing';
  $('start').disabled = busy || !controller;
  $('active').hidden = !active;
  $('backup').hidden = !active;
  $('reconcile').hidden = !active || state?.phase !== 'pending';
  $('release').hidden = !active || !state?.canRelease;
  for (const id of ['copy-checkpoint','export-checkpoint','recover','release','refresh']) $(id).disabled = busy;
  if (!active) return;

  const { phase, step, confirmed, total, txHash, proof } = state;
  $('dest').textContent = state.recipient || 'Unknown';
  $('contract').textContent = state.address || 'Awaiting deployment';
  $('action-heading').textContent = phase === 'blocked' && step ? 'Wallet balance' : ({ ready:'Next transaction', pending:'Awaiting confirmation', blocked:'Recovery needed', complete:'Rehearsal complete' })[phase] || 'Checking rehearsal';
  $('progress-label').textContent = (confirmed ?? 0) + ' / ' + (total ?? manifest.steps);
  $('progress').max = total || manifest.steps;
  $('progress').value = confirmed || 0;
  $('step-name').textContent = phase === 'complete' ? 'Art and custody verified after transfer.' : state.message || step?.label || '';
  const estimate = step?.feeWei != null && state.balanceWei != null;
  const affordable = !estimate || BigInt(step.feeWei) <= BigInt(state.balanceWei);
  $('fee-info').hidden = !step;
  $('fee').textContent = eth(step?.feeWei);
  $('balance').textContent = eth(state.balanceWei);
  $('send').hidden = phase !== 'ready' || !step;
  $('send').disabled = busy || !step || !affordable || !estimate;
  $('send').textContent = !estimate ? 'Refresh to estimate network fee' : !affordable ? 'Add test ETH for the network fee' :
    'Review ' + (step?.label || 'transaction') + ' in wallet';
  const last = state.transactions?.at(-1);
  $('last-tx').hidden = !/^0x[0-9a-f]{64}$/i.test(last?.hash || '');
  if (!$('last-tx').hidden) {
    $('last-tx').href = explorer + '/tx/' + last.hash;
    $('last-tx').textContent = 'Last transaction · ' + last.outcome + ' ↗';
  } else $('last-tx').removeAttribute('href');
  $('pending-link').hidden = !/^0x[0-9a-f]{64}$/i.test(txHash || '');
  if (!$('pending-link').hidden) $('pending-link').href = explorer + '/tx/' + txHash;
  else $('pending-link').removeAttribute('href');
  $('results').hidden = phase !== 'complete' || !proof;
  if (!$('results').hidden) $('proof-details').replaceChildren(...[
    ['Trench',proof.trench], ['Resident',proof.resident], ['Token-bound account',proof.desk],
    ['Controller',proof.controller], ['Verified at block',proof.block]
  ].filter(([,value]) => value != null).map(([key,value]) => proofRow(key,value)));
  if (phase === 'pending' && !busy && !document.hidden) poll = setTimeout(refresh, 8500);
}

function resetSession() {
  controller = null; state = null; account = null; network = null;
}

function changed() {
  sessionChanged = true;
  resetSession(); paint();
  if (!busy && connected) void task(async () => {});
}

function selectWallet(index) {
  if (selected) for (const event of ['accountsChanged','chainChanged','disconnect']) selected.removeListener?.(event, changed);
  connected = false;
  resetSession();
  selected = wallets[index]?.wallet;
  if (selected) for (const event of ['accountsChanged','chainChanged','disconnect']) selected.on?.(event, changed);
  $('provider').value = String(index);
  notice(); paint();
}

function offerWallet(wallet, name, preferred = false) {
  if (!wallet || typeof wallet.request !== 'function') return;
  const known = wallets.findIndex(entry => entry.wallet === wallet);
  if (known >= 0) {
    if (name && name !== 'Browser wallet') $('provider').options[known].textContent = name;
    return;
  }
  if (wallets.length === 0) $('provider').replaceChildren();
  const index = wallets.push({wallet,name}) - 1;
  $('provider').add(new Option(name, String(index)));
  if (!selected || (preferred && !connected && !busy)) selectWallet(index);
  else paint();
}

window.addEventListener('eip6963:announceProvider', ({detail}) => {
  const name = String(detail?.info?.name || 'Browser wallet').slice(0,70);
  offerWallet(detail?.provider, name, detail?.info?.rdns === 'io.rabby' || detail?.provider?.isRabby);
});
function discover() {
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  if (wallets.length === 0) {
    const providers = window.ethereum?.providers || [window.ethereum];
    for (const wallet of providers) offerWallet(wallet, wallet?.isRabby ? 'Rabby' : 'Browser wallet', wallet?.isRabby);
  }
  if (!wallets.length) $('provider').replaceChildren(new Option('No wallet detected'));
  paint();
}
window.addEventListener('ethereum#initialized', discover, { once:true });
$('provider').onchange = () => selectWallet(Number($('provider').value));

function storageForSession() {
  const key = 'trenches.gen0-checkpoint-storage-test';
  try {
    const storage = window.localStorage;
    storage.setItem(key,'1');
    if (storage.getItem(key) !== '1') throw Error();
    storage.removeItem(key);
    return storage;
  } catch {
    throw Error('Enable local site storage so the rehearsal can save each request before you sign.');
  }
}

async function sync() {
  if (!selected || !connected) return;
  resetSession();
  const wallet = selected;
  const [accounts, id] = await Promise.all([wallet.request({method:'eth_accounts'}), wallet.request({method:'eth_chainId'})]);
  if (wallet !== selected || sessionChanged) return;
  account = accounts?.[0] || null;
  network = Number(id);
  if (!account || network !== chainId || !manifest) return;
  const next = createCanaryController({wallet,manifest,storage:storageForSession()});
  const status = await next.inspect();
  if (wallet !== selected || sessionChanged) return;
  controller = next;
  state = status;
}

// Wallet changes invalidate an in-flight result, including while a signature dialog is open.
async function task(action) {
  if (busy) return;
  busy = true; notice(); paint();
  try {
    await action();
  } catch (error) {
    notice(errorText(error), true);
  } finally {
    while (sessionChanged && connected) {
      sessionChanged = false;
      try { await sync(); } catch (error) { notice(errorText(error), true); }
    }
    busy = false;
    paint();
  }
}

async function refresh() {
  await task(async () => {
    if (!controller) { await sync(); return; }
    const current = controller;
    const result = await current.inspect();
    if (current === controller) state = result;
  });
}
$('refresh').onclick = refresh;
$('retry').onclick = refresh;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) clearTimeout(poll);
  else if (state?.phase === 'pending') refresh();
});
window.addEventListener('storage', event => {
  if (event.key?.startsWith('trenches') && event.key !== 'trenches.gen0-checkpoint-storage-test' && controller && !busy) refresh();
});

$('connect').onclick = () => task(async () => {
  connected = true;
  await selected.request({method:'eth_requestAccounts'});
  sessionChanged = true;
});
$('network').onclick = () => task(async () => {
  const hex = '0x' + chainId.toString(16);
  try {
    await selected.request({method:'wallet_switchEthereumChain',params:[{chainId:hex}]});
  } catch (error) {
    if (Number(error?.code) !== 4902 && Number(error?.data?.originalError?.code) !== 4902) throw error;
    await selected.request({method:'wallet_addEthereumChain',params:[{chainId:hex,chainName:'Robinhood Testnet',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:['https://rpc.testnet.chain.robinhood.com'],blockExplorerUrls:[explorer]}]});
  }
  sessionChanged = true;
});

async function mutate(action) {
  await task(async () => {
    const current = controller;
    if (!current) return;
    try {
      const result = await action(current);
      if (current === controller) state = result;
    } catch (error) {
      // A wallet may close immediately after broadcasting. Re-read the checkpoint before offering another action.
      if (current === controller) {
        try { state = await current.inspect(); } catch { state = null; sessionChanged = true; }
      }
      throw error;
    }
  });
}
$('setup').onsubmit = event => { event.preventDefault(); return mutate(c => c.start($('recipient').value.trim())); };
$('send').onclick = () => {
  const id = state?.step?.id;
  if (state?.phase === 'ready' && id) mutate(async c => {
    notice('Review the transaction in your wallet.');
    const result = await c.sendNext(id);
    notice();
    return result;
  });
};
$('reconcile').onsubmit = event => {
  event.preventDefault();
  return mutate(c => c.recover($('recover-hash').value.trim()));
};
$('release').onclick = () => { if (state?.canRelease) mutate(c => c.releaseUnsent()); };

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text],{type:'application/json'}));
  const anchor = Object.assign(document.createElement('a'), {href:url,download:name});
  document.body.append(anchor); anchor.click(); anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
$('export-checkpoint').onclick = () => task(async () => download('trenches-gen0-checkpoint.json',await controller.exportCheckpoint()));
$('copy-checkpoint').onclick = () => task(async () => {
  const checkpoint = await controller.exportCheckpoint();
  if (!navigator.clipboard) throw Error('Clipboard access is unavailable here. Choose Download checkpoint.');
  await navigator.clipboard.writeText(checkpoint); notice('Checkpoint copied.');
});
$('export-proof').onclick = () => {
  if (!state?.proof || state.phase !== 'complete') return;
  download('trenches-gen0-testnet-proof.json',JSON.stringify({environment:'Robinhood testnet',...state.proof,transactions:state.transactions},(_,v) => typeof v === 'bigint' ? String(v) : v,2));
};
$('import-checkpoint').onchange = () => {
  const file = $('import-checkpoint').files?.[0]; $('import-checkpoint').value = '';
  if (!file) return;
  mutate(async c => {
    if (file.size > 256_000) throw Error('Select a Gen 0 checkpoint under 256 KB.');
    return c.importCheckpoint(await file.text());
  });
};

discover();
try {
  const response = await fetch('./manifest.json');
  if (!response.ok) throw Error('Manifest response failed');
  const bytes = await response.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',bytes));
  if (Array.from(hash,b => b.toString(16).padStart(2,'0')).join('') !== manifestDigest) throw Error('Unexpected release');
  const data = JSON.parse(new TextDecoder().decode(bytes));
  if (data.chainId !== chainId || data.steps !== 13 || data.records?.length !== 2) throw Error('Unexpected manifest');
  for (const [i,kind] of ['trench','resident'].entries()) {
    const record = data.records[i];
    if (record.kind !== kind || !record.image?.startsWith('data:image/svg+xml;base64,')) throw Error('Unexpected preview');
    const img = $(kind+'-image'); img.src = record.image; img.hidden = false;
  }
  manifest = data;
} catch {
  manifestError = 'The artwork package could not be verified. Reload this page to fetch the current release.';
}
paint();
