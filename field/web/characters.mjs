import { studies } from './characters-studies.mjs';
import { editions } from './resident-plates.mjs';

const byId = id => document.getElementById(id);
const labels = {vandal: 'Vandal', captionist: 'Captionist'};
const notes = {
  vandal: 'Vandal marks over an image. The orange glove and flat brush carry through all three fits.',
  captionist: 'Captionist changes a picture’s meaning with words. The three-slot instrument stays in hand as the silhouette changes.'
};
const views = ['portrait', 'source', 'trace'];
const srcFor = study => '/characters-' + study.id.toLowerCase() + '.jpg';
const svgImage = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
let current, mode = 'portrait';

function fitFromQuery() {
  const query = new URLSearchParams(location.search);
  const family = Object.hasOwn(labels, query.get('character')) ? query.get('character') : 'vandal';
  return studies.find(s => s.family === family && s.fit === query.get('fit'))
    ?? studies.find(s => s.family === family && s.fit === 'native');
}
function persistLocation() {
  const u = new URL(location.href);
  u.searchParams.set('character',current.family);
  u.searchParams.set('fit',current.fit);
  if (mode === 'portrait') u.searchParams.delete('view');
  else u.searchParams.set('view',mode);
  history.replaceState(null,'',u);
}
function setActive(selector, attribute, value) {
  for (const button of document.querySelectorAll(selector)) {
    button.setAttribute('aria-pressed',String(button.dataset[attribute] === value));
  }
}
function setArt() {
  const layer = Number(byId('preview-stage').value) / 4;
  const image = byId('study-image');
  const marks = byId('marks');
  const showMarks = mode === 'portrait' && layer > 0;
  const trace = mode === 'trace';
  const label = labels[current.family];
  const captions = {
    portrait: 'Two fitted layers from the original character workbench.',
    source: 'Authored outline and interior landmarks used to build the trace.',
    trace: '512 evenly spaced samples. Connecting strokes remain visible.'
  };
  document.querySelector('.specimen').dataset.mode = mode;
  image.src = mode === 'portrait' ? srcFor(current) : svgImage(trace ? current.traceSvg : current.sourceSvg);
  image.alt = mode === 'portrait' ? label + ', ' + current.fit + ' fit. ' + current.pose + ', ' + current.tool.toLowerCase() + '.'
    : label + ', ' + current.fit + ' fit. ' + (trace ? 'Single-line XY trace from the original workbench.' : 'Authored structural drawing from the original workbench.');
  marks.toggleAttribute('hidden',!showMarks);
  // These paths and the clipping shape come directly from the fixed local pilot.
  // No URL parameter or remote data is interpolated into the overlay.
  marks.innerHTML = showMarks
    ? '<defs><clipPath id="cosmetic-fit"><path clip-rule="evenodd" d="' + current.record.rig.outline + '"/></clipPath></defs><g clip-path="url(#cosmetic-fit)">' + current.stageMarks[layer] + '</g>'
    : '';
  byId('stage-text').textContent = layer ? (layer * 4) + ' local checkpoints' : 'Origin';
  byId('study-caption').textContent = showMarks ? layer + (layer === 1 ? ' cosmetic mark' : ' cosmetic marks') + ' on the fitted portrait. Local preview.' : captions[mode];
  setActive('[data-view]','view',mode);
}
function chooseView(next, write = true) {
  mode = views.includes(next) ? next : 'portrait';
  setArt();
  if (write) persistLocation();
}
function showFamilyOptions() {
  const list = byId('fit-list');
  list.replaceChildren();
  for (const study of studies.filter(s => s.family === current.family)) {
    const option = document.createElement('button');
    option.type = 'button';
    option.className = 'fit-choice';
    option.dataset.fit = study.fit;
    option.setAttribute('aria-label',study.title + ' fit');
    option.setAttribute('aria-pressed',String(study.id === current.id));
    const thumb = document.createElement('img');
    thumb.src = srcFor(study);
    thumb.alt = '';
    thumb.width = 100; thumb.height = 100;
    option.append(thumb,document.createTextNode(study.fit[0].toUpperCase() + study.fit.slice(1)));
    option.addEventListener('click',() => pick(study));
    list.append(option);
  }
}
function pick(study, write = true) {
  const switchedFamily = current?.family !== study.family;
  current = study;
  const name = labels[study.family];
  const fitName = study.fit[0].toUpperCase() + study.fit.slice(1);
  document.title = name + ' · ' + fitName + ' fit — The Trenches';
  byId('family-title').textContent = name;
  const edition = editions[study.family];
  document.querySelector('.resident-frontispiece').dataset.craft = study.family;
  byId('family-detail').src = '/resident-detail-' + study.family + '.svg';
  byId('family-detail').alt = edition.silhouette + ' from the ' + name + ' edition illustration.';
  byId('family-material').textContent = edition.material;
  byId('family-tool').textContent = edition.tool;
  const vandal = current.family === 'vandal';
  byId('posting').href = vandal ? '/field#post-graft' : '/field#post-console';
  byId('posting').textContent = vandal ? 'Wall painter · Visit Vandal’s chamber' : 'Type editor · Visit Captionist’s chamber';
  byId('fit-title').textContent = fitName + ' fit';
  byId('fit-code').textContent = study.id;
  byId('role-note').textContent = notes[study.family];
  byId('preview-stage').value = '0';
  if (switchedFamily) showFamilyOptions();
  setActive('[data-family]','family',study.family);
  setActive('[data-fit]','fit',study.fit);
  const url = new URL('/surgery',location.origin);
  url.searchParams.set('character',study.family);
  url.searchParams.set('fit',study.fit);
  byId('play-study').href = url.pathname + url.search;
  byId('play-study').textContent = 'Start a ' + name + ' commission';
  byId('save-portrait').href = srcFor(study);
  byId('save-portrait').download = study.id + '-portrait.jpg';
  byId('study-status').textContent = name + ', ' + fitName + ' fit selected.';
  setArt();
  if (write) persistLocation();
}
function download(name, mime, content) {
  const url = URL.createObjectURL(new Blob([content],{type:mime}));
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url),2000);
}
for (const b of document.querySelectorAll('[data-family]')) {
  b.addEventListener('click',() => pick(studies.find(s => s.family === b.dataset.family && s.fit === current.fit)));
}
for (const b of document.querySelectorAll('[data-view]')) {
  b.addEventListener('click',() => chooseView(b.dataset.view));
}
byId('preview-stage').addEventListener('input',() => chooseView('portrait'));
byId('save-trace').addEventListener('click',() => download(current.id + '-xy512.svg','image/svg+xml',current.traceSvg));
byId('save-recipe').addEventListener('click',() => download(current.id + '-review-recipe.json','application/json',JSON.stringify(current.record,null,2)));
function readLocation() {
  const m = new URLSearchParams(location.search).get('view');
  mode = views.includes(m) ? m : 'portrait';
  pick(fitFromQuery(),false);
}
window.addEventListener('popstate',readLocation);
readLocation();
