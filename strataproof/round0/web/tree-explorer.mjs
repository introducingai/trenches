// The record types and cut IDs are taken from the eight records in Captionist #0852.
const names = ['Cut 13', 'Cut 26', 'Cut 42', 'Cut 7', 'Cut 9', 'Title caption', 'Footer caption', 'Speech caption'];
const editionMask = 0b11000000;
const count = 8;

export function coverFor(mask) {
  if (!Number.isInteger(mask) || mask < 0 || mask > 255) throw new RangeError('Expected an eight-bit edit mask');
  const groups = [];
  let unchanged = 0;
  for (let i = 0; i < count; i++) {
    if (!(mask & (1 << i))) unchanged++;
  }
  function visit(first, width) {
    const bits = ((1 << width) - 1) << first;
    if (!(mask & bits)) { groups.push({first, width}); return; }
    if (width > 1) {
      visit(first, width / 2);
      visit(first + width / 2, width / 2);
    }
  }
  // Equal public roots already settle an identity comparison. The contest scores nonempty edits.
  if (mask !== 0) visit(0, count);
  return {groups, bytes: 32 * groups.length, perLayerBytes: mask === 0 ? 0 : 32 * unchanged};
}

const range = (first, width) => width === 1 ? String(first) : first + '–' + (first + width - 1);

function connectExplorer(host) {
  let mask = editionMask;
  host.innerHTML = `
    <h2 class="pt-heading">Explore the proof tree</h2>
    <p class="pt-lead">Choose which layers change. A single hash can stand for a whole branch when every layer beneath it stays the same.</p>
    <fieldset class="pt-controls">
      <legend>Edited layers</legend>
      <div class="pt-options"></div>
    </fieldset>
    <div class="pt-figure" aria-hidden="true"></div>
    <div class="pt-legend" aria-hidden="true"><span><i class="pt-swatch pt-witness"></i>Witness hash</span><span><i class="pt-swatch pt-edited"></i>Edited leaf</span></div>
    <div class="pt-result" role="status" aria-live="polite" aria-atomic="true">
      <p class="pt-case"></p>
      <p class="pt-count"></p>
      <p class="pt-ranges"></p>
    </div>
    <p class="pt-scope">Each leaf binds a record to its position. Each parent hashes its two children in left-to-right order. The byte count covers the extra SHA-256 hashes. Both roots, the edit positions and the changed records are public inputs.</p>
    <button class="pt-reset" type="button">Reset to Round 0</button>`;
  const figure = host.querySelector('.pt-figure');
  const options = host.querySelector('.pt-options');
  const reset = host.querySelector('.pt-reset');
  const caseLabel = host.querySelector('.pt-case');
  const score = host.querySelector('.pt-count');
  const coverage = host.querySelector('.pt-ranges');
  const inputs = names.map((name, i) => {
    const label = document.createElement('label');
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.checked = Boolean(mask & (1 << i));
    const index = document.createElement('small');
    index.textContent = i;
    label.append(input, index, name);
    options.append(label);
    input.addEventListener('change', () => {
      if (input.checked) mask |= 1 << i;
      else mask &= ~(1 << i);
      render();
    });
    return input;
  });

  function render() {
    const {groups, bytes, perLayerBytes} = coverFor(mask);
    const nodes = [];
    for (const width of [8, 4, 2, 1]) {
      const level = document.createElement('div');
      level.className = 'pt-level pt-width-' + width;
      for (let i = 0; i < count; i += width) {
        const n = document.createElement('span');
        const witness = groups.some(group => group.first === i && group.width === width);
        const edited = width === 1 && Boolean(mask & (1 << i));
        n.className = 'pt-node' + (witness ? ' pt-witness' : edited ? ' pt-edited' : '');
        n.textContent = range(i, width);
        level.append(n);
      }
      nodes.push(level);
    }
    figure.replaceChildren(...nodes);
    caseLabel.textContent = mask === editionMask ? 'Round 0 · witnessed edit positions' : 'Hypothetical edit positions';
    score.textContent = bytes + ' witness bytes · ' + perLayerBytes + ' bytes with one hash per unchanged layer';
    if (mask === 0) {
      score.textContent = '0 witness bytes · compare the two public roots directly';
      coverage.textContent = 'No layers changed. This identity check sits outside the 255 nonempty contest masks.';
    } else if (groups.length) {
      coverage.textContent = 'The witness covers layer groups ' + groups.map(({first, width}) => '[' + range(first, width) + ']').join(' + ') + '.';
    } else {
      coverage.textContent = 'Every layer changed. The disclosed old and new records reconstruct both roots on their own.';
    }
    reset.disabled = mask === editionMask;
  }
  reset.addEventListener('click', () => {
    mask = editionMask;
    inputs.forEach((input, i) => { input.checked = Boolean(mask & (1 << i)); });
    render();
  });
  render();
}

if (globalThis.customElements && !customElements.get('strata-proof-tree')) {
  customElements.define('strata-proof-tree', class extends HTMLElement {
    connectedCallback() {
      if (!this.querySelector('.pt-controls')) connectExplorer(this);
    }
  });
}
