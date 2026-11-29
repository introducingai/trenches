// Public overlays contain only these categories, change verbs, and clipped paper coordinates.
// Scene identifiers, image paths and the resident's actual lettering stay inside this module.
import {inkBounds} from '../web/print-legibility.mjs';

const MAX_LAYERS = 256;
const MAX_POINTS = 4096;
const unit = value => Math.round(Math.max(0, Math.min(1, value)) * 10000) / 10000;
const number = (value, label) => {
  if (!Number.isFinite(value)) throw new TypeError('Invalid canvas ' + label);
  return value;
};

function readScene(scene) {
  if (!scene || !Array.isArray(scene.nodes) || !Array.isArray(scene.strokes) ||
      scene.nodes.length + scene.strokes.length > MAX_LAYERS ||
      !(number(scene.width, 'width') > 0) || !(number(scene.height, 'height') > 0)) {
    throw new TypeError('Invalid canvas scene');
  }
  const entries = [];
  function insert(node, layer, bounds, key) {
    const x = unit(bounds.l / scene.width), y = unit(bounds.t / scene.height);
    const right = unit(bounds.r / scene.width), bottom = unit(bounds.b / scene.height);
    entries.push({node, layer, key, box:{x, y, w:unit(right-x), h:unit(bottom-y)}});
  }
  for (const node of scene.strokes) {
    if (!node || !Array.isArray(node.points) || node.points.length < 2 ||
        node.points.length % 2 || node.points.length > MAX_POINTS) throw new TypeError('Invalid brush path');
    const pad = number(node.size, 'brush size') / 2;
    const xs = [], ys = [], shape = [];
    for (let i = 0; i < node.points.length; i += 2) {
      const x = number(node.points[i], 'stroke x'), y = number(node.points[i+1], 'stroke y');
      xs.push(x); ys.push(y); shape.push(x-xs[0], y-ys[0]);
    }
    insert(node, 'stroke', {l:Math.min(...xs)-pad, t:Math.min(...ys)-pad,
      r:Math.max(...xs)+pad, b:Math.max(...ys)+pad}, shape.join(','));
  }
  for (const node of scene.nodes) {
    if (!node || !['asset','text'].includes(node.type)) throw new TypeError('Unknown canvas layer');
    number(node.x, 'layer x'); number(node.y, 'layer y');
    number(node.rotation ?? 0, 'rotation'); number(node.scaleX ?? 1, 'x scale'); number(node.scaleY ?? 1, 'y scale');
    if (node.type === 'text') {
      if (typeof node.text !== 'string' || node.text.length > 2048) throw new TypeError('Invalid canvas lettering');
      number(node.fontSize, 'font size');
      insert(node, 'lettering', inkBounds(node), node.text);
    } else {
      number(node.width, 'asset width'); number(node.height, 'asset height');
      insert(node, 'image', inkBounds(node), node.materialAssetId ?? node.assetUrl);
    }
  }
  return entries;
}

function distance(a,b) {
  return Math.hypot(a.x+a.w/2-b.x-b.w/2, a.y+a.h/2-b.y-b.h/2);
}

function pairLayers(left, right) {
  const pairs = new Map(), used = new Set();
  const id = entry => typeof entry.node.id === 'string' && entry.node.id.length > 0 ? entry.node.id : null;
  function pair(a,b) { pairs.set(a,b); used.add(b); }
  left.forEach((a,i) => {
    if (!id(a)) return;
    const j = right.findIndex((b,j) => !used.has(j) && a.layer === b.layer && id(a) === id(b));
    if (j >= 0) pair(i,j);
  });
  // Layout B is composed separately, giving every layer a fresh UUID. In layout A the
  // preserved UUIDs distinguish genuine deletions and insertions, even for repeated assets.
  const commonIds = pairs.size > 0;
  function nearestCandidates(predicate) {
    const candidates = [];
    left.forEach((a,i) => {
      if (pairs.has(i)) return;
      right.forEach((b,j) => {
        if (used.has(j) || a.layer !== b.layer || (commonIds && id(a) && id(b))) return;
        const d = distance(a.box,b.box);
        if (predicate(a,b,d)) candidates.push({i,j,d});
      });
    });
    candidates.sort((a,b) => a.d-b.d || a.i-b.i || a.j-b.j);
    for (const {i,j} of candidates) if (!pairs.has(i) && !used.has(j)) pair(i,j);
  }
  nearestCandidates((a,b) => a.key != null && a.key === b.key);
  // Only infer a rewrite for nearby unpaired lettering of the same font. Unrelated blocks
  // remain separate removals and insertions rather than implying a known correspondence.
  nearestCandidates((a,b,d) => a.layer === 'lettering' && d <= 0.16 && a.node.fontFamily === b.node.fontFamily);
  return {pairs,used};
}

