import { edition, planSvg } from './field-catalogue/edition.mjs';

// Local copies of the Field catalogue are checked against the sibling Field source.
// These catalogue IDs identify published designs. Ownership and market orders have their own sources.
export const fieldOrigin = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
export const catalogueSize = 4000;
export const featuredEditions = Object.freeze([3,852,3003,12,1024,240]);
export const renderedEditions=Object.freeze([...new Set([...featuredEditions,...Array.from({length:14},(_,i)=>i+1)])]);
export function groundImage(e) {
  return renderedEditions.includes(e.id) ? './assets/relief-'+e.id+'.webp' :
    'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(e.reliefSvg);
}
const explorer = 'https://robinhoodchain.blockscout.com';
const sourceCommit = '4b2171a7df966b611c0a963bef35d0c4e5b7dcb6';
const gitBlob = 'https://github.com/introducingai/trenches/blob/' + sourceCommit;
const evidenceRoot = gitBlob + '/strata/winning-print-v2/';
export const archive = Object.freeze({
  chainId: 31337, hostEdition: 3, originEdition: 852, role: 'Captionist', depth: 1, round: 2, threshold: 2, witnesses: 2,
  imageUrl: './assets/captionist-0852.svg', receiptUrl: './assets/captionist-0852-receipt.json',
  sectionSha256: 'f7e0df99fd0605b57ea593a1b63e3c5ee561a28150259c60d892f9264cd03dab',
  sourceUrl: evidenceRoot + 'README.md', replayUrl: fieldOrigin + '/press?study=supply'
});
const commonCanary = {
  tokenId: 1, chainId: 4663, network: 'Robinhood Chain', imageBlock: 124699488, deploymentBlock: 124695266,
  deployUrl: explorer + '/tx/0x5159e18a5ea2040da356a25db59ea6d894bd20a50b0be15605f7b14555d06bc5',
  markUrl: explorer + '/tx/0xaf808f62be0168c969e6b1e3a86fbddb1edad61dfe3956a0f750e98a048320c5',
  sourceUrl: evidenceRoot + 'reference/Trenches-Genesis-Terms-0.4.md'
};
export const canaries = Object.freeze([
  ['trench', 'Canary Trench #1', '0x48da102f2be749e409f3666a2e2e2d0710b9d82c', true, 'c16d301af3e935986c90ac90cb7e56079713f55d88166fc6d312af6938c7b963'],
  ['resident', 'Canary Resident #1', '0xe8e7f47fc9e775e7bddff24f57b17aa951f16e95', false, '42f0c952247677f5918e8aa90ebba5ee5fb446fa2f0e313dd80ad6e14db1d288']
].map(([kind, name, address, transferable, imageSha256]) => Object.freeze({
  ...commonCanary, kind, name, address, transferable, imageSha256,
  imageUrl: './assets/canary-' + kind + '.svg',
  explorerUrl: explorer + '/token/' + address + '/instance/1',
  openseaUrl: 'https://opensea.io/item/robinhood/' + address + '/1'
})));

function summary(e) {
  const number = String(e.id).padStart(4, '0');
  return {
    id: e.id, number, name: 'Trench ' + number, family: e.form, stone: e.stone, pigment: e.pigment, resident: e.resident.name,
    tool: e.resident.tool, site: e.evidence.site, sourceUrl: e.evidence.url,
    sourceNote: e.evidence.observation, translation: e.evidence.translation,
    fitting: e.module, openings: e.windows.length, fittingUnits: e.pieces,
    fieldUrl: fieldOrigin + '/editions#edition-' + e.id,
    pairUrl: fieldOrigin + '/pairs?trench=' + e.id + '&resident=' + e.id
  };
}
let index;
export function getEditions() {
  if (!index) index = Object.freeze(Array.from({length: catalogueSize}, (_, n) => Object.freeze(summary(edition(n + 1)))));
  return index;
}

function reliefPlate(e) {
  // An axonometric print of the edition's full footprint and its original cut dimensions.
  // The expressible data are the silhouette, passages, widened slots and excavated windows.
  const matrix = 'matrix(39 -14 37 19 223 111)';
  const round = v => Number(v.toFixed(3));
  const coord = ([x, z], offset = 0) => [round(223 + 39*x + 37*z), round(111 - 14*x + 19*z + offset)].join(',');
  const outline = e.silhouette;
  const base = 12 + e.relief * 9;
  const top = outline.map(p => coord(p)).join(' ');
  const bottom = outline.map(p => coord(p, base)).join(' ');
  const {surface,seam,edge,floor,ink} = e.pigment;
  const shade = (hex,light) => 'rgb(' + [1,3,5].map(k =>
    Math.round(parseInt(hex.slice(k,k+2),16)*light)).join(',') + ')';
  const pointList = points => points.map(([x,z]) => round(x) + ',' + round(z)).join(' ');
  const walk = pointList(e.path.map(p => [p.x, p.z]));
  const cuts = (ink, inset) => {
    const stroke = (points, width) => '<polyline points="' + points + '" fill="none" stroke="'+ink+'" stroke-width="' + round(Math.max(.025, width - inset)) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    return stroke(walk, 2*e.width) + e.slots.map(s=>stroke(pointList([s.a, s.b]), 2*s.r)).join('') +
      e.windows.map(r=>'<rect x="'+round(r.x-r.w/2+inset/2)+'" y="'+round(r.z-r.h/2+inset/2)+'" width="'+round(Math.max(.025,r.w-inset))+'" height="'+round(Math.max(.025,r.h-inset))+'" fill="'+ink+'"/>').join('');
  };
  const faces = outline.map((p,i) => {
    const next = outline[(i+1)%outline.length];
    const norm = Math.hypot(next[0]-p[0],next[1]-p[1]) || 1;
    return {depth:(p[1]+next[1])*19-(p[0]+next[0])*14,
      face:'<polygon points="'+[coord(p),coord(next),coord(next,base),coord(p,base)].join(' ')+'" fill="'+shade(seam,.64+(next[0]-p[0])/norm*.18)+'"/>' +
      [0.26,0.53,0.74].map((k,band)=>'<line x1="'+coord(p,base*k).replace(',','" y1="')+'" x2="'+coord(next,base*k).replace(',','" y2="')+'" stroke="'+(band===1?surface:edge)+'" stroke-opacity=".56" stroke-width=".7"/>').join('')};
  }).sort((a,b)=>a.depth-b.depth).map(o=>o.face).join('');
  const id = 'plate-' + e.id;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 228" role="img" aria-label="Axonometric plate of trench '+e.id+'"><defs><clipPath id="'+id+'"><polygon points="'+top+'"/></clipPath></defs><polygon points="'+bottom+'" fill="'+ink+'"/>'+faces+'<polygon points="'+top+'" fill="'+surface+'" stroke="'+edge+'" stroke-width=".6"/><g clip-path="url(#'+id+')"><g transform="'+matrix+'">'+cuts(ink,0)+'</g><g transform="translate(0 '+round(2+e.depth*5)+') '+matrix+'">'+cuts(floor,.11)+'</g></g></svg>';
}
export function getEdition(input) {
  const id = typeof input === 'number' ? input : typeof input === 'string' && /^\d{1,4}$/.test(input) ? Number(input) : NaN;
  if (!Number.isInteger(id) || id<1 || id>catalogueSize) throw RangeError('Choose a catalogue edition from 1 to 4000.');
  const e = edition(id);
  return {...summary(e),planSvg:planSvg(e),reliefSvg:reliefPlate(e)};
}
