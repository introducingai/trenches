import {clearPreviews,watchPreview} from './gallery-preview.mjs';
import {walletChooser} from './wallet.mjs';
import {validateHolding} from './portfolio-policy.mjs';
import { getEdition, getEditions, canaries, featuredEditions, groundImage } from './market-data.mjs';

const field = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const firstPicks = featuredEditions;
const featured = new Set(firstPicks);
const size = 18;
let tab = 'All plans', account = '';
const holders = new Map();
let ownerReadsComplete = false;
const demo = ['localhost','127.0.0.1'].includes(location.hostname) && new URLSearchParams(location.search).has('sample');
for (const node of document.querySelectorAll('[data-supply]')) node.textContent = getEditions().length.toLocaleString('en-US');
const all = getEditions();
const byId = new Map(all.map(row => [Number(row.id), row]));
const curated = firstPicks.map(id => byId.get(id)).filter(Boolean).concat(all.filter(row => !featured.has(Number(row.id))));
const $ = id => document.getElementById(id);
const pad = id => String(id).padStart(4, '0');
const asImage = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[char]));
const url = value => { try { const u = new URL(value, location.href); return u.protocol === 'https:' || (u.origin === location.origin && u.protocol === 'http:') ? u.href : ''; } catch { return ''; } };
const ext = (href, label) => url(href) ? '<a href="'+escape(url(href))+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>' : '';
const label = (name, value) => '<div><dt>'+escape(name)+'</dt><dd>'+escape(value)+'</dd></div>';
const normalize = value => String(value ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const handoff = (href, text, primary=false) => '<a class="button '+(primary ? 'primary':'secondary')+'" href="'+escape(url(href))+'">'+escape(text)+'</a>';
let page = 0;
let feedController = null, lastGoodFeed = null;
const cache = new Map();
function edition(id) {
  if (!cache.has(id)) {
    if (cache.size > 48) cache.clear();
    cache.set(id, getEdition(id));
  }
  return cache.get(id);
}
function renderCatalogue() {
  clearPreviews();
  const q = normalize($('search').value);
  const numeric = /^(?:trench\s*)?#?\s*0*(\d+)$/i.exec(q);
  const family = $('family').value;
  const order = $('sort').value;
  $('clear-filters').hidden = !q && !family && !$('craft').value && !$('min').value && !$('max').value;
  let rows = (order === 'curated' ? curated : all).filter(row => {
    if ($('craft').value && row.resident !== $('craft').value) return false;
    if ($('min').value || $('max').value) return false;
    if (family && row.family !== family) return false;
    if (numeric) return Number(row.id) === Number(numeric[1]);
    return !q || normalize([row.name,row.family,row.resident,row.stone,row.pigment.name,row.tool,row.site,row.fitting].join(' ')).includes(q);
  });
  if (order === 'asc' || order === 'desc') rows = rows.sort((a,b) => (Number(a.id)-Number(b.id))*(order === 'desc' ? -1:1));
  const pages = Math.ceil(rows.length/size);
  page = Math.max(0, Math.min(page,pages-1));
  if (tab !== 'All plans') {
    const filtered = canaries.filter(item => tab === 'Latest' || (tab === 'Owned' && account && holders.get(item.kind) === account));
    const items = tab === 'Top' ? [] : filtered.filter(item => {
      const text=normalize([item.name,item.kind,item.transferable?'trench':'resident',item.tokenId].join(' '));
      return !family && !$('craft').value && (!q || text.includes(q) || Number(numeric?.[1])===Number(item.tokenId));
    });
    $('count').textContent = tab === 'Top' ? 'Verified sale rankings are unavailable.' : tab === 'Owned' ? (account ? (ownerReadsComplete ? 'Registered canary holdings for this wallet' : 'Ownership reads incomplete · results may be partial') : 'Connect your wallet to check its holdings.') : 'Most recently issued mainnet records';
    $('cards').innerHTML = items.map(item => '<a class="card" href="'+escape(item.explorerUrl)+'"><img class="card-img" src="'+escape(item.imageUrl)+'" alt=""><h3>'+escape(item.name)+'</h3><p>'+ (item.transferable?'Transferable':'Wallet-bound')+'</p></a>').join('') || '<p>No matching verified records.</p>';
    $('paging').hidden = true;
    return;
  }
  const current = rows.slice(page*size,(page+1)*size);
  $('count').textContent = rows.length ? (page*size+1).toLocaleString()+'–'+(page*size+current.length).toLocaleString()+' of '+rows.length.toLocaleString()+' edition plans' : 'No matching edition plans';
  $('cards').innerHTML = current.length ? current.map(row => {
    const e = edition(Number(row.id)), name='Trench #'+pad(e.id);
    return '<a class="card" href="./edition.html?id='+e.id+'" data-edition-link="'+e.id+'"><img class="card-img" loading="lazy" decoding="async" alt="'+escape(e.pigment.name+' '+e.family)+' relief" src="'+groundImage(e).replaceAll("'",'%27')+'"><div class="card-foot"><h3>#'+pad(e.id)+'</h3><span class="card-chip">'+escape(e.resident)+'</span></div><p class="card-family">'+escape(e.family)+' · '+escape(e.pigment.name)+'</p><div class="quotes"><span>Edition plan · Pre-mint</span><span aria-hidden="true">↗</span></div></a>';
  }).join('') : '<p class="empty">Try a different number, source, or room family.</p>';
  for(const card of $('cards').querySelectorAll('[data-edition-link]'))watchPreview(card.querySelector('img'),Number(card.dataset.editionLink));
  $('paging').hidden = !rows.length;
  $('page-number').textContent = 'Page '+(page+1)+' / '+pages;
  $('back').disabled = page===0;
  $('next').disabled = page>=pages-1;
}
for (const family of [...new Set(all.map(row=>row.family))].sort()) $('family').add(new Option(family,family));
for (const [id,event] of [['search','input'],['sort','change'],['craft','change'],['family','change']]) $(id).addEventListener(event,()=>{page=0;renderCatalogue();rememberCatalogue();});
for (const [id,delta] of [['back',-1],['next',1]]) $(id).addEventListener('click',()=>{page+=delta;renderCatalogue();rememberCatalogue();$('trenchworks').scrollIntoView({block:'start'});});
for (const id of ['grid-view','list-view']) $(id).addEventListener('click',()=>{
  for(const other of ['grid-view','list-view']) $(other).setAttribute('aria-pressed',String(other===id));
  $('cards').classList.toggle('list',id==='list-view');
  rememberCatalogue();
});
$('clear-filters').addEventListener('click', () => {
  $('search').value = '';
  for (const id of ['family','craft','min','max']) $(id).value = '';
  page = 0;
  renderCatalogue();
  rememberCatalogue();
  $('search').focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
  event.preventDefault();
  $('search').focus();
});
$('search').setAttribute('aria-keyshortcuts','/');
$('search').title = 'Search editions (/)';
for (const craft of [...new Set(all.map(e=>e.resident))].sort()) $('craft').add(new Option(craft,craft));
const query=new URLSearchParams(location.search);
if (query.has('edition')) location.replace('./edition.html?id='+encodeURIComponent(query.get('edition')));
const fields = {q:'search', family:'family', craft:'craft', sort:'sort'};
for (const [key,id] of Object.entries(fields)) {
  if (query.has(key)) {
    const input=$(id);
    if (!input.options || [...input.options].some(o=>o.value===query.get(key))) input.value=query.get(key);
  }
}
page=Math.max(0,(Number.parseInt(query.get('page'),10)||1)-1);
function rememberCatalogue() {
  const address=new URL(location.href);
  for(const [key,id] of Object.entries(fields)) {
    const value=$(id).value;
    if(value && value!=='curated') address.searchParams.set(key,value);
    else address.searchParams.delete(key);
  }
  for(const key of ['min','max'])address.searchParams.delete(key);
  if(tab!=='All plans')address.searchParams.set('view',tab);else address.searchParams.delete('view');
  if($('cards').classList.contains('list'))address.searchParams.set('layout','list');else address.searchParams.delete('layout');
  if(page) address.searchParams.set('page',page+1);
  else address.searchParams.delete('page');
  history.replaceState(history.state,'',address);
}
document.addEventListener('click',event=>{
  if(event.target.closest('a[data-edition-link]')) rememberCatalogue();
},true);
if(['Latest','Top','Owned'].includes(query.get('view'))) tab=query.get('view');
if(query.get('layout')==='list'){
  $('cards').classList.add('list');$('grid-view').setAttribute('aria-pressed','false');$('list-view').setAttribute('aria-pressed','true');
}
$('share-view').onclick=async()=>{
  rememberCatalogue();
  try{await navigator.clipboard.writeText(location.href);$('share-state').textContent='Link copied.';}
  catch{$('share-state').textContent='Copy the link from your address bar.';}
};
for(const button of $('tabs').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
for (const button of $('tabs').querySelectorAll('button')) button.onclick=()=>{
  const next=new URL('./collection.html',location.href);
  next.searchParams.set('view',button.dataset.tab);
  for(const [key,id] of Object.entries(fields)) {
    const value=$(id).value;if(value && value!=='curated')next.searchParams.set(key,value);
  }
  if($('cards').classList.contains('list'))next.searchParams.set('layout','list');
  location.assign(next);

};
walletChooser(window,$('wallet'),address=>{account=address;renderCatalogue()});
async function loadOwners(){
  await Promise.allSettled(canaries.map(async item=>{
    const res=await fetch(field+'/api/ecosystem/canary/'+item.kind,{signal:AbortSignal.timeout(15000),credentials:'omit'});
    if(!res.ok)return;
    const record=await res.json();
    if(validateHolding(record,item,record.owner))holders.set(item.kind,record.owner.toLowerCase());
  }));
  ownerReadsComplete=holders.size===canaries.length;
  $('owners').textContent=ownerReadsComplete?new Set(holders.values()).size:'Unavailable';
  renderCatalogue();
}
loadOwners();
document.addEventListener('error',event=>{
  if(event.target.matches?.('img.card-img')){event.target.removeAttribute('src');event.target.alt='Edition image unavailable';}
},true);
if(demo){$('wallet-status').textContent='Local design fixture: missing artwork and a long title'; queueMicrotask(()=>{const tile=document.querySelector('.card');if(tile){tile.querySelector('h3').textContent='Long archaeological unit designation '.repeat(8);tile.querySelector('img').src='./fixture-missing.png';}});}
renderCatalogue();

const heroData = {
  relief:{src:'./assets/relief-3.webp',alt:'Trench 0003 in '+edition(3).pigment.name+', seen from above the cut',text:[edition(3).pigment.name,edition(3).resident,edition(3).fitting].join(' · ')},
  plan:{src:asImage(edition(3).planSvg),alt:'Plan of the returned enclosure for edition 0003',text:'Ground plan · Greater Cursus, Durrington'},
  print:{src:'./assets/captionist-0852.svg',alt:'Bridge Restored. Pay Again. Even the Dent Costs Gas.',text:'Local replay · Round 2 · Captionist from #0852'}
};
$('hero-caption').textContent=heroData.relief.text;
$('hero-image').alt=heroData.relief.alt;
for (const button of document.querySelectorAll('[data-hero]')) button.addEventListener('click',()=>{
  const mode=button.dataset.hero, selected=heroData[mode];
  for (const peer of document.querySelectorAll('[data-hero]')) peer.setAttribute('aria-pressed',String(peer===button));
  $('hero-art').classList.toggle('paper',mode!=='relief');$('hero-image').src=selected.src;$('hero-image').alt=selected.alt;$('hero-caption').textContent=selected.text;
});
$('market-records').innerHTML=canaries.map(item=>{
  const isTrench=item.transferable, kind=isTrench?'trench':'resident';
  return '<article class="market-item"><img src="'+escape(url(item.imageUrl))+'" loading="lazy" alt="'+escape(item.name)+'"><div class="market-body"><p class="meta">'+(isTrench?'Transferable':'Wallet-bound')+'</p><h3>'+escape(kind+' #'+item.tokenId)+'</h3><div class="market-actions">'+ext(item.openseaUrl,'View on OpenSea')+ext(item.explorerUrl,'Contract')+'</div><strata-chain-record data-kind="'+kind+'"></strata-chain-record></div></article>';
}).join('');

async function refreshFeed() {
  if(feedController) return;
  feedController=new AbortController();const timeout=setTimeout(()=>feedController?.abort(),9500);
  $('refresh').disabled=true;
  try{
    const response=await fetch(field+'/api/ecosystem/activity',{credentials:'omit',signal:feedController.signal});
    if(!response.ok) throw new Error('feed unavailable');
    const data=await response.json(); if(!Array.isArray(data.events))throw new TypeError('events');
    const elapsed = value => {
      const minutes = Math.max(0,Math.floor((Date.now()-Date.parse(value))/60000));
      return minutes < 1 ? 'Just now' : minutes < 60 ? minutes+' min ago' : minutes < 1440 ? Math.floor(minutes/60)+' h ago' : Math.floor(minutes/1440)+' d ago';
    };
    const valid=data.events.filter(e=>e.title&&typeof e.url==='string'&&/^https:\/\//.test(e.url)); const items=[...valid.filter(e=>e.kind==='chain').slice(0,2),...valid.filter(e=>e.kind!=='chain').slice(0,4)].sort((a,b)=>(b.occurredAt||'').localeCompare(a.occurredAt||''));
    $('feed').innerHTML=items.map(e=>'<li><a href="'+escape(url(e.url))+'"><span class="stamp" aria-hidden="true">'+'<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5">'+(e.kind==="chain"?'<path d="m9 8 3-3a4 4 0 0 1 6 6l-3 3M15 16l-3 3a4 4 0 0 1-6-6l3-3M8 16l8-8"/>':e.kind==="round"?'<circle cx="12" cy="12" r="8"/><path d="m10 8 6 4-6 4Z"/>':'<path d="M5 3h10l4 4v14H5ZM14 3v5h5M8 12h8M8 16h6"/>')+'</svg>'+'</span><span><small class="event-kind">'+escape(e.kind==='round'?'Round':e.kind==='chain'?'Chain record':e.kind==='wall'?'Wall print':'Activity')+'</small><strong>'+escape(e.title)+'</strong><small>'+escape([e.detail,e.occurredAt?elapsed(e.occurredAt):null].filter(Boolean).join(' / '))+'</small></span></a></li>').join('');
    lastGoodFeed = new Date();
    $('feed-state').classList.add('live');
    const sources=data.status||{};
    const unavailable=['field','wall','themes','broadcast'].filter(key=>sources[key]==='unavailable').length;
    const timestamp=lastGoodFeed.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
    $('feed-state').textContent=unavailable===4?'Live sources unavailable. Showing recorded events.':unavailable?'Updated / '+timestamp+' · Some sources are unavailable.':items.length?'Updated / '+timestamp:'No published activity yet.';
  }catch{
    $('feed-state').classList.remove('live');
    $('feed-state').textContent=lastGoodFeed?'Refresh unavailable. Showing the last successful update.':'The feed is unavailable. You can still open the Field activity channel.';
  }finally{clearTimeout(timeout);feedController=null;$('refresh').disabled=false;}
}
$('refresh').addEventListener('click',refreshFeed);refreshFeed();
setInterval(()=>{if(!document.hidden)refreshFeed();},60000);
