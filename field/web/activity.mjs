const list=document.querySelector('#events'), status=document.querySelector('#feed-status');
const refresh=document.querySelector('#refresh'), filters=document.querySelector('.filters');
const field='https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const formatTime=new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'});
const sourceLabels={field:'field archive',wall:'chamber wall',themes:'theme press',broadcast:'Cut Room broadcast'};
let feed=null, selected='all', loading=false, previous='';
refresh.hidden=false;filters.hidden=false;
function node(tag,content,className) {
  const el=document.createElement(tag);
  el.textContent=content;
  if(className)el.className=className;
  return el;
}
function row(event) {
  const li=document.createElement('li'), a=document.createElement('a');
  const url=new URL(event.url);
  a.href=url.origin===field?url.pathname+url.search+url.hash:url.href;
  const meta=node('span','','event-label');
  meta.append(node('span',event.source));
  if(event.occurredAt) {
    const date=node('time',formatTime.format(new Date(event.occurredAt)));
    date.dateTime=event.occurredAt;meta.append(date);
  }
  a.append(meta,node('strong',event.title));
  if(event.detail)a.append(node('span',event.detail,'event-details'));
  li.append(a);return li;
}
function render() {
  if(!feed)return;
  const events=feed.events.filter(event=>selected==='all'||event.kind===selected);
  const key=selected+JSON.stringify(events);
  if(key!==previous){
    const focus=list.contains(document.activeElement)?document.activeElement.href:null;
    list.replaceChildren(...events.map(row));
    if(!events.length)list.append(node('li','No published records in this view.','empty'));
    if(focus) [...list.querySelectorAll('a')].find(link=>link.href===focus)?.focus({preventScroll:true});
    previous=key;
  }
}
async function update() {
  if(loading)return;
  loading=true;refresh.disabled=true;
  if(!feed)status.textContent='Reading published records…';
  try {
    const response=await fetch('/api/ecosystem/activity',{signal:AbortSignal.timeout(10000)});
    if(!response.ok)throw Error('Feed unavailable');
    const next=await response.json();
    if(next.version!==1||!Array.isArray(next.events))throw Error('Unreadable feed');
    feed=next;render();
    const missing=Object.keys(sourceLabels).filter(key=>feed.status[key]==='unavailable').map(key=>sourceLabels[key]);
    status.textContent=(missing.length?'Temporarily unavailable: '+missing.join(', ')+'. ':'')+
      'Checked '+formatTime.format(new Date(feed.generatedAt))+'.';
  } catch {
    status.textContent=feed?'Showing the last reading. Refresh to check again.':'The feed is temporarily unavailable. Refresh to retry.';
  } finally {loading=false;refresh.disabled=false;}
}
for(const button of filters.querySelectorAll('button'))button.addEventListener('click',()=>{
  selected=button.dataset.kind;
  for(const choice of filters.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===button));
  render();
});
refresh.addEventListener('click',update);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
window.addEventListener('online',update);
setInterval(()=>{if(!document.hidden)update();},30000);
update();
