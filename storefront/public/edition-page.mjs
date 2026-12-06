import {clearPreviews,watchPreview} from './gallery-preview.mjs';
import {archive,canaries,getEdition,renderedEditions,groundImage} from './market-data.mjs';
import {walletChooser} from './wallet.mjs';
const $=id=>document.getElementById(id);
walletChooser(window,$('wallet'),()=>{});
$('search').onkeydown=event=>{
  if(event.key==='Enter') location.assign('./collection.html?q='+encodeURIComponent(event.target.value));
};
const params=new URLSearchParams(location.search);
let edition;
try { edition=getEdition(params.get('id')); }
catch { $('edition-title').textContent='Edition not found'; }
if(edition) display(edition);

function display(e) {
  const number=String(e.id).padStart(4,'0');
  const title='Trench #'+number;
  document.title=title+' / Strata';
  $('edition-title').textContent=title;
  for(const [id,delta] of [['previous-edition',-1],['next-edition',1]]){
    const target=e.id+delta;try{getEdition(target);$(id).href='./edition.html?id='+target;$(id).hidden=false;}catch{$(id).hidden=true;}
  }
  $('room').textContent=e.family;
  $('work').hidden=false;
  for(const [label,value] of Object.entries({Resident:e.resident,Tool:e.tool,Stone:e.stone,Pigment:e.pigment.name,Origin:e.pigment.origin,Fitting:e.fitting})) {
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;$('traits').append(dt,dd);
  }
  $('source-note').textContent=e.sourceNote;
  $('translation').textContent=e.translation;
  $('source').textContent=e.site;
  $('source').href=e.sourceUrl;
  $('visit').href=e.fieldUrl;
  $('canary').href=canaries.find(item=>item.transferable).openseaUrl;
  const svg=s=>'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(s);
  const photographic=renderedEditions.includes(e.id);
  const views=[
    {key:'ground',label:'Ground',src:groundImage(e),caption:e.family+' · '+e.pigment.name,ext:photographic?'webp':'svg'},
    {key:'plan',label:'Ground plan',src:svg(e.planSvg),caption:'Plan of '+e.site,ext:'svg'}
  ];
  if(e.id===archive.hostEdition) views.push({key:'1',label:'Stratum 1',src:archive.imageUrl,caption:'Signed local replay / Round '+archive.round+' / '+archive.role+' #'+String(archive.originEdition).padStart(4,'0'),ext:'svg'});
  let proofRead=false;
  function paint(){
    clearPreviews();
    const key=new URLSearchParams(location.search).get('layer');
    const view=views.find(v=>v.key===key)||views[0];
    $('plate').src=view.src;$('plate').alt=title+' / '+view.label+' / '+view.caption;
    $('plate').dataset.layer=view.key;
    $('caption').textContent=view.caption;
    $('download').href=view.src;$('download').download='trench-'+number+'-'+view.key+'.'+view.ext;
    if(view.key==='ground')watchPreview($('plate'),e.id,true,url=>{
      $('download').href=url;$('download').download='trench-'+number+'-ground.png';
    });
    for(const link of $('layers').children) {
      if(link.dataset.key===view.key) link.setAttribute('aria-current','true');
      else link.removeAttribute('aria-current');
    }
    $('witness').hidden=view.key!=='1';
    if(view.key==='1'&&!proofRead){proofRead=true;loadReceipt();}
  }
  for(const view of views){
    const link=document.createElement('a'),address=new URL(location.href);
    address.searchParams.set('layer',view.key);
    link.href=address;link.dataset.key=view.key;link.textContent=view.label;
    link.onclick=event=>{
      if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
      event.preventDefault();history.pushState(null,'',link.href);paint();
    };
    $('layers').append(link);
  }
  paint();window.addEventListener('popstate',paint);
}

async function loadReceipt(){
  $('receipt').href=archive.receiptUrl;
  $('proof').textContent='Reading the local replay receipt…';
  try{
    const response=await fetch(archive.receiptUrl);
    if(!response.ok) throw Error();
    const {layer,approvals}=await response.json();
    $('proof').textContent=layer.brief+' / '+layer.rule+' / '+approvals.length+' witness signatures / Image SHA-256 '+layer.sectionSha256.slice(0,18)+'…';
  }catch{$('proof').textContent='Receipt unavailable. Try opening the signed file directly.';}
}
