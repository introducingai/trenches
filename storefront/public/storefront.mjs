import {walletChooser} from './wallet.mjs';
import { getEdition, getEditions, canaries } from './market-data.mjs';

const field = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const firstPicks = [3, 852, 3003, 12, 1024, 240];
const featured = new Set(firstPicks);
const size = 18;
let tab = 'All plans', account = '';
const holders = new Map();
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
let page = 0, lastCard = null, openId = null, activeRecord = null;
let recordLoadingToken = 0, feedController = null, lastGoodFeed = null;
const cache = new Map();
function edition(id) {
  if (!cache.has(id)) {
    if (cache.size > 48) cache.clear();
    cache.set(id, getEdition(id));
  }
  return cache.get(id);
}
function imageFor(e) {
  return featured.has(Number(e.id)) ? './assets/relief-'+Number(e.id)+'.webp' : asImage(e.reliefSvg);
}
function renderCatalogue() {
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
    return !q || normalize([row.name,row.family,row.resident,row.stone,row.tool,row.site,row.fitting].join(' ')).includes(q);
  });
  if (order === 'asc' || order === 'desc') rows = rows.sort((a,b) => (Number(a.id)-Number(b.id))*(order === 'desc' ? -1:1));
  const pages = Math.ceil(rows.length/size);
  page = Math.max(0, Math.min(page,pages-1));
  if (tab !== 'All plans') {
    const filtered = canaries.filter(item => tab === 'Latest' || (tab === 'Owned' && account && holders.get(item.kind) === account));
    const searching = q || family || $('craft').value || $('min').value || $('max').value;
    const items = tab === 'Top' || searching ? [] : filtered;
    $('count').textContent = tab === 'Top' ? 'Verified sale rankings are unavailable.' : tab === 'Owned' ? (account ? 'Verified canary holdings for this wallet' : 'Connect your wallet to check its holdings.') : 'Most recently issued mainnet records';
    $('cards').innerHTML = items.map(item => '<a class="card" href="'+escape(item.explorerUrl)+'"><img class="card-img" src="'+escape(item.imageUrl)+'" alt=""><h3>'+escape(item.name)+'</h3><p>'+ (item.transferable?'Transferable':'Wallet-bound')+'</p></a>').join('') || '<p>No matching verified records.</p>';
    $('paging').hidden = true;
    return;
  }
  const current = rows.slice(page*size,(page+1)*size);
  $('count').textContent = rows.length ? (page*size+1).toLocaleString()+'–'+(page*size+current.length).toLocaleString()+' of '+rows.length.toLocaleString()+' edition plans' : 'No matching edition plans';
  $('cards').innerHTML = current.length ? current.map(row => {
    const e = edition(Number(row.id)), name='Trench #'+pad(e.id);
    return '<a class="card" href="?edition='+e.id+'" data-edition-link="'+e.id+'"><img class="card-img" loading="lazy" alt="'+escape(e.family)+' relief" src="'+asImage(e.reliefSvg).replaceAll("'",'%27')+'"><div class="card-foot"><h3>#'+pad(e.id)+'</h3><span class="card-chip">'+escape(e.resident)+'</span></div><p class="card-family">'+escape(e.family)+'</p><div class="quotes"><span>Price<br>Pre-mint</span><span>Last sale<br>No sales yet</span></div></a>';
  }).join('') : '<p class="empty">Try a different number, source, or room family.</p>';
  $('paging').hidden = !rows.length;
  $('page-number').textContent = 'Page '+(page+1)+' / '+pages;
  $('back').disabled = page===0;
  $('next').disabled = page>=pages-1;
}
for (const family of [...new Set(all.map(row=>row.family))].sort()) $('family').add(new Option(family,family));
for (const [id,event] of [['search','input'],['sort','change'],['craft','change'],['min','input'],['max','input'],['family','change']]) $(id).addEventListener(event,()=>{page=0;renderCatalogue();});
for (const [id,delta] of [['back',-1],['next',1]]) $(id).addEventListener('click',()=>{page+=delta;renderCatalogue();$('trenchworks').scrollIntoView({block:'start'});});
for (const id of ['grid-view','list-view']) $(id).addEventListener('click',()=>{
  for(const other of ['grid-view','list-view']) $(other).setAttribute('aria-pressed',String(other===id));
  $('cards').classList.toggle('list',id==='list-view');
});
$('clear-filters').addEventListener('click', () => {
  $('search').value = '';
  for (const id of ['family','craft','min','max']) $(id).value = '';
  page = 0;
  renderCatalogue();
  $('search').focus();
});
document.addEventListener('keydown', event => {
  if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey || $('record').open ||
      event.target.closest('input, textarea, select, [contenteditable]')) return;
  event.preventDefault();
  $('search').focus();
});
$('search').setAttribute('aria-keyshortcuts','/');
$('search').title = 'Search editions (/)';
for (const craft of [...new Set(all.map(e=>e.resident))].sort()) $('craft').add(new Option(craft,craft));
const query=new URL(location.href).searchParams;
$('search').value=query.get('q')||'';
if([...$('craft').options].some(o=>o.value===query.get('craft'))) $('craft').value=query.get('craft');
if(['Latest','Top','Owned'].includes(query.get('view'))) tab=query.get('view');
for(const button of $('tabs').querySelectorAll('button'))button.setAttribute('aria-pressed',String(button.dataset.tab===tab));
for (const button of $('tabs').querySelectorAll('button')) button.onclick=()=>{
  const next=new URL('./collection.html',location.href);
  next.searchParams.set('view',button.dataset.tab);
  for(const [key,value] of [['q',$('search').value],['craft',$('craft').value]]) {
    if(value) next.searchParams.set(key,value);
  }
  location.assign(next);

};
walletChooser(window,$('wallet'),address=>{account=address;renderCatalogue()});
async function loadOwners(){
  await Promise.allSettled(canaries.map(async item=>{
    const res=await fetch(field+'/api/ecosystem/canary/'+item.kind);
    if(!res.ok)return;
    const record=await res.json();
    if(record.contract===item.address && /^0x[0-9a-f]{40}$/i.test(record.owner))holders.set(item.kind,record.owner.toLowerCase());
  }));
  $('owners').textContent=holders.size===canaries.length?new Set(holders.values()).size:'Unavailable';
  renderCatalogue();
}
loadOwners();
document.addEventListener('error',event=>{
  if(event.target.matches?.('img.card-img')){event.target.removeAttribute('src');event.target.alt='Edition image unavailable';}
},true);
if(demo){$('wallet-status').textContent='Local design fixture: missing artwork and a long title'; queueMicrotask(()=>{const tile=document.querySelector('.card');if(tile){tile.querySelector('h3').textContent='Long archaeological unit designation '.repeat(8);tile.querySelector('img').src='./fixture-missing.png';}});}
renderCatalogue();

