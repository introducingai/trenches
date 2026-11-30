import { drawField } from './field.mjs';
import { chamberRecord } from './chamber.mjs';
import { createWallView } from './wall-view.mjs';
import { readFieldState } from './field-state.mjs';

const $ = id => document.getElementById(id);
const names = {bowl:'soup bowl', radio:'field radio', chair:'folding chair', banner:'cloth banner'};
const roles = {cook:'Cook', broadcaster:'Broadcaster', surgeon:'Surgeon', archivist:'Archivist'};
const field = $('field');
const dialog = $('entry-dialog');
let state = null;
let selected = null;
let view = 'sculpture';
let sculpture = null;
let loadingSculpture = false;
let sculptureFailed = false;
let inside = false;
let travel = 0;
let cameraVisible = false;
let expanded = false;
let hits = [];
let offset = 0;
let online = false;
let polling = false;
let writing = false;
let requestSerial = 0;
let targetRound = null;
let boundaryChecked = '';
let archiveMode = false;
const requestedRound = Number(new URL(location.href).searchParams.get('round'));
const pinnedRound = Number.isSafeInteger(requestedRound) && requestedRound > 0 && requestedRound < Number.MAX_SAFE_INTEGER ? requestedRound : null;
let archivePinOpened = false;
let archiveRows = [];
let archiveMore = false;
let archivePending = false;
let archiveNeedsRefresh = false;
let refreshingSoon = null;
let mountedWork = null;
let enterPictureWall = false;
const wall = createWallView({api, onMount: work => {
  mountedWork = work;
  sculpture?.setWallWork(work);
}});

