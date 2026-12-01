import {walletChooser} from './wallet.mjs';
import {getEditions,fieldOrigin} from './market-data.mjs';
const $=id=>document.getElementById(id);
walletChooser(window,$('wallet'),()=>{});
$('search').onkeydown=event=>{if(event.key==='Enter')location.assign('./collection.html?q='+encodeURIComponent(event.target.value))};
if($('roles')){
 const counts=new Map();
 for(const e of getEditions())counts.set(e.resident,(counts.get(e.resident)||0)+1);
 for(const [name,count] of [...counts].sort()){
  const a=document.createElement('a');a.className='role-card';a.href='./collection.html?craft='+encodeURIComponent(name);
  const h=document.createElement('strong');h.textContent=name;a.append(h,count.toLocaleString()+' plans');$('roles').append(a);
 }
}
if($('feed')){
 let events=[];function paint(){
  const rows=events.filter(e=>!$('kind').value||e.kind===$('kind').value);
  $('feed').replaceChildren(...rows.map(e=>{
    const li=document.createElement('li'),a=document.createElement('a'),b=document.createElement('strong'),small=document.createElement('small');
    if(/^https:\/\//.test(e.url))a.href=e.url;b.textContent=e.title;small.textContent=e.source+' / '+(e.occurredAt?new Date(e.occurredAt).toLocaleString():'Recorded');a.append(b,small);li.append(a);return li;
  }));
 }
 async function refresh(){try{const r=await fetch(fieldOrigin+'/api/ecosystem/activity');if(!r.ok)throw Error();const data=await r.json();events=data.events;paint();$('feed-state').textContent=Object.values(data.status||{}).includes('unavailable')?'Some sources unavailable':'Updated '+new Date().toLocaleTimeString();}catch{$('feed-state').textContent='Refresh unavailable.'}}
 $('kind').onchange=paint;refresh();setInterval(()=>{if(!document.hidden)refresh()},30000);
}
