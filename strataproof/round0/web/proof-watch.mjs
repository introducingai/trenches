const element = id => document.getElementById(id);
const localRound = '/api/proof/round-0';
const controls = {run:element('run'), replay:element('replay')};
const time = new Intl.DateTimeFormat(undefined,{hour:'2-digit',minute:'2-digit',second:'2-digit',hour12:false,timeZone:'UTC'});
const date = new Intl.DateTimeFormat(undefined,{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});

function utc(at, withDate=false) {
  const value = new Date(at);
  if (!at || !Number.isFinite(value.valueOf())) return '';
  return (withDate ? date.format(value)+' · ' : '') + time.format(value);
}
function node(tag, text, className) {
  const item = document.createElement(tag);
  if (text !== undefined) item.textContent = text;
  if (className) item.className = className;
  return item;
}
async function request(path, options={}) {
  const response = await fetch(path,{cache:'no-store',...options});
  let data;
  try { data = await response.json(); } catch { throw new Error('The service did not return a record.'); }
  if (!response.ok) throw new Error(typeof data.error === 'string' ? data.error : 'The service could not complete this request.');
  return data;
}

const roleNames = {archivist:'Archivist',solver:'Solver',verifier:'Verifier',scheduler:'Scheduler'};
let activeRecord;
let requestGeneration = 0;
let pollTimer;
let replayTimer;
let replaying = false;
let pending = false;
let lastChange = 0;
let lastCursor = '';
let lastAdvance = 0;
function stopTimers() {
  clearTimeout(pollTimer); clearTimeout(replayTimer); replaying=false;
}
function speaker(event) {
  const name = event.worker || event.role || '';
  return roleNames[name] || String(name || 'Worker');
}
function renderLog(events) {
  const list=element('log');
  const scrollTop=list.scrollTop;
  const stickToEnd=list.scrollHeight-list.clientHeight-scrollTop < 18;
  const rows=events.map(event => {
    const row=node('li');
    const stamp=node('time',utc(event.at),'clock');
    if (event.at) { stamp.dateTime=event.at; stamp.title=utc(event.at,true)+' UTC'; }
    const copy=node('div',undefined,'event-copy');
    copy.append(node('span',speaker(event),'role'),node('p',event.summary || event.message || event.stage || ''));
    row.append(stamp,copy); return row;
  });
  list.replaceChildren(...rows);
  list.scrollTop=stickToEnd ? list.scrollHeight : scrollTop;
}
function renderScore(result) {
  const box=element('result');
  if (!result || !Number.isInteger(result.baselineBytes) || !Number.isInteger(result.bestBytes)) {
    box.replaceChildren(node('p','The verifier publishes its measurement when it finishes checking the candidate.','muted'));
    return;
  }
  const measures=node('div',undefined,'measures');
  for (const [caption,number,style] of [['Baseline',result.baselineBytes,'measure'],['Verified',result.bestBytes,'measure best']]) {
    const measure=node('dl',undefined,style);
    const value=node('dd',String(number)); value.append(node('small','B'));
    measure.append(node('dt',caption,'metric-label'),value); measures.append(measure);
  }
  const saved=result.baselineBytes-result.bestBytes;
  const summary=saved+' fewer auxiliary bytes for this modeled edit.';
  const p=node('p',summary,'explain');
  box.replaceChildren(measures,p);
  if (Number.isInteger(result.optimalNodes)) p.append(' '+result.optimalNodes+' SHA-256 digests suffice.');
}
function renderRecord(record, visible, label) {
  const events=Array.isArray(record.events) ? record.events : [];
  const live=record.status==='running' && !replaying;
  const visibleEvents=events.slice(0,visible);
  const isRecorded=record.status==='replay' || record.source==='recorded-fleet';
  const state=label || (live ? 'Live run' : record.status==='failed' ? 'Run interrupted' : isRecorded ? 'Recorded run' : 'Completed run');
  element('source').textContent=state;
  element('source').dataset.mode=live?'live':'record';
  const who=record.source==='hosted-workers'?'StrataProof hosted workers':record.source==='kyun'?'Kyun workers':isRecorded?'Recorded fleet':'Research workers';
  element('origin').textContent=who+(record.startedAt ? ' · '+utc(record.startedAt,true)+' UTC':'');
  const count=visibleEvents.length;
  element('log-status').textContent=count?count+(count===1?' recorded event':' recorded events')+' · Times in UTC':live?'Workers are starting.':'Waiting for a published event.';
  renderLog(visibleEvents);
  renderScore(!live && !replaying && record.status!=='failed' ? record.result : undefined);
  const runId=typeof record.runId==='string' && /^[0-9a-f-]{36}$/.test(record.runId) ? record.runId : '';
  element('run-json').href=isRecorded || replaying ? localRound+'/replay' : runId ? localRound+'/history/'+runId : localRound;
  controls.run.textContent=live?'Watching live':record.status==='complete'?'Run test again':'Start live test';
  controls.run.disabled=pending || live || (record.canStart===false && !replaying);
  if (!live && record.canStart===false && record.nextStartAt) {
    const next=utc(record.nextStartAt,true);
    if (next) element('log-status').append(' · Next live start '+next+' UTC.');
  }
  controls.replay.textContent=replaying?'Show full replay':'Watch replay';
  controls.replay.disabled=pending;
}
function schedulePoll(ms, gen) {
  clearTimeout(pollTimer);
  pollTimer=setTimeout(()=>refresh(gen),ms);
}
async function refresh(gen) {
  if (gen!==requestGeneration || replaying) return;
  try {
    let data=await request(localRound);
    if (gen!==requestGeneration || replaying) return;
    const events=Array.isArray(data.events)?data.events:[];
    const cursor=data.runId+'/'+data.status+'/'+events.length;
    if (cursor!==lastCursor) {lastChange=Date.now();lastCursor=cursor;}
    else if (data.status==='running' && Date.now()-lastChange>10000 && Date.now()-lastAdvance>10000) {
      lastAdvance=Date.now();
      try { data=await request(localRound+'/advance',{method:'POST'}); } catch { /* A read-only poll can still observe a retry. */ }
      if (gen!==requestGeneration || replaying) return;
    }
    activeRecord=data; renderRecord(data,undefined);
    if (!document.hidden) schedulePoll(data.status==='running'?2000:15000,gen);
  } catch {
    if (gen!==requestGeneration) return;
    if (!activeRecord) { element('source').textContent='Record unavailable'; element('origin').textContent=''; }
    element('log-status').textContent='Could not refresh the record. The board will retry.';
    if (!document.hidden) schedulePoll(12000,gen);
  }
}
async function start() {
  if (pending) return;
  stopTimers(); pending=true; const gen=++requestGeneration;
  controls.run.disabled=true;controls.replay.disabled=true;controls.run.textContent='Starting workers…';
  try {
    const record=await request(localRound+'/start',{method:'POST'});
    if (gen!==requestGeneration) return;
    activeRecord=record;pending=false;lastChange=Date.now();lastAdvance=0;
    renderRecord(record,undefined);schedulePoll(800,gen);
  } catch (error) {
    if (gen!==requestGeneration) return;
    pending=false;
    if (activeRecord) renderRecord(activeRecord,undefined);
    else { controls.run.disabled=false;controls.run.textContent='Start live test'; controls.replay.disabled=false; }
    element('log-status').textContent=error.message;
    schedulePoll(7000,gen);
  }
}
async function showReplay() {
  if (pending) return;
  if (replaying) {
    stopTimers();
    renderRecord(activeRecord,undefined,'Recorded run');
    if (!activeRecord.canStart) schedulePoll(12000,requestGeneration);
    return;
  }
  stopTimers();pending=true;const gen=++requestGeneration;
  controls.run.disabled=true;controls.replay.disabled=true;
  try {
    const record=await request(localRound+'/replay');
    if (gen!==requestGeneration) return;
    pending=false; activeRecord=record;
    const events=Array.isArray(record.events)?record.events:[];
    if (!events.length) {renderRecord(record,0,'Recorded run');return;}
    replaying=true;
    let visible=0;
    function reveal() {
      if (gen!==requestGeneration) return;
      visible++;
      replaying=visible<events.length;
      renderRecord(record,visible,replaying?'Replay · recorded events':'Replay complete');
      if (replaying) replayTimer=setTimeout(reveal,750);
      else if (!record.canStart) schedulePoll(12000,gen);
    }
    reveal();
  } catch (error) {
    if (gen!==requestGeneration) return;
    pending=false;
    if (activeRecord) renderRecord(activeRecord,undefined);
    else { controls.replay.disabled=false;controls.run.disabled=false;controls.run.textContent='Start live test'; }
    element('log-status').textContent=error.message;
    schedulePoll(7000,gen);
  }
}
controls.run.addEventListener('click',start);
controls.replay.addEventListener('click',showReplay);
document.addEventListener('visibilitychange',()=>{if (!document.hidden && !replaying && !pending) refresh(requestGeneration);});
refresh(requestGeneration);

