import {mountCarrier} from './carrier-player.mjs';
import {archiveSources} from './genesis-archive-source.mjs';
import {walletChooser} from './wallet.mjs';
import {canaries,fieldOrigin} from './market-data.mjs';
import {registerProfiles,readProfile,resolveDiscoveredPairs} from './portfolio-policy.mjs';
import {genesisProfiles,discoveredGenesisProfile} from './deployment-registry.mjs';
const profiles=registerProfiles(canaries,genesisProfiles(fieldOrigin));
const $=id=>document.getElementById(id);
const portfolio=document.body.dataset.accountPage==='portfolio';
const indexPanel = document.createElement('section');
indexPanel.className = 'card';
indexPanel.setAttribute('aria-live', 'polite');
if (portfolio) $('portfolio-panel').append(indexPanel);

async function refreshIndex(holder, current) {
  indexPanel.replaceChildren(node('h3', 'Genesis ownership index'));
  const base = fieldOrigin + '/api/ecosystem/ownership';
  async function read(url) {
    const response = await fetch(url, {credentials:'omit', signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw Error('Unavailable');
    return response.json();
  }
  try {
    const {collections} = await read(base + '/health');
    const collection = collections.find(item => item.id === 'genesis' && item.chainId === 46630);
    if (current !== generation) return;
    if (!collection) {
      indexPanel.append(node('p', 'Genesis indexing is not configured.'));
      return;
    }
    if (collection.state !== 'projected' || !/^\d+$/.test(String(collection.block))) {
      indexPanel.append(node('p', 'Index status: ' + collection.state));
      return;
    }
    indexPanel.append(node('p', 'Indexed block ' + collection.block + (collection.lag == null ? ' · chain-tip lag unavailable' : ' · ' + collection.lag + ' blocks behind observed tip')));
    indexPanel.append(node('p', 'Index freshness: ' + (collection.freshness ?? 'unknown') + (collection.observationSource ? ' · ' + collection.observationSource : '')));
    if (Number.isFinite(collection.observedAt)) {
      const age = Date.now() - collection.observedAt;
      const time = new Date(collection.observedAt);
      const stamp = node('time', time.toLocaleString());
      stamp.dateTime = time.toISOString();
      const observation = node('p', age >= 900000 ? 'Snapshot overdue · last chain observation ' : 'Last chain observation ');
      observation.append(stamp);
      indexPanel.append(observation);
    }
    if (!holder) return;
    const query = new URLSearchParams({collection:'genesis', holder});
    const snapshot = await read(base + '?' + query);
    if (current !== generation) return;
    if (snapshot.state !== 'candidate-only' || !Array.isArray(snapshot.assets)) throw Error('Invalid snapshot');
    const candidates = snapshot.assets.map(asset => {
      if (asset.chainId !== 46630 || asset.state !== 'candidate' || asset.owner?.toLowerCase() !== holder.toLowerCase() || !/^\d+$/.test(asset.tokenId)) throw Error('Invalid candidate');
      return '#' + asset.tokenId;
    });
    indexPanel.append(node('p', candidates.length
      ? 'Candidates at block ' + snapshot.block + ' (custody unverified): ' + candidates.join(', ')
      : 'No candidates in the indexed snapshot at block ' + snapshot.block + '.'));
    return snapshot;
  } catch {
    if (current === generation) indexPanel.append(node('p', 'Index data unavailable.'));
  }
}
let account='',generation=0;
let carrierCleanups=[];
$('profile-panel').hidden=portfolio;
$('portfolio-panel').hidden=!portfolio;
$('account-title').textContent=portfolio?'Your portfolio':'Your profile';
for(const link of document.querySelectorAll('.account-tabs a')) {
  if(link.href===location.href.split('?')[0])link.setAttribute('aria-current','page');
}
const wallet=walletChooser(window,$('wallet'),address=>{
  account=address;
  $('account-address').textContent=address||'Connect a wallet to open your collection.';
  $('copy-address').disabled=!address;
  $('profile-state').textContent=address?'Connected. Use Wallet settings to switch accounts or disconnect.':'Your profile opens after you choose a wallet.';
  refresh();
});
$('manage-wallet').onclick=()=>wallet.open();
$('copy-address').onclick=async()=>{if(!account)return;try{await navigator.clipboard.writeText(account);$('account-action-state').textContent='Address copied.';}catch{$('account-action-state').textContent='Clipboard unavailable. Select the address to copy it.';}};
$('reload-holdings').onclick=refresh;
$('search').onkeydown=e=>{if(e.key==='Enter')location.assign('./collection.html?q='+encodeURIComponent(e.target.value))};
function node(tag,text){const e=document.createElement(tag);e.textContent=text;return e;}
async function refresh(){
  for(const cleanup of carrierCleanups)cleanup();carrierCleanups=[];
  const current=++generation,holder=account;
  const discovery = portfolio ? refreshIndex(holder, current) : Promise.resolve();
  $('holdings').replaceChildren();
  $('read-issues').replaceChildren();
  for(const id of ['holdings-confirmed','holdings-verified','holdings-unavailable'])$(id).textContent='—';
  if(!holder){$('holdings-state').textContent='Connect your wallet to read its registered holdings.';return;}
  if(!portfolio)return;
  $('holdings-state').textContent='Reading registered contracts…';
  const read=async p=>{
    const response=await fetch(p.custody==='wallet'?fieldOrigin+'/api/ecosystem/canary/'+p.registration.kind:p.readUrl,{credentials:'omit',signal:AbortSignal.timeout(22000)});
    if(!response.ok)throw Error('Read unavailable');
    return response.json();
  };
  const results=await Promise.all(profiles.map(async profile=>({profile,...await readProfile(profile,holder,read)})));
  const snapshot=await discovery;
  if(current!==generation)return;
  const genesis=profiles.find(p=>p.id==='genesis'&&p.trench);
  if(snapshot&&genesis){
    try{
      const resolved=await resolveDiscoveredPairs(snapshot,genesis.trench,holder,id=>discoveredGenesisProfile(genesis,id),read);
      if(current!==generation)return;
      for(const item of resolved){
        if(item.profile){
          const i=results.findIndex(r=>r.profile.id===item.profile.id);
          if(i>=0)results[i]=item;else results.push(item);
        }else results.push({...item,profile:{id:'genesis-'+item.tokenId,name:'Genesis #'+item.tokenId}});
      }
    }catch{if(current!==generation)return;indexPanel.append(node('p','Candidate custody resolution unavailable.'));}
  }
  if(current!==generation)return;
  let count=0,failures=0,verified=0;
  for(const result of results){
    if(result.state==='not-owned')continue;
    if(result.state!=='confirmed'){
      failures++;
      const card=node('article','');card.className='card holding';
      card.append(node('h3',result.profile.name||result.profile.registration?.name||result.profile.id),node('p',{'not-configured':'Deployment or read endpoint not registered','unavailable':'Chain data unavailable','invalid':'Ownership evidence invalid'}[result.state]||'Verification unavailable'));
      $('read-issues').append(card);continue;
    }
    if(result.profile.custody==='trench'){
      count+=2;
      const card=node('article','');card.className='card holding';
      card.append(node('h3',result.profile.name||result.profile.id),node('p','Robinhood testnet · Pair #'+result.profile.trench.tokenId+' · Verified custody at block '+result.block),node('p','Resident custodian: '+result.custodian),node('p','Effective collector: '+result.effectiveHolder),node('p','Trench transferable; Resident cannot transfer independently'),node('p','Artwork unverified; historical replay pending'));
      const source=archiveSources.find(s=>String(s.chainId)===String(result.profile.trench.chainId)&&s.contract.toLowerCase()===result.profile.trench.address.toLowerCase()&&String(s.tokenId)===String(result.profile.trench.tokenId));
      if(source){const history=node('a','Explore historical archive');history.href='./edition.html?id='+encodeURIComponent(source.editionId);card.append(history);}
      else card.append(node('p','Genesis archive not registered for this holding.'));
      carrierCleanups.push(mountCarrier(card,{...result.profile.trench,kind:'trench',paired:result.profile.resident},fieldOrigin),mountCarrier(card,{...result.profile.resident,kind:'resident',paired:result.profile.trench},fieldOrigin));
      $('holdings').append(card);continue;
    }
    count++;
    const {record,registration,image}=result;
    const card=node('article','');card.className='card holding';
    if(image){verified++;const img=node('img','');img.src=image;img.alt=registration.name;img.className='card-img';card.append(img);}
    else card.append(node('p','Artwork needs verification.'));
    card.append(node('h3',registration.name),node('p','Robinhood mainnet · Chain '+registration.chainId),node('p',record.locked?'Wallet-bound resident':'Transferable trench'),node('p','Ownership read at block '+record.block),node('p',image?'Registered artwork hash matched':'Artwork hash unconfirmed'),node('p','Historical replay certification pending'));
    const details=node('details','');details.append(node('summary','Inspect provenance'));
    for(const paragraph of [...card.querySelectorAll('p')].slice(image?1:2))details.append(paragraph);
    card.append(details);
    const reader=document.createElement('strata-chain-record');reader.dataset.kind=registration.kind;details.append(reader);
    const link=node('a',record.locked?'Inspect token on explorer':'View on OpenSea');link.href=record.locked?registration.explorerUrl:registration.openseaUrl;details.append(link);carrierCleanups.push(mountCarrier(card,registration,fieldOrigin));$('holdings').append(card);
  }
  $('holdings-confirmed').textContent=String(count);$('holdings-verified').textContent=String(verified);$('holdings-unavailable').textContent=String(failures);
  $('holdings-state').textContent=failures
    ?count+' registered holdings confirmed. '+failures+ (failures===1?' collection could not be verified.':' collections could not be verified.')
    :count?count+' registered holdings confirmed.':'No holdings found in the configured profiles.';
}
refresh();