function element(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content != null) node.textContent = content;
  return node;
}
const number = n => String(n).padStart(2, '0');
const duration = ms => {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
};
function readableTime(ms) {
  if (!Number.isFinite(ms)) return '';
  return new Intl.DateTimeFormat(undefined, {month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(ms));
}
async function api(path, data) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch(path, data ? {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data),
      cache:'no-store', signal:controller.signal
    } : {cache:'no-store', signal:controller.signal});
    if (!response.ok) {
      let errorBody;
      try { errorBody = await response.json(); } catch {}
      const error = new Error(errorBody?.error || 'The field could not be reached. Please try again.');
      error.status = response.status;
      error.retryAfter = response.headers.get('Retry-After');
      throw error;
    }
    return await response.json();
  } catch (error) {
    if (error.name === 'AbortError' || error instanceof TypeError) throw new Error('The field could not be reached. Reconnecting…');
    throw error;
  } finally { clearTimeout(timeout); }
}
function alertUser(message = '') {
  $('system-alert').textContent = message;
  $('system-alert').hidden = !message;
}
function say(message) { $('announcer').textContent = message; }
function syncSoon(ms = 0) {
  if (refreshingSoon !== null) return;
  refreshingSoon = setTimeout(() => { refreshingSoon = null; poll(); }, ms);
}
async function poll() {
  if (polling || writing) return;
  polling = true;
  const serial = ++requestSerial;
  function showReadError(error) {
    if (serial !== requestSerial) return;
    online = false;
    alertUser(error.message);
    renderClock();
    renderControls();
  }
  try {
    const next = await readFieldState(api, {
      isCurrent: () => !document.hidden && serial === requestSerial,
      onRetry: showReadError
    });
    if (serial === requestSerial) {
      accept(next);
      alertUser();
    }
  } catch (error) {
    showReadError(error);
  } finally { polling = false; }
}
function accept(next) {
  if (!next || !Array.isArray(next.roster) || !Number.isFinite(next.now)) throw new Error('The field returned an unreadable update. Reconnecting…');
  const previousRound = state?.round;
  state = next;
  online = true;
  offset = next.now - Date.now();
  if (previousRound !== undefined && state.round > previousRound) {
    say('Round ' + state.round + (state.paused ? ' is resting.' : ' is open.'));
    if (archiveMode) refreshArchive();
  }
  render();
}
async function change(path, data) {
  if (writing) return false;
  writing = true;
  ++requestSerial;
  renderControls();
  try {
    accept(await api(path, data));
    alertUser();
    return true;
  } catch (error) {
    if (!error.status || error.status >= 500) online = false;
    alertUser(error.message);
    if (dialog.open) $('entry-feedback').textContent = error.message;
    say(error.message);
    syncSoon(300);
    return false;
  } finally {
    writing = false;
    renderControls();
    renderClock();
  }
}
function currentTime() { return Date.now() + offset; }
function entryAllowed() {
  return Boolean(online && state && !state.paused && !state.human && !writing && currentTime() < state.closesAt);
}
function renderClock() {
  const empty = !state;
  const paused = state?.paused;
  const time = currentTime();
  const isFinished = !empty && !paused && time >= state.closesAt;
  const idle = !online || paused || empty;
  $('live-status').textContent = !online ? (empty ? 'Connecting' : 'Reconnecting') : paused ? 'Field at rest' : isFinished ? 'Settling round' : 'In performance';
  $('live-status').parentElement.classList.toggle('idle', Boolean(idle));
  $('clock-label').textContent = paused ? 'Clock at rest' : 'Next succession';
  $('countdown').textContent = empty || paused || !online ? '—' : duration(state.closesAt - time);
  const elapsed = empty || paused ? 0 : Math.min(1, Math.max(0,(time - state.startedAt) / (state.closesAt - state.startedAt)));
  $('time-fill').style.transform = 'scaleX(' + elapsed + ')';
  if (state && !paused) {
    const status = state.mutation || (time < state.mutationAt ? 'Reveals in ' + duration(state.mutationAt - time) + '.' : 'Revealing the mutation…');
    $('mutation').textContent = status;
    const boundary = isFinished ? state.round + '/close' : time >= state.mutationAt && !state.mutation ? state.round + '/half' : '';
    if (online && boundary && boundary !== boundaryChecked) {
      boundaryChecked = boundary;
      syncSoon(100);
    }
  }
  $('open-entry').disabled = !entryAllowed();
  if (dialog.open) renderEntryControls();
}
function renderControls() {
  const controls = $('roster-list').querySelectorAll('button[role=switch]');
  for (const button of controls) button.disabled = !online || writing;
  $('open-entry').disabled = !entryAllowed();
  if (dialog.open) renderEntryControls();
}
function selectResident(id, visit = false) {
  selected = id;
  if (visit) {
    view = sculptureFailed ? 'print' : 'sculpture';
  }
  renderMap();
  if (visit) {
    sculpture?.focus(id);
    if (window.matchMedia('(max-width:720px)').matches) $('gallery').scrollIntoView({block:'start'});
  }
  for (const button of $('roster-list').querySelectorAll('.resident-inspect')) {
    button.setAttribute('aria-pressed', String(button.dataset.id === selected));
  }
}
function createResident(resident) {
  const row = element('li','resident');
  row.dataset.id = resident.id;
  const inspect = element('button','resident-inspect');
  inspect.type = 'button';
  inspect.dataset.id = resident.id;
  inspect.addEventListener('click', () => selectResident(resident.id, true));
  const icon = element('span','portrait');
  icon.dataset.id = resident.id;
  icon.setAttribute('aria-hidden','true');
  const copy = element('span','resident-copy');
  copy.append(element('span','resident-name',resident.name),element('span','resident-role'));
  if (resident.cutRoom) copy.append(element('span','resident-role','Cut Room · ' + resident.cutRoom.name));
  inspect.append(icon,copy);
  const toggle = element('button','toggle');
  toggle.type = 'button';
  toggle.setAttribute('role','switch');
  toggle.setAttribute('aria-label', 'Activate ' + resident.name + (resident.cutRoom ? ' and Cut Room resident ' + resident.cutRoom.name : '') + ' for the next round');
  toggle.append(element('span','toggle-track'));
  toggle.addEventListener('click', async () => {
    const current = state.roster.find(item => item.id === resident.id);
    const on = !current.nextActive;
    const wasResting = state.paused;
    const ok = await change('/api/active', {id:resident.id, active:on});
    if (ok) say(wasResting ? resident.name + ' has reopened the field.' : resident.name + ' is ' + (on ? 'active' : 'resting') + ' next round.');
  });
  row.append(inspect,toggle);
  return row;
}
function renderRoster() {
  const list = $('roster-list');
  for (const resident of state.roster) {
    let row = list.querySelector('[data-id="' + resident.id + '"]');
    if (!row) {
      row = createResident(resident);
      list.append(row);
    }
    row.querySelector('.resident-inspect').setAttribute('aria-pressed', String(selected === resident.id));
    row.querySelector('.resident-inspect').setAttribute('aria-label', 'Inspect ' + resident.name + ' on the field');
    const status = resident.active === resident.nextActive ? (resident.active ? '' : ' · resting') : (resident.nextActive ? ' · joining next' : ' · resting next');
    row.querySelector('.resident-role').textContent = (roles[resident.role] ?? resident.role) + status;
    row.querySelector('.toggle').setAttribute('aria-checked', String(resident.nextActive));
  }
  const active = state.roster.filter(r => r.nextActive).length;
  $('roster-count').textContent = active + ' / ' + state.roster.length;
  $('roster-count').setAttribute('aria-label', active + ' of ' + state.roster.length + ' pairs selected');
  const pace = 120 - 15 * active;
  $('roster-note').textContent = state.paused ? 'Turn on any pair to restart the field.' : active ? 'Next cast: ' + active + (active === 1 ? ' resident' : ' residents') + ' · ' + pace + '-second rounds.' : 'All pairs will rest when this round closes.';
}
function updateCameraControls() {
  $('enter-cut').textContent = inside ? 'Leave the cut' : 'Enter the cut';
  $('enter-cut').setAttribute('aria-pressed', String(inside));
  $('path-navigation').hidden = !inside;
  $('step-back').disabled = travel <= 0.001;
  $('step-forward').disabled = travel >= 0.999;
  $('zoom-in').hidden = $('zoom-out').hidden = inside;
  $('camera-help').textContent = inside
    ? 'Drag to look around. Use Back and Forward or the up and down keys to follow the cut.'
    : 'Drag to orbit. Pinch or scroll to zoom. Use two fingers to pan. Arrow keys orbit when the view has focus.';
}
function sculptureUnavailable(error) {
  const message = error instanceof Error ? error.message : String(error || '');
  const unavailable = message === 'WebGL is unavailable.';
  const interrupted = message.includes('context was interrupted');
  console.warn('The Trenches: switched to field print. Sculpture failure:',error);
  $('sculpture-fallback').textContent = unavailable
    ? 'This browser could not provide WebGL. The live field is shown as a print.'
    : interrupted
      ? 'The graphics session was interrupted. The live field is shown as a print while the sculpture recovers.'
      : 'The sculpture renderer could not load this scene. The live field is shown as a print.';
  sculpture?.setVisible(false);
  sculptureFailed = true;
  cameraVisible = false;
  inside = false;
  if (view === 'sculpture') view = 'print';
  $('mode-live').disabled = true;
  $('mode-live').title = unavailable ? 'WebGL is unavailable in this browser' : 'The sculpture renderer is unavailable';
  renderMap();
}
async function openSculpture() {
  if (loadingSculpture || sculptureFailed || sculpture || archiveMode || view !== 'sculpture') return;
  loadingSculpture = true;
  try {
    const { createSculpture } = await import('./sculpture.mjs');
    sculpture = createSculpture($('relief'), {
      onTravel: value => { travel = value; updateCameraControls(); },
      onBackendChange: backend => { $('gallery').dataset.renderer = backend; },
      onViewChange: mode => { inside = mode === 'inside'; updateCameraControls(); },
      onSelect: id => selectResident(id),
      onInspectWork: id => wall.inspect(id),
      onFailure: sculptureUnavailable,
      onRestore: () => {
        sculptureFailed = false;
        $('mode-live').disabled = false;
        $('mode-live').removeAttribute('title');
        renderMap();
      }
    });
  } catch (error) { sculptureUnavailable(error); }
  finally {
    loadingSculpture = false;
    // The branch below reconciles a tab or route change made while loading.
    if (sculpture) {
      sculpture.setVisible(false);
      sculpture.setWallWork(mountedWork);
      if (selected) sculpture.focus(selected);
      cameraVisible = false;
    }
    renderMap();
  }
}
function renderMap() {
  const source = view === 'source';
  const hasSculpture = view === 'sculpture';
  $('mode-live').setAttribute('aria-pressed', String(hasSculpture));
  $('mode-print').setAttribute('aria-pressed', String(view === 'print'));
  $('mode-source').setAttribute('aria-pressed', String(source));
  $('relief').hidden = !hasSculpture;
  field.hidden = hasSculpture;
  $('camera-tools').hidden = $('camera-help').hidden = !(hasSculpture && sculpture);
  $('sculpture-loading').hidden = !(hasSculpture && !sculpture);
  $('sculpture-fallback').hidden = !sculptureFailed || view !== 'print';
  $('source-credit').hidden = !source;
  const current = state?.roster.find(r => r.id === selected);
  const stations = state?.scene ?? [];
  const selectedInfo = current ? current.name + ' · ' + (roles[current.role] ?? current.role) : '';
  $('map-context').textContent = source ? 'Dun-sur-Meuse · 6 Oct 1918' : selectedInfo || (hasSculpture ? 'Inhabited relief' : 'Live field print');
  $('scene-count').textContent = source ? 'Archival trace' : state ? stations.length + (stations.length === 1 ? ' object' : ' objects') + ' on the field' : 'Waiting for the field';
  const chamber = !source && current ? chamberRecord(state,current.id) : null;
  $('chamber-register').hidden = !chamber;
  $('chamber-hanging').hidden = !(chamber && current.id === 'graft');
  $('slate-key').hidden = !(chamber && hasSculpture);
  const posting = current?.id === 'graft' ? ['vandal','Vandal','wall painter','v1'] : current?.id === 'console' ? ['captionist','Captionist','type editor','c2'] : null;
  const post = $('resident-post');
  post.hidden = !(posting && chamber);
  if (posting && chamber) {
    post.href='/characters?character='+posting[0];
    post.querySelector('img').src='/characters-'+posting[3]+'.jpg';
    post.querySelector('span').textContent=posting[1]+' · '+posting[2]+' · Open character';
  }
  if (chamber) {
    for (const [id,value] of [['chamber-name',chamber.title],['chamber-status',chamber.status],['chamber-material',chamber.material],['chamber-margin',chamber.margin]]) {
      if ($(id).textContent !== value) $(id).textContent = value;
    }
  }
  const visible = hasSculpture && !archiveMode && !document.hidden;
  if (sculpture && visible !== cameraVisible) {
    cameraVisible = visible;
    sculpture.setVisible(visible);
  }
  if (archiveMode || document.hidden) return;
  if (hasSculpture) {
    if (sculpture) {
      sculpture.update(state,selected);
      if (state && enterPictureWall) {
        enterPictureWall = false;
        sculpture.focus(selected || 'graft');
        sculpture.enter();
      }
    }
    else openSculpture();
    return;
  }
  field.setAttribute('aria-label', source ? 'Hand-traced line from the Dun-sur-Meuse trench map of 6 October 1918.' : 'Four performance stations on the bend. The resident pairs list lets you inspect each station.');
  if (field.clientWidth && field.clientHeight && (state || source)) {
    hits = drawField(field,state,{source,selected}) ?? [];
  }
}
function renderWorkbench() {
  const entries = state.workbench ?? [];
  const parent = $('bench-entries');
  const key = state.round + '/' + entries.map(entry => [entry.authorId,entry.motif,entry.move,entry.inscription].join('-')).join('/');
  if (parent.dataset.key !== key) {
    parent.dataset.key = key;
    parent.replaceChildren(...entries.map(entry => {
      const row = element('li','bench-entry');
      const signature = element('span','bench-author',entry.author);
      signature.dataset.author = entry.authorId;
      const mark = element('span','bench-mark',(entry.move.charAt(0).toUpperCase() + entry.move.slice(1)) + ' · ' + (names[entry.motif] || entry.motif));
      const inscription = element('span','bench-inscription','“' + entry.inscription + '”');
      row.append(signature,mark,inscription);
      return row;
    }));
  }
  $('bench-counter').textContent = entries.length + (entries.length === 1 ? ' edit' : ' edits');
  $('bench-empty').hidden = Boolean(entries.length);
  $('bench-empty').textContent = state.paused ? 'The workbench is resting with its residents.' : 'Residents reveal their edits as the round unfolds.';
}
function renderCarry() {
  const target = $('carry-content');
  const prop = state.inherited;
  const place = state.roster.find(person => person.id === prop?.slotId)?.name;
  if (!prop) { target.textContent = 'The field is waiting for its first mark.'; return; }
  const verb = {place:'placed',overprint:'overprinted',relay:'relayed'}[prop.move] || 'made';
  const name = names[prop.motif] || prop.motif;
  target.textContent = prop.round === 0
    ? prop.author + ' left a ' + name + ' at the bend before the first round.'
    : prop.author + ' ' + verb + ' the ' + name + (place ? ' at ' + place + '’s station' : '') + ' in round ' + prop.round + '.';
}
function makeRecord(record) {
  const details = element('details','record');
  details.dataset.round = String(record.round);
  const summary = element('summary');
  const date = readableTime(record.closesAt);
  summary.append(element('span','record-index','R / ' + number(record.round)),element('span','record-title',record.headline),element('span','record-date',date));
  const body = element('div','record-body');
  if (record.detail) body.append(element('p','',record.detail));
  if (record.prompt) body.append(element('p','', 'Prompt: ' + record.prompt));
  if (record.finalists?.length) body.append(element('p','', record.finalists.map(e => e.author + ' (' + e.score + ')').join(' · ')));
  if (date) {
    const time = element('time','record-mobile-date',date);
    time.dateTime = new Date(record.closesAt).toISOString();
    body.append(time);
  }
  details.append(summary,body);
  return details;
}
function renderRecords(parent, rows, placeholder) {
  const key = rows.map(row => row.round).join('/');
  if (parent.dataset.key === key) return;
  parent.dataset.key = key;
  const opened = new Set([...parent.querySelectorAll('details[open]')].map(el => el.dataset.round));
  const children = rows.map(record => {
    const item = makeRecord(record);
    item.open = opened.has(item.dataset.round);
    return item;
  });
  if (!children.length) children.push(element('p','empty',placeholder));
  parent.replaceChildren(...children);
}
function renderEntryControls() {
  if (!state || !dialog.open) return;
  const changed = state.round !== targetRound;
  const allowed = entryAllowed();
  $('entry-submit').disabled = !allowed;
  $('entry-submit').textContent = writing ? 'Submitting…' : changed ? 'Use choices in round ' + state.round : 'Submit mark';
  if (!online) $('entry-feedback').textContent = 'The field is reconnecting. Your choices are still here.';
  else if (state.paused) $('entry-feedback').textContent = 'The field is resting. Activate a pair to play.';
  else if (state.human && !writing) $('entry-feedback').textContent = 'The human seat has submitted a mark this round.';
  else if (changed) $('entry-feedback').textContent = 'Round ' + targetRound + ' closed. Review the new prompt before entering round ' + state.round + '.';
  else if (currentTime() >= state.closesAt) $('entry-feedback').textContent = 'This round is settling.';
}
function render() {
  $('round-number').textContent = state.paused ? 'At rest' : 'Round ' + number(state.round);
  $('prompt').textContent = state.paused ? 'Activate a resident to begin the next performance.' : state.prompt;
  $('rule').textContent = state.rule;
  if (state.paused) $('mutation').textContent = 'Waiting for an active cast.';
  const seat = state.human;
  $('seat-status').textContent = state.paused ? 'Field at rest' : seat ? 'Mark submitted' : 'One entry available';
  $('open-entry').textContent = seat ? 'Seat filled' : 'Enter round';
  renderRoster();
  renderWorkbench();
  renderCarry();
  renderMap();
  renderClock();
  renderControls();
  renderRecords($('recent-list'), state.recent ?? [],'The first result will appear here when the round closes.');
}
async function loadArchive(replace = false) {
  if (archivePending) {
    if (replace) archiveNeedsRefresh = true;
    return;
  }
  archivePending = true;
  $('load-more').disabled = true;
  $('archive-status').textContent = 'Loading field records…';
  try {
    const before = replace || !archiveRows.length ? (pinnedRound ? pinnedRound + 1 : null) : archiveRows.at(-1)?.round;
    const page = await api('/api/archive' + (before ? '?before=' + encodeURIComponent(before) : ''));
    if (!Array.isArray(page.rounds)) throw new Error('The archive returned an unreadable page.');
    const items = replace ? [...page.rounds,...archiveRows] : [...archiveRows,...page.rounds];
    const deduped = [...new Map(items.map(item => [item.round,item])).values()].sort((a,b) => b.round-a.round);
    // A long absence can leave a gap between loaded pages. Restart from the newest page in that case.
    const separated = replace && archiveRows.length && page.rounds.length && page.rounds.at(-1).round > archiveRows[0].round + 1;
    const keepOlder = replace && !separated && archiveRows.length && page.rounds.length && archiveRows.at(-1).round < page.rounds.at(-1).round;
    archiveRows = separated ? [...page.rounds] : deduped;
    if (!keepOlder) archiveMore = page.more;
    renderRecords($('archive-list'), archiveRows, 'The first completed round will appear here.');
    if (pinnedRound && !archivePinOpened) {
      const item = $('archive-list').querySelector('details[data-round="' + pinnedRound + '"]');
      if (item) { item.open = true; archivePinOpened = true; }
    }
    $('load-more').textContent = 'Load earlier rounds';
    $('load-more').hidden = !archiveMore;
    $('archive-status').textContent = '';
  } catch (error) {
    $('archive-status').textContent = error.message;
    $('load-more').textContent = 'Retry archive';
    $('load-more').hidden = false;
  } finally {
    archivePending = false;
    $('load-more').disabled = false;
    if (archiveNeedsRefresh) {
      archiveNeedsRefresh = false;
      if (archiveMode) loadArchive(true);
    }
  }
}
function refreshArchive() { return loadArchive(true); }
function setRoute() {
  archiveMode = location.hash === '#archive';
  const wallRoute = /^#chamber-wall(?:\/(\d+|pilot-[a-f0-9]{12}))?$/.exec(location.hash);
  enterPictureWall = Boolean(wallRoute);
  const postingRoute = /^#post-(graft|lobo|avo|console)$/.exec(location.hash);
  if (postingRoute) { selected=postingRoute[1]; view=sculptureFailed?'print':'sculpture'; enterPictureWall=true; sculpture?.focus(selected); }
  if (wallRoute) {
    selected = 'graft';
    view = sculptureFailed ? 'print' : 'sculpture';
    wall.refresh(true);
    if (wallRoute[1]) wall.inspect(wallRoute[1]);
    requestAnimationFrame(() => $('gallery').scrollIntoView({block:'start'}));
  }
  if (!wallRoute?.[1] && $('wall-dialog').open) $('wall-dialog').close();
  $('archive-view').hidden = !archiveMode;
  $('field-view').hidden = archiveMode;
  $('nav-archive').toggleAttribute('aria-current', archiveMode);
  $('nav-field').toggleAttribute('aria-current', !archiveMode);
  (archiveMode ? $('nav-archive') : $('nav-field')).setAttribute('aria-current','page');
  document.title = 'The Trenches — ' + (archiveMode ? 'Round archive' : 'Live field');
  if (archiveMode) {
    if (expanded) setExpanded(false);
    refreshArchive();
  }
  renderMap();
}
function setExpanded(next) {
  expanded = next;
  $('gallery').classList.toggle('expanded', next);
  $('expand-gallery').setAttribute('aria-pressed', String(next));
  $('expand-gallery').textContent = next ? 'Close' : 'Expand';
  // Keep keyboard navigation inside the enlarged work until it is closed.
  const gallery = $('gallery');
  for (let node = gallery; node.parentElement && node.parentElement !== document.documentElement; node = node.parentElement) {
    for (const sibling of node.parentElement.children) {
      if (sibling !== node && sibling instanceof HTMLElement) sibling.inert = next;
    }
  }
  if (next) $('expand-gallery').focus();
  else if (!archiveMode) $('expand-gallery').focus({preventScroll:true});
}
for (const [id, mode] of [['mode-live','sculpture'],['mode-source','source'],['mode-print','print']]) {
  $(id).addEventListener('click', () => { view = mode; renderMap(); });
}
$('expand-gallery').addEventListener('click', () => setExpanded(!expanded));
document.addEventListener('keydown', event => {
  if (expanded && event.key === 'Escape' && !$('wall-dialog').open) { event.preventDefault(); setExpanded(false); }
});
$('enter-cut').addEventListener('click', () => { if (inside) sculpture?.exit(); else sculpture?.enter(); });
$('step-back').addEventListener('click', () => sculpture?.step(-.08));
$('step-forward').addEventListener('click', () => sculpture?.step(.08));
$('zoom-out').addEventListener('click', () => sculpture?.zoomBy(1/1.22));
$('zoom-in').addEventListener('click', () => sculpture?.zoomBy(1.22));
$('camera-home').addEventListener('click', () => { sculpture?.home(); selectResident(null); });
field.addEventListener('click', event => {
  if (view !== 'print') return;
  const rect = field.getBoundingClientRect();
  const best = hits.map(hit => ({...hit, distance:Math.hypot(hit.x-event.clientX+rect.left,hit.y-event.clientY+rect.top)}))
    .filter(hit => hit.distance <= hit.radius).sort((a,b) => a.distance-b.distance)[0];
  if (best) selectResident(best.id);
});
$('load-more').addEventListener('click', () => loadArchive(!archiveRows.length));
$('open-entry').addEventListener('click', () => {
  if (!entryAllowed()) return;
  targetRound = state.round;
  $('entry-round').textContent = 'Human seat · Round ' + number(targetRound);
  $('entry-brief').textContent = state.prompt;
  $('entry-feedback').textContent = '';
  dialog.showModal();
  renderEntryControls();
});
$('cancel-entry').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
$('move').addEventListener('change', () => {
  const moves = {
    place: 'Place the prop at your role’s station.',
    overprint: 'Give an existing prop a new inscription where it stands.',
    relay: 'Pass the prop to the next station along the bend.'
  };
  $('move-hint').textContent = moves[$('move').value] + ' The winning mark carries into the next round.';
});
$('entry-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (!entryAllowed()) return;
  if (targetRound !== state.round) {
    targetRound = state.round;
    $('entry-round').textContent = 'Human seat · Round ' + number(targetRound);
    $('entry-brief').textContent = state.prompt;
    $('entry-feedback').textContent = 'Review your choices and submit when ready.';
    renderEntryControls();
    return;
  }
  const form = new FormData(event.currentTarget);
  const ok = await change('/api/play', {round:targetRound,role:form.get('role'),motif:form.get('motif'),move:form.get('move')});
  if (ok) {
    dialog.close();
    say('Your mark is in. The result will appear at the next succession.');
  }
});
window.addEventListener('hashchange', setRoute);
document.querySelector('a[href="#chamber-wall"]').addEventListener('click', event => {
  if (location.hash === '#chamber-wall') {
    event.preventDefault();
    setRoute();
  }
});
window.addEventListener('online', () => { syncSoon(); if (archiveMode) refreshArchive(); });
document.addEventListener('visibilitychange', () => {
  renderMap();
  if (!document.hidden) { syncSoon(); wall.refresh(); if (archiveMode) refreshArchive(); }
});
if ('ResizeObserver' in window) new ResizeObserver(renderMap).observe(field.parentElement);
else window.addEventListener('resize', renderMap);
setRoute();
poll();
wall.refresh();
setInterval(() => { if (!document.hidden) renderClock(); }, 300);
setInterval(() => { if (!document.hidden) { poll(); if (!archiveMode) wall.refresh(); } }, 4500);
