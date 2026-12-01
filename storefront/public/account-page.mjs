import {walletChooser} from './wallet.mjs';
import {canaries,fieldOrigin} from './market-data.mjs';
import {validateHolding,verifyCanaryImage} from './portfolio-policy.mjs';
const $=id=>document.getElementById(id);
const portfolio=document.body.dataset.accountPage==='portfolio';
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
  $('holdings').replaceChildren();
  for(const id of ['holdings-confirmed','holdings-verified','holdings-unavailable'])$(id).textContent='—';
  if(!holder){$('holdings-state').textContent='Connect your wallet to read its registered holdings.';return;}
  if(!portfolio)return;
  $('holdings-state').textContent='Reading registered contracts…';
  const results=await Promise.allSettled(canaries.map(async registration=>{
    const response=await fetch(fieldOrigin+'/api/ecosystem/canary/'+registration.kind,{credentials:'omit',signal:AbortSignal.timeout(22000)});
    if(!response.ok)throw Error();
    const record=await response.json();
    if(!validateHolding(record,registration,holder))return null;
    let image=null;
    try{image=await verifyCanaryImage(record,registration)}catch{}
    return {record,registration,image};
  }));
  if(current!==generation)return;
  let count=0,failures=0,verified=0;
  for(const result of results){
    if(result.status==='rejected'){failures++;continue;}
    if(!result.value)continue;
    count++;
    const {record,registration,image}=result.value;
    const card=node('article','');card.className='card holding';
    if(image){verified++;const img=node('img','');img.src=image;img.alt=registration.name;img.className='card-img';card.append(img);}
    else card.append(node('p','Artwork needs verification.'));
    card.append(node('h3',registration.name),node('p',record.locked?'Wallet-bound resident':'Transferable trench'),node('p','Ownership read at block '+record.block),node('p',image?'Registered artwork hash matched':'Artwork hash unconfirmed'),node('p','Historical replay certification pending'));
    const reader=document.createElement('strata-chain-record');reader.dataset.kind=registration.kind;card.append(reader);
    const link=node('a',record.locked?'Inspect token on explorer':'View on OpenSea');link.href=record.locked?registration.explorerUrl:registration.openseaUrl;card.append(link);$('holdings').append(card);
  }
  $('holdings-confirmed').textContent=String(count);$('holdings-verified').textContent=String(verified);$('holdings-unavailable').textContent=String(failures);
  $('holdings-state').textContent=failures
    ?count+' registered holdings confirmed. '+failures+' contract reads unavailable. Retry to complete this view.'
    :count?count+' registered holdings confirmed.':'No holdings found in the two registered canary contracts.';
}
refresh();
