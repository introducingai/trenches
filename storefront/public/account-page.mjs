import {walletChooser} from './wallet.mjs';
import {canaries,fieldOrigin} from './market-data.mjs';
import {registerProfiles,readProfile} from './portfolio-policy.mjs';
import {genesisProfiles} from './deployment-registry.mjs';
import {discoverMintPairs,readMintPair} from './public-mint-portfolio.mjs';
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
  } catch {
    if (current === generation) indexPanel.append(node('p', 'Index data unavailable.'));
  }
}
let account='',generation=0;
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
  const current=++generation,holder=account;
  if (portfolio) void refreshIndex(holder, current);
  $('holdings').replaceChildren();
  $('read-issues').replaceChildren();
  for(const id of ['holdings-confirmed','holdings-verified','holdings-unavailable'])$(id).textContent='—';
  if(!holder){$('holdings-state').textContent='Connect your wallet to read its registered holdings.';return;}
  if(!portfolio)return;
  $('holdings-state').textContent='Reading registered contracts…';
  const results=await Promise.all(profiles.map(async profile=>({profile,...await readProfile(profile,holder,async p=>{
    const response=await fetch(p.custody==='wallet'?fieldOrigin+'/api/ecosystem/canary/'+p.registration.kind:p.readUrl,{credentials:'omit',signal:AbortSignal.timeout(22000)});
    if(!response.ok)throw Error('Read unavailable');
    return response.json();
  })})));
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
      card.append(node('h3',result.profile.name||result.profile.id),node('p','Verified paired custody at block '+result.block),node('p','Resident custodian: '+result.custodian),node('p','Effective collector: '+result.effectiveHolder),node('p','Trench transferable; Resident cannot transfer independently'),node('p','Artwork unverified; historical replay pending'));
      $('holdings').append(card);continue;
    }
    count++;
    const {record,registration,image}=result;
    const card=node('article','');card.className='card holding';
    if(image){verified++;const img=node('img','');img.src=image;img.alt=registration.name;img.className='card-img';card.append(img);}
    else card.append(node('p','Artwork needs verification.'));
    card.append(node('h3',registration.name),node('p',record.locked?'Wallet-bound resident':'Transferable trench'),node('p','Ownership read at block '+record.block),node('p',image?'Registered artwork hash matched':'Artwork hash unconfirmed'),node('p','Historical replay certification pending'));
    const details=node('details','');details.append(node('summary','Inspect provenance'));
    for(const paragraph of [...card.querySelectorAll('p')].slice(image?1:2))details.append(paragraph);
    card.append(details);
    const reader=document.createElement('strata-chain-record');reader.dataset.kind=registration.kind;details.append(reader);
    const link=node('a',record.locked?'Inspect token on explorer':'View on OpenSea');link.href=record.locked?registration.explorerUrl:registration.openseaUrl;details.append(link);$('holdings').append(card);
  }
  let mintFailures=0;
  function totals(){
    $('holdings-confirmed').textContent=String(count);
    $('holdings-verified').textContent=String(verified);
    $('holdings-unavailable').textContent=String(failures);
    $('holdings-state').textContent=failures
      ?count+' registered holdings confirmed. '+failures+(mintFailures
        ?(failures===1?' ownership read could not be verified.':' ownership reads could not be verified.')
        :(failures===1?' collection could not be verified.':' collections could not be verified.'))
      :count?count+' registered holdings confirmed.':'No holdings found in the configured profiles.';
  }
  totals();
  async function read(url){
    const response=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(32000)});
    if(!response.ok)throw Error('Read unavailable');
    return response.json();
  }
  let snapshot;
  try{
    const registration=await read(new URL('./trenches-public-mint.json',import.meta.url));
    if(current!==generation)return;
    snapshot=await discoverMintPairs(registration,holder,fieldOrigin,read);
  }catch{
    if(current!==generation)return;
    failures++;mintFailures++;
    $('read-issues').append(node('p','The Trenches ownership data is unavailable.'));
    totals();
    return;
  }
  if(current!==generation||!snapshot?.ids.length)return;
  const controls=node('section','');
  const status=node('p','');
  status.setAttribute('aria-live','polite');
  const more=node('button','Verify more pairs');
  more.type='button';
  controls.append(status,more);
  $('holdings').append(controls);
  let offset=0;
  async function page(){
    more.disabled=true;
    status.textContent='Checking The Trenches at block '+snapshot.block+'…';
    const ids=snapshot.ids.slice(offset,offset+8);
    const reads=await Promise.allSettled(ids.map(id=>readMintPair(snapshot,id,read)));
    if(current!==generation)return;
    for(const [index,result] of reads.entries()){
      if(result.status!=='fulfilled'){
        failures++;mintFailures++;
        $('read-issues').append(node('p','Trench #'+ids[index]+' and its Resident could not be verified at block '+snapshot.block+'.'));
        continue;
      }
      const pair=result.value;
      count+=2;
      const card=node('article','');
      card.className='card holding';
      card.append(node('h3','Trench #'+pair.id+' and Resident #'+pair.id),
        node('p','Verified paired custody at block '+pair.block),
        node('p','The Trench is transferable. Its Resident is locked to Desk '+pair.desk+'.'));
      const details=node('details','');
      details.append(node('summary','Inspect provenance'),node('p','Effective collector '+pair.owner),
        node('p',/^0x0{64}$/i.test(pair.birthKey)?'No key registered at mint.':'Mint key commitment '+pair.birthKey),
        node('p',/^0x0{64}$/i.test(pair.currentKey)?'No current key registered.':'Current key commitment '+pair.currentKey),
        node('p','Artwork replay pending.'));
      card.append(details);
      controls.before(card);
    }
    offset+=ids.length;
    totals();
    if(offset===snapshot.ids.length){controls.remove();return}
    status.textContent='Checked '+offset+' of '+snapshot.ids.length+' candidate pairs at block '+snapshot.block+'.';
    more.disabled=false;
  }
  more.onclick=page;
  await page();
}
refresh();