const heroData = {
  relief:{src:'./assets/relief-3.webp',alt:'Trench 0003 in grey marl, seen from above the cut',text:'Grey marl · Billposter · Drying rack'},
  plan:{src:asImage(edition(3).planSvg),alt:'Plan of the returned enclosure for edition 0003',text:'Ground plan · Greater Cursus, Durrington'},
  print:{src:'./assets/captionist-0852.svg',alt:'Bridge Restored. Pay Again. Even the Dent Costs Gas.',text:'Local replay · Round 2 · Captionist from #0852'}
};
for (const button of document.querySelectorAll('[data-hero]')) button.addEventListener('click',()=>{
  const mode=button.dataset.hero, selected=heroData[mode];
  for (const peer of document.querySelectorAll('[data-hero]')) peer.setAttribute('aria-pressed',String(peer===button));
  $('hero-art').classList.toggle('paper',mode!=='relief');$('hero-image').src=selected.src;$('hero-image').alt=selected.alt;$('hero-caption').textContent=selected.text;
});
$('market-records').innerHTML=canaries.map(item=>{
  const isTrench=item.transferable, kind=isTrench?'trench':'resident';
  return '<article class="market-item"><img src="'+escape(url(item.imageUrl))+'" loading="lazy" alt="'+escape(item.name)+'"><div class="market-body"><p class="meta">'+(isTrench?'Transferable':'Wallet-bound')+'</p><h3>'+escape(kind+' #'+item.tokenId)+'</h3><div class="market-actions">'+ext(item.openseaUrl,'View on OpenSea')+ext(item.explorerUrl,'Contract')+'</div><strata-chain-record data-kind="'+kind+'"></strata-chain-record></div></article>';
}).join('');

