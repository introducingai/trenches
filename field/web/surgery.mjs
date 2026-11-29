const GAME = 'https://meme-surgery-workflow.z3c4.chatgpt.site';
const storageKey = 'trenches:surgery:wall-commission:1';
const families = {vandal:'Vandal',captionist:'Captionist',billposter:'Billposter',splicer:'Splicer'};
const fits = {native:'Native fit',jersey:'Jersey fit',tailored:'Tailored fit'};
const views = {native:1,jersey:2,tailored:3};
const roomPattern = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;
const battlePattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const recordPattern = /^[a-z0-9-]{1,80}$/i;
const $ = id => document.getElementById(id);
const query = new URLSearchParams(location.search);
const character = Object.hasOwn(families,query.get('character')) ? query.get('character') : 'vandal';
const fit = !['billposter','splicer'].includes(character) && Object.hasOwn(fits,query.get('fit')) ? query.get('fit') : 'native';
const phases = {
  waiting:'Players are gathering.', countdown:'The countdown has started.',
  creating:'Players are composing.', mutation_revealed:'The kit mutation is live.',
  submitting_locked:'The original editor has closed.', voting:'Blind voting is open.',
  reveal:'The room is revealing its result.', finished:'The round has finished.'
};
let saved = null;
let busy = false;
let nextPoll = 0;
let revision = 0;
try {
  const data = JSON.parse(localStorage.getItem(storageKey));
  if (data?.stopped === 'The room has moved to another round. This selection has expired.') delete data.stopped;
  if (roomPattern.test(data?.code) && typeof data.roundId === 'string' && recordPattern.test(data.roundId)
      && Object.hasOwn(families,data.character) && Object.hasOwn(fits,data.fit)) saved = data;
} catch { /* The active tab can track a round when storage is restricted. */ }