function styleKey(style) {
  if (!style) return '';
  return JSON.stringify([style.id,style.version,style.seed,Object.entries(style.params ?? {}).sort(([a],[b])=>a.localeCompare(b))]);
}

function changedKinds(a,b) {
  const n=a.node, m=b.node, kinds=[];
  if (a.layer === 'stroke') {
    if (n.points[0] !== m.points[0] || n.points[1] !== m.points[1]) kinds.push('moved');
    if (n.size !== m.size) kinds.push('resized');
    if (a.key !== b.key) kinds.push('redrawn');
    if (n.color !== m.color) kinds.push('re-inked');
    return kinds;
  }
  if (n.x !== m.x || n.y !== m.y) kinds.push('moved');
  if (n.width !== m.width || n.height !== m.height || n.fontSize !== m.fontSize ||
      Math.abs(n.scaleX ?? 1) !== Math.abs(m.scaleX ?? 1) || Math.abs(n.scaleY ?? 1) !== Math.abs(m.scaleY ?? 1)) kinds.push('resized');
  if (n.fill !== m.fill || Boolean(n.grayscale) !== Boolean(m.grayscale) ||
      Boolean(n.inverted) !== Boolean(m.inverted) || n.stroke !== m.stroke) kinds.push('re-inked');
  if (Math.sign(n.scaleX ?? 1) !== Math.sign(m.scaleX ?? 1) ||
      Math.sign(n.scaleY ?? 1) !== Math.sign(m.scaleY ?? 1)) kinds.push('flipped');
  if ((n.rotation ?? 0) !== (m.rotation ?? 0)) kinds.push('rotated');
  if ((n.opacity ?? 1) !== (m.opacity ?? 1) || n.fontFamily !== m.fontFamily ||
      Boolean(n.strokeEnabled) !== Boolean(m.strokeEnabled) || styleKey(n.style) !== styleKey(m.style)) kinds.push('restyled');
  if (a.key !== b.key) kinds.push(a.layer === 'lettering' ? 'rewritten' : 'replaced');
  return kinds;
}

const plural = {image:'images',lettering:'lettering blocks',stroke:'strokes',paper:'papers'};
const priority = ['rewritten','flipped','replaced','redrawn','added','removed','re-inked','moved','resized','rotated','restyled','reordered'];
function captionFor(changes) {
  if (!changes.length) return 'The opening and revision look the same.';
  const clauses=[];
  for (const kind of priority) {
    for (const layer of ['lettering','image','paper','stroke']) {
      const count = changes.filter(change => change.layer === layer && change.kinds.includes(kind)).length;
      if (count) clauses.push(count === 1 ? layer+' '+kind : count+' '+plural[layer]+' '+kind);
      if (clauses.length === 3) break;
    }
    if (clauses.length === 3) break;
  }
  const line = clauses.join(' · ');
  return line.charAt(0).toUpperCase()+line.slice(1)+'.';
}

/** Compare the actual runner scenes. Both retain their own coordinate systems for overlays. */
export function sceneDiff(opening,revision) {
  const left=readScene(opening), right=readScene(revision), {pairs,used}=pairLayers(left,right);
  const changes=[];
  left.forEach((a,i) => {
    if (!pairs.has(i)) { changes.push({layer:a.layer,kinds:['removed'],before:a.box,after:null}); return; }
    const j=pairs.get(i), b=right[j], kinds=changedKinds(a,b);
    for (const [p,q] of pairs) {
      if ((i-p)*(j-q) < 0) { kinds.push('reordered'); break; }
    }
    if (kinds.length) changes.push({layer:a.layer,kinds,before:a.box,after:b.box});
  });
  right.forEach((b,j) => {
    if (!used.has(j)) changes.push({layer:b.layer,kinds:['added'],before:null,after:b.box});
  });
  if (styleKey(opening.style) !== styleKey(revision.style)) {
    const box={x:0,y:0,w:1,h:1};
    changes.push({layer:'paper',kinds:['restyled'],before:box,after:box});
  }
  if (opening.background !== revision.background) {
    const box={x:0,y:0,w:1,h:1};
    changes.push({layer:'paper',kinds:['re-inked'],before:box,after:box});
  }
  return {caption:captionFor(changes),changes};
}
