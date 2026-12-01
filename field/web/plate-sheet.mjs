import {editions, tokenRecord} from './resident-plates.mjs';
const root=document.getElementById('new-residents');
for(const [family,e] of Object.entries(editions)){
  const article=document.createElement('article'); article.id=family;
  article.innerHTML='<header class="resident-frontispiece"><img class="resident-detail" width="208" height="222" loading="lazy" alt=""><div class="resident-title-block"><h3></h3><p class="study-material"></p></div><span class="specimen-tool"></span></header><p class="plate-voice"></p><div class="plate-record"><img class="seed-plate" width="240" height="240" loading="lazy" alt=""><dl></dl></div><label>Birth seed <input type="number" min="0" max="65535" step="1"></label><button type="button">Use recent chamber print</button><a download>Download metadata</a><small role="status"></small><a class="commission">Open Cut Room commission</a>';
  root.append(article);
  const get=s=>article.querySelector(s),seed=get('input'),status=get('small'),link=get('a'),button=get('button');
  get('header').dataset.craft=family;
  get('.resident-detail').src='/resident-detail-'+family+'.svg';
  get('.resident-detail').alt=e.silhouette+' from the '+e.name+' edition illustration.';
  get('h3').textContent=e.name;
  get('.study-material').textContent=e.material;
  get('.specimen-tool').textContent=e.tool;
  get('.plate-voice').textContent=e.voice;
  seed.value=e.seed;
  get('.commission').href='/surgery?character='+family+'&fit='+(e.fit??'native');
  let impression=null,rev=0;
  async function draw(){
    const generation=++rev;
    if(!seed.value || !seed.validity.valid){link.removeAttribute('href');status.textContent='Choose a whole number from 0 to 65535.';return;}
    const record=await tokenRecord(family,seed.valueAsNumber,impression);
    if(generation!==rev)return;
    get('.seed-plate').src=record.image;get('.seed-plate').alt=e.name+' print plate, birth seed '+seed.value+'.';
    const dl=get('dl');dl.replaceChildren();
    for(const t of record.attributes){const k=document.createElement('dt'),v=document.createElement('dd');k.textContent=t.trait_type;v.textContent=t.value;dl.append(k,v);}
    link.href='data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(record));link.download=family+'-'+seed.value+'.json';
    status.textContent=impression?'Impression from wall record '+impression.wallId:'Birth impression';
  }
  button.onclick=async()=>{
    button.disabled=true;
    try {
      if(impression){impression=null;button.textContent='Use recent chamber print';await draw();return;}
      const response=await fetch('/api/wall');if(!response.ok)throw Error();
      const {works}=await response.json();
      for(const work of works){
        const entry=work.entries.find(x=>x.resident===family+'-'+(e.fit??'native'));
        if(!entry)continue;
        impression={wallId:work.id,commitment:work.commitment,imageSha256:entry.imageSha256};
        button.textContent='Return to birth';await draw();return;
      }
      status.textContent='No print by this resident in the latest 12 chamber records.';
    }catch{status.textContent='Could not read the chamber archive.';}finally{button.disabled=false;}
  };
  seed.oninput=draw;
  void draw().catch(() => { status.textContent='Could not load this plate.'; });
}

// A direct link from North Shore can arrive before its edition record is drawn.
const linkedFamily=location.hash.slice(1);
if (Object.hasOwn(editions,linkedFamily)) {
  document.getElementById(linkedFamily).scrollIntoView({block:'start'});
}