function store() {
  try {
    if (saved) localStorage.setItem(storageKey,JSON.stringify(saved));
    else localStorage.removeItem(storageKey);
  } catch { /* Track in this tab for the remainder of its session. */ }
}
function alertRoom(message) {
  $('room-error').textContent = message;
  $('room-error').hidden = !message;
}
function readCode(input) {
  const normalized = input.trim().toUpperCase();
  if (roomPattern.test(normalized)) return normalized;
  try {
    const url = new URL(input.trim());
    if (url.origin !== GAME || url.username || url.password) return null;
    let value;
    if (url.pathname === '/join' || url.pathname === '/join/') value = url.searchParams.get('code');
    else {
      value = /^\/battle\/([^/]+)(?:\/(?:surgery|lobby|vote|results))?\/?$/.exec(url.pathname)?.[1];
      if (value && battlePattern.test(value)) return value.toLowerCase();
    }
    const code = value?.toUpperCase();
    return roomPattern.test(code) ? code : null;
  } catch { return null; }
}
async function api(path,options) {
  const r = await fetch(path,{cache:'no-store',...options});
  const body = await r.json();
  if (!r.ok) {
    const error = new Error(body.error ?? 'The room could not be checked. Try again.');
    error.status = r.status;
    throw error;
  }
  return body;
}
function showStudy() {
  // While a room is being tracked, keep the fit it was bound to even when a
  // visitor navigates here again from a different character study.
  const picked = saved?.character ?? character;
  const variant = saved?.fit ?? fit;
  const title = families[picked] + ' · ' + fits[variant];
  const print = ['billposter','splicer'].includes(picked);
  $('selected-image').src = print ? '/'+picked+'.svg' : '/characters-' + (picked === 'vandal' ? 'v' : 'c') + views[variant] + '.jpg';
  $('selected-image').alt = title;
  $('study-label').textContent = title;
  const profile = '?character='+picked+'&fit='+variant;
  $('launch-game').href = GAME+'/create'+profile;
  $('join-game').href = GAME+'/join'+profile;
  $('change-study').href = print ? '/characters#'+picked : '/characters?character='+picked+'&fit='+variant;
}
function render() {
  $('form-panel').hidden = Boolean(saved);
  $('tracked-panel').hidden = !saved;
  $('track-room').disabled = busy;
  $('refresh-room').disabled = busy;
  showStudy();
  if (!saved) return;
  $('round-label').textContent = saved.code + ' · Round ' + saved.number;
  $('open-room').href = GAME + '/battle/' + saved.code;
  $('refresh-room').hidden = Boolean(saved.workId || saved.stopped);
  $('forget-room').textContent = saved.workId || saved.stopped ? 'Track another round' : 'Stop tracking';
  $('visit-wall').hidden = !saved.workId;
  if (saved.workId) $('visit-wall').href = '/field#chamber-wall/' + saved.workId;
  $('track-status').textContent = saved.workId ? 'Mounted in the chamber. The wall label credits the original players.'
    : saved.stopped || saved.status || 'Checking the original room…';
}
function schedule(wait = 12000) {
  clearTimeout(nextPoll);
  if (saved && !saved.workId && !saved.stopped && !document.hidden) nextPoll = setTimeout(check,wait);
}
async function check() {
  if (busy || !saved || saved.workId || saved.stopped) return;
  const turn = revision;
  const selection = {...saved};
  busy = true; alertRoom(''); render();
  try {
    const state = await api('/api/surgery/room?code=' + selection.code);
    if (turn !== revision) return;
    const moved = state.roundId !== selection.roundId;
    if (!moved && (state.phase === 'cancelled' || state.outcome === 'insufficient')) {
      saved.stopped = state.phase === 'cancelled' ? 'The room cancelled this round.' : 'The room recorded too little voting to select work for the wall.';
    } else if (moved || state.outcome === 'winner' || state.outcome === 'tie') {
      saved.status = moved ? 'Looking for the previous round on the wall…' : 'The result is locked. Hanging the work…'; render();
      let response;
      try { response = await api('/api/wall',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({roomCode:selection.code,roundId:selection.roundId,character:selection.character,fit:selection.fit})}); }
      catch (error) {
        if (turn !== revision) return;
        if (!moved || error.status !== 409) throw error;
        saved.stopped = 'The room moved to another round before this work reached the wall.';
        store(); return;
      }
      if (turn !== revision) return;
      if (!Number.isSafeInteger(response.work?.id) || response.work.id <= 0) throw new Error('The wall has not confirmed the hanging yet.');
      saved.workId = response.work.id;
    } else saved.status = (phases[state.phase] ?? 'The round is in progress.') + ' Return here after voting and before starting a rematch.';
    store();
  } catch(error) {
    if (turn === revision) alertRoom(error.message || 'The original game could not be reached.');
  } finally { busy = false; render(); schedule(); }
}
$('room-form').addEventListener('submit', async event => {
  event.preventDefault();
  if (busy || saved) return;
  const code = readCode($('room-code').value);
  if (!code) {alertRoom('Enter the six-character code or paste the invite from the original Meme Surgery game.');return;}
  const turn = ++revision;
  busy = true; alertRoom(''); render();
  try {
    const state = await api('/api/surgery/room?code='+code);
    if (turn !== revision) return;
    saved = {code:state.roomCode,number:state.roundNumber,roundId:state.roundId,character,fit,status:phases[state.phase]};
    store();
  } catch(error) {alertRoom(error.message || 'The original game could not be reached.');}
  finally { busy = false; render(); if (saved) schedule(0); }
});
$('refresh-room').addEventListener('click',check);
$('forget-room').addEventListener('click',() => {
  revision++; saved = null; store(); clearTimeout(nextPoll); alertRoom('');
  $('room-code').value = ''; render(); $('room-code').focus();
});
document.addEventListener('visibilitychange',() => document.hidden ? clearTimeout(nextPoll) : check());
window.addEventListener('focus',check);
window.addEventListener('pageshow',check);
render();schedule(0);