function recordView(mode) {
  const e=activeRecord;
  if (!e) return;
  const src = mode==='print'?'./assets/captionist-0852.svg':mode==='plan'?asImage(e.planSvg):imageFor(e);
  const note = mode==='print'?'Local replay · Round 2 · Captionist #0852':mode==='plan'?'Edition catalogue · Ground plan':featured.has(Number(e.id))?'Edition catalogue · Sculpture view':'Edition catalogue · Axonometric study';
  for (const b of document.querySelectorAll('[data-section]')) b.setAttribute('aria-pressed',String(b.dataset.section===mode));
  $('record-image').src=src;
  $('record-image').alt=mode==='print'?heroData.print.alt:(mode==='plan'?'Ground plan':'Relief')+' of Trench #'+pad(e.id);
  $('record-plane').classList.toggle('relief',mode==='relief'&&featured.has(Number(e.id)));
  $('record-caption').textContent=note;
  const download=$('download-section'); download.href=mode==='relief'&&!featured.has(Number(e.id))?asImage(e.reliefSvg):src;
  download.download=mode==='print'?'captionist-0852.svg':'trench-'+pad(e.id)+'-'+mode+(mode==='relief'&&featured.has(Number(e.id))?'.webp':'.svg');
}
async function appendProof(token) {
  try{
    const response=await fetch('./assets/captionist-0852-receipt.json');
    if(!response.ok) throw new Error('missing receipt');
    const {layer,approvals}=await response.json(); if(token!==recordLoadingToken) return;
    const el=$('proof-facts');if (!el) return;
    el.innerHTML='<p>'+escape(layer.brief)+'</p><p>Halfway rule · '+escape(layer.rule)+'</p><p>'+escape(approvals.length)+' witness signatures · '+escape((layer.recipe.length-2)/2)+' recipe bytes</p><p>Section SHA-256 · '+escape(layer.sectionSha256.slice(0,14))+'…'+'</p>';
  }catch{ const el=$('proof-facts');if (token===recordLoadingToken && el) el.textContent='Open the receipt for the signed data.'; }
}
function showRecord(id) {
  const dialog=$('record'), e=edition(id);if(!e)return;
  const token=++recordLoadingToken;
  activeRecord=e; openId=id;
  $('record-body').innerHTML='<div class="record-top"><span class="meta">Trenchworks / Edition record</span><button class="button secondary" id="close-record" autofocus>Close</button></div><div class="record-grid"><div><div class="record-image" id="record-plane"><img id="record-image" alt=""></div><div class="segments" role="group" aria-label="Record view"><button data-section="relief">Relief</button><button data-section="plan">Ground plan</button>'+(id===3?'<button data-section="print">Stratum 1</button>':'')+'</div><p class="record-view-note" id="record-caption"></p></div><div class="record-detail"><p class="meta kicker">Genesis edition plan</p><h2 id="record-title">Trench #'+pad(id)+'</h2><dl class="record-data">'+label('Room',e.family)+label('Resident',e.resident)+label('Tool',e.tool)+label('Stone',e.stone)+label('Fitting',e.fitting)+label('Source',e.site)+'</dl><div class="actions">'+handoff(e.fieldUrl,'Visit the trench',true)+'<a class="button secondary" id="download-section" download>Download section</a></div></div></div><div class="record-notes"><details><summary>Source and interpretation</summary><p>'+escape(e.sourceNote)+'</p><p>'+escape(e.translation)+'</p>'+ext(e.sourceUrl,'View archival source')+'</details>'+(id===3?'<details><summary>Stratum 1 · Signed local replay</summary><div id="proof-facts"></div><p>'+ext('./assets/captionist-0852-receipt.json','Read signed receipt')+' · '+ext(field+'/press?study=supply','Replay the round')+'</p></details>':'')+'</div>';
  for(const b of dialog.querySelectorAll('[data-section]')) b.addEventListener('click',()=>recordView(b.dataset.section));
  $('close-record').addEventListener('click',closeRecord);
  recordView('relief'); if(!dialog.open) dialog.showModal(); dialog.scrollTop=0;
  document.title='Trench #'+pad(id)+' · Strata';
  if(id===3) appendProof(token);
}
function closeRecord() {
  if(history.state?.strataRecord){history.back();return;}
  const target=new URL(location.href);target.searchParams.delete('edition');history.replaceState(null,'',target);syncRecord();
}
function syncRecord() {
  const value=new URL(location.href).searchParams.get('edition'); const id=value && /^\d{1,4}$/.test(value)?Number(value):null;
  if(id && byId.has(id)){if(openId!==id || !$('record').open)showRecord(id);return;}
  ++recordLoadingToken; openId=null;activeRecord=null;document.title=location.pathname.includes('collection')?'Collection / Strata':'Market / Strata';
  if($('record').open){$('record').close();if(lastCard?.isConnected)lastCard.focus({preventScroll:true});}
  if((value && !id) || (id && !byId.has(id))){const t=new URL(location.href);t.searchParams.delete('edition');history.replaceState(null,'',t);}
}
document.addEventListener('click',e=>{
  const a=e.target.closest?.('a[data-edition-link]');if(!a||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();lastCard=a;const t=new URL(location.href);t.searchParams.set('edition',a.dataset.editionLink);history.pushState({strataRecord:true},'',t);syncRecord();
});
$('record').addEventListener('cancel',e=>{e.preventDefault();closeRecord();});
$('record').addEventListener('click',e=>{if(e.target===$('record')){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeRecord();}});
window.addEventListener('popstate',syncRecord);syncRecord();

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
    $('feed').innerHTML=items.map(e=>'<li><a href="'+escape(url(e.url))+'"><span class="stamp">'+(e.kind==="chain"?'<img src="./assets/canary-trench.svg" alt="" width="36" height="36">':"")+escape(e.kind)+'</span><span><strong>'+escape(e.title)+'</strong><small>'+escape([e.detail,e.occurredAt?elapsed(e.occurredAt):null].filter(Boolean).join(' / '))+'</small></span></a></li>').join('');
    lastGoodFeed = new Date();
    $('feed-state').classList.add('live');
    const sources=data.status||{};
    const unavailable=['field','wall','themes','broadcast'].filter(key=>sources[key]==='unavailable').length;
    const timestamp=lastGoodFeed.toLocaleTimeString(undefined,{hour:'2-digit',minute:'2-digit'});
    $('feed-state').textContent=unavailable===4?'Live sources unavailable. Showing recorded events.':unavailable?'Live / '+timestamp+' · Some sources are unavailable.':items.length?'Live / '+timestamp:'No published activity yet.';
  }catch{
    $('feed-state').classList.remove('live');
    $('feed-state').textContent=lastGoodFeed?'Refresh unavailable. Showing the last successful update.':'The feed is unavailable. You can still open the Field activity channel.';
  }finally{clearTimeout(timeout);feedController=null;$('refresh').disabled=false;}
}
$('refresh').addEventListener('click',refreshFeed);refreshFeed();
setInterval(()=>{if(!document.hidden)refreshFeed();},60000);