const fieldLabels={technical:'Technical significance',creative:'Creative or cultural significance',fixture:'Test fixture',baseline:'Baseline and scoring',acceptance:'Acceptance check'};
function renderProposals(problems) {
  const list=element('proposal-list');
  const rows=problems.map(problem => {
    const detail=node('details',undefined,'proposal');
    const summary=node('summary',problem.title);
    const question=node('p',problem.question,'question');
    const fields=node('dl');
    for(const [key,label] of Object.entries(fieldLabels)) {
      if (!problem[key]) continue;
      const group=node('div');group.append(node('dt',label),node('dd',problem[key]));fields.append(group);
    }
    detail.append(summary,question,fields);
    return detail;
  });
  list.replaceChildren(...rows);
  element('proposal-status').textContent=problems.length?problems.length+(problems.length===1?' public proposal.':' public proposals.'):'The board is open for its first proposal.';
}
async function loadProposals() {
  try { const data=await request('/api/proof/problems'); if (!Array.isArray(data.problems)) throw new Error(); renderProposals(data.problems); }
  catch { element('proposal-status').textContent='The proposal list is temporarily unavailable.'; }
}
loadProposals();
const form=element('problem-form');
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if (!form.reportValidity() || element('submit').disabled) return;
  const fields=new FormData(form);
  const body={};
  for(const key of ['title','question',...Object.keys(fieldLabels)]) body[key]=String(fields.get(key)||'').trim();
  body.publish=form.elements.namedItem('publish').checked;
  element('submit').disabled=true;element('submit-status').textContent='Publishing…';
  try {
    const data=await request('/api/proof/problems',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
    if (!data.problem) throw new Error('A public receipt could not be confirmed. Refresh the list before retrying.');
    form.reset(); element('submit-status').textContent=data.duplicate?'This proposal is already public.':'Proposal published.';
    await loadProposals();
  } catch (error) {element('submit-status').textContent=error.message;}
  finally {element('submit').disabled=false;}
});
const draft={
  title:'Rebuild a winning Meme Surgery print offline',
  question:'Can a collector rebuild a winning Meme Surgery print after the studio goes offline?',
  technical:'A portable edition lets an independent reader reconstruct the same pixels from public inputs.',
  creative:'Collectors can preserve the exact winning scene, including the order and timing of its original layers.',
  fixture:'Freeze one public winning print, its ordered layer inputs, renderer version, dimensions and raw output pixel format.',
  baseline:'Measure the byte length of today’s complete render package, then minimize the total bytes needed for the same output.',
  acceptance:'Render offline from the candidate archive and compare SHA-256 of the canonical pixel buffer to the pinned reference.'
};
element('use-example').addEventListener('click',()=>{
  for (const [key,value] of Object.entries(draft)) {
    const field=form.elements.namedItem(key);
    if (!field.value.trim()) field.value=value;
  }
  element('submit-status').textContent='Example copied into empty fields. Edit it before publishing.';
});
function openComposer() {if (location.hash==='#propose') element('propose').open=true;}
window.addEventListener('hashchange',openComposer);openComposer();
if (new URLSearchParams(location.search).get('embed')==='strata' && window.parent!==window) {
  document.documentElement.classList.add('embed');
  let sent=0;
  function notifyParent() {
    const height=Math.ceil(document.body.getBoundingClientRect().height);
    if (height<200 || height>20000 || Math.abs(height-sent)<2) return;
    sent=height; window.parent.postMessage({type:'strataproof:round-height',height},'https://strata-market.z3c4.chatgpt.site');
  }
  new ResizeObserver(notifyParent).observe(document.body);
  notifyParent();
}
function viewPlate(revision) {
  element('plate-image').src=revision?'/proof/revision.svg':'/proof/original.svg';
  element('plate-image').alt=revision?'The modeled remix reads “The dent keeps the score” and “Show receipt.”':'The original Captionist print reads “Even the dent costs gas” and “Pay again.”';
  element('plate-label').textContent=revision?'Modeled two-layer edit':'Original specimen';
  element('original-view').setAttribute('aria-pressed',String(!revision));
  element('revision-view').setAttribute('aria-pressed',String(revision));
}
element('original-view').addEventListener('click',()=>viewPlate(false));
element('revision-view').addEventListener('click',()=>viewPlate(true));
document.querySelector('a[href="#propose"]').addEventListener('click',()=>{element('propose').open=true;});
element('verify-local').addEventListener('click',async()=>{
  const button=element('verify-local');
  if (button.disabled) return;
  button.disabled=true; element('local-receipt').hidden=true;
  element('local-status').textContent='Opening the verifier on this device…';
  try {
    const {runRound}=await import('/proof/round-zero.mjs');
    const local=await runRound({onEvent:event=>{
      element('local-status').textContent='On this device · '+(event.summary || event.message || event.stage);
    }});
    const {bestBytes,receiptSha256}=local.result;
    element('local-digest').textContent=receiptSha256; element('local-receipt').hidden=false;
    const reference=await request(localRound+'/replay').catch(()=>null);
    const expected=reference?.result?.receiptSha256;
    element('local-status').textContent='Checked '+bestBytes+' auxiliary bytes on this device. '+
      (expected ? (expected===receiptSha256?'The receipt digest matches the published run.':'The two receipt digests differ.') :
      'The published digest is unavailable for comparison.');
  } catch { element('local-status').textContent='This device could not finish verification. The verifier and fixture are available to download.'; }
  finally {button.disabled=false;}
});
