import { atlas } from './atlas-records.mjs';
const byId = id => document.getElementById(id);
const el = (tag, text) => { const n = document.createElement(tag); if (text) n.textContent = text; return n; };
const safeLink = value => { try { const url = new URL(value); return ['https:','http:'].includes(url.protocol) ? url.href : ''; } catch { return ''; } };
const combine = values => values.filter(Boolean).join(' · ');
byId('export').addEventListener('click', () => {
  const records=atlas.records.map(({image,...metadata}) => metadata);
  const json=JSON.stringify({title:atlas.title,records},null,2);
  const url=URL.createObjectURL(new Blob([json+'\n'],{type:'application/json'}));
  const a=el('a');a.download='The-Trenches-Field-Atlas.json';a.href=url;
  document.body.append(a);a.click();a.remove();
  setTimeout(() => URL.revokeObjectURL(url),1000);
});
const links = new Map();
const articles = new Map();
const dialog = byId('viewer');
const zoom = byId('zoom');
const scroll = byId('lightboxscroll');
const fullImage = byId('fullimage');
let invoker;
function setZoom(expanded) {
  scroll.classList.toggle('detail',expanded);
  zoom.textContent = expanded ? 'Fit plate' : 'Show detail';
  zoom.setAttribute('aria-pressed',String(expanded));
  if (expanded) {
    const width = Math.max(fullImage.naturalWidth,scroll.clientWidth * 1.8);
    scroll.style.setProperty('--detailwidth',width + 'px');
    scroll.scrollTo((scroll.scrollWidth-scroll.clientWidth)/2,(scroll.scrollHeight-scroll.clientHeight)/2);
  } else scroll.scrollTo(0,0);
}
zoom.addEventListener('click',() => setZoom(!scroll.classList.contains('detail')));
byId('close').addEventListener('click',() => dialog.close());
dialog.addEventListener('click',event => { if(event.target === dialog){ const box=dialog.getBoundingClientRect(); if(event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) dialog.close(); } });
dialog.addEventListener('close',() => { fullImage.removeAttribute('src'); if(invoker) invoker.focus({preventScroll:true}); });
function showPlate(record, button) {
  invoker = button;
  byId('dialogtitle').textContent = combine([record.id,record.title]);
  fullImage.alt = record.alt || record.title;
  fullImage.src = record.image;
  setZoom(false);
  dialog.showModal();
  byId('close').focus();
}
function catalogue(record, text){
  const url=safeLink(record.source);
  if(!url) return null;
  const link=el('a',text); link.href=url;link.target='_blank';link.rel='noopener noreferrer';return link;
}
function photo(record){
  if (!record.image) {
    const link=catalogue(record,'View the plate at the holding institution ↗');
    if (!link && !record.caption) return null;
    const figure=el('figure');figure.className='plate';
    if(link){const note=el('p');note.className='sourceless';note.append(link);figure.append(note);}
    if(record.caption)figure.append(el('figcaption',record.caption));
    return figure;
  }
  const figure=el('figure');figure.className='plate';
  const button=el('button');button.type='button';button.className='platebutton';
  button.setAttribute('aria-label','Enlarge plate: '+record.title);
  const img=el('img');img.src=record.image;img.alt=record.alt || record.title;img.decoding='async';
  const hint=el('span','Enlarge plate');hint.className='enlarge';hint.setAttribute('aria-hidden','true');
  button.append(img,hint);button.addEventListener('click',() => showPlate(record,button));figure.append(button);
  if(record.caption) figure.append(el('figcaption',record.caption));
  return figure;
}
function facts(record){
  const data=[['Holding',record.holding],['Catalogue identifier',record.accession],['Rights and use',record.rights]].filter(([,v])=>v);
  const dl=el('dl');dl.className='meta';
  data.forEach(([name,value]) => {const div=el('div');div.append(el('dt',name),el('dd',value));dl.append(div);});
  return dl;
}
function parameters(items){
  const frag=document.createDocumentFragment();frag.append(el('h3','Sculpture parameters'));
  const table=el('table');table.className='fieldtable';table.setAttribute('aria-label','Sculpture parameters and interpretation limits');
  const row=table.createTHead().insertRow();
  for (const name of ['Parameter','Reading or choice','Interpretation limit']) {const th=el('th',name);th.scope='col';row.append(th);}
  const tbody=table.createTBody();
  items.forEach(p => {const tr=tbody.insertRow();const td=tr.insertCell();td.textContent=p.name || '';if(p.status)td.append(el('small',p.status));tr.insertCell().textContent=p.value || '';tr.insertCell().textContent=p.limit || '';});
  frag.append(table);return frag;
}
function focusRecord(){
  let key; try {key=decodeURIComponent(location.hash.slice(1));} catch {}
  if(!articles.has(key))key=articles.keys().next().value;
  articles.forEach((article,id) => {const active=id===key;article.hidden=!active;if(active)links.get(id).setAttribute('aria-current','page');else links.get(id).removeAttribute('aria-current');});
}
if(atlas.title) {byId('title').textContent=atlas.title;document.title=atlas.title+' · The Trenches';}
atlas.records.forEach((record,i) => {
  const id=String(record.id || i+1);
  const li=el('li'),link=el('a');link.href='#'+encodeURIComponent(id);
  const small=el('small',combine([record.id,record.kind]));link.append(small,document.createTextNode(record.title));
  li.append(link);byId('index').append(li);links.set(id,link);
  const article=el('article');article.hidden=true;const head=el('h2',record.title);head.id='plate-title-'+i;article.setAttribute('aria-labelledby',head.id);
  const label=el('p',combine([record.id,record.kind]));label.className='kicker';article.append(label,head);
  const place=combine([record.place,record.date]);if(place){const p=el('p',place);p.className='place';article.append(p);}
  const plate=photo(record);if(plate)article.append(plate);
  if(record.relationship){const p=el('p',record.relationship);p.className='relationship';article.append(p);}
  article.append(facts(record));
  const sourceLink=catalogue(record,'Open source record ↗');if(sourceLink && record.image){sourceLink.className='source-link';article.append(sourceLink);}
  const related=el('ul');related.className='related';related.setAttribute('aria-label','Additional source links');
  for (const item of record.links || []) {
    const href=safeLink(item.url);if(!href || !item.label)continue;
    const li=el('li'),a=el('a',item.label+' ↗');a.href=href;a.target='_blank';a.rel='noopener noreferrer';li.append(a);related.append(li);
  }
  if(related.childElementCount)article.append(related);
  if(record.parameters?.length)article.append(parameters(record.parameters));
  byId('records').append(article);articles.set(id,article);
});
window.addEventListener('hashchange',focusRecord);focusRecord();
