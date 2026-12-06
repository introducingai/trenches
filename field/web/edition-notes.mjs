import {currentCatalogueVersion,edition,planSvg} from './edition.mjs';

const byId = id => document.getElementById(id);
const compareInput = byId('compare-number');
let compared = 3003;
let selected = 3;
const params=new URLSearchParams(location.search);
const catalogueVersion=params.get('catalogue')==='1'?1:params.get('catalogue')==='2'?2:currentCatalogueVersion;

function drawPlate(side, model) {
  const cell = part => byId('plate-' + side + '-' + part);
  const image = cell('image');
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(planSvg(model));
  image.alt = 'Plan of ' + model.form + ', edition ' + model.id + (model.pigment ? ', printed in ' + model.pigment.name : '');
  cell('form').textContent = model.pigment ? model.form+' · '+model.pigment.name : model.form;
  cell('observation').textContent = model.evidence.observation;
  cell('translation').textContent = model.evidence.translation;
  const source = cell('source');
  source.textContent = model.evidence.site + ' · archive record';
  source.href = model.evidence.url;
}

function render() {
  const id = Number(/^#edition-(\d{1,4})$/.exec(location.hash)?.[1] || 3);
  selected = id >= 1 && id <= 4000 ? id : 3;
  if (compared === selected) compared = selected === 3 ? 3003 : 3;
  const model = edition(selected,catalogueVersion);
  byId('edition-form').textContent = model.form;
  const switcher=byId('catalogue-switch');
  const alternate=new URL(location.href);
  const showFounding=catalogueVersion===currentCatalogueVersion;
  if(showFounding)alternate.searchParams.set('catalogue','2');
  else alternate.searchParams.delete('catalogue');
  switcher.hidden=false;
  switcher.href=alternate.href;
  switcher.textContent=showFounding?'View founding material':'View pigment edition';
  const historic=byId('historic-shape');
  historic.hidden=catalogueVersion===1 || model.shapeSeed===edition(selected,1).shapeSeed;
  const older=new URL(location.href);
  older.searchParams.set('catalogue','1');
  historic.href=older.href;
  byId('plate-left-id').textContent = String(selected).padStart(4,'0');
  drawPlate('left', model);
  compareInput.value = compared;
  drawPlate('right', edition(compared,catalogueVersion));
  byId('open-comparison').href = '#edition-' + compared;
}

byId('compare-edition').addEventListener('submit', event => {
  event.preventDefault();
  const value = compareInput.valueAsNumber;
  if (value === selected) {
    compareInput.setCustomValidity('Choose another edition to compare.');
    compareInput.reportValidity();
    return;
  }
  compared = value;
  render();
});
compareInput.addEventListener('input', () => compareInput.setCustomValidity(''));
byId('read-field-notes').addEventListener('click', event => {
  event.preventDefault();
  byId('field-notes').focus();
});
byId('open-comparison').addEventListener('click', event => {
  event.preventDefault();
  const target = compared;
  compared = selected;
  location.hash = 'edition-' + target;
  window.scrollTo(0,0);
});
window.addEventListener('hashchange', render);
render();
