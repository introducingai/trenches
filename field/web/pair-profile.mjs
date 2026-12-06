import {cast, edition, planSvg} from './edition.mjs';
import {composePlate} from './resident-plates.mjs';
import {printSite} from './print-room.mjs';

export const supply = 4000;
export const profile = 'trenches/pair-study/1';
const methods = ['graft','sequence','overprint','exchange'];
const habits = ['Assemblage','Serial','Palimpsest','Dialogue'];
const trait = (trait_type,value) => ({trait_type,value});
const serial = id => String(id).padStart(4,'0');

export function residentBirth(id) {
  if (!Number.isInteger(id) || id < 1 || id > supply) throw RangeError('Invalid resident edition');
  const craft = cast[(id-1)%cast.length];
  // A bijection on uint16 gives each of the 4,000 cabinets its own plate seed.
  const mixed = (id*40503+137) % 65536;
  const seed = mixed ^ (mixed >>> 7);
  // Mix the seed before selecting the habit so each craft can exhibit all habits.
  const habit = ((seed >>> 7) ^ (seed >>> 11)) & 3;
  return {id,craft,seed,habit:habits[habit],preferredMethod:methods[habit]};
}
export function trenchTraits(e) {
  const traits = [trait('Plan family',e.form),trait('Source study',e.evidence.site),trait('Stone',e.stone),
    trait('Reading order',printSite(e).label),trait('Chamber openings',e.windows.length),
    trait('Widened cuts',e.slots.length),trait('Studio fitting',e.module),trait('Fitting units',e.pieces)];
  if (e.pigment) traits.push(trait('Pigment',e.pigment.name),trait('Pigment origin',e.pigment.origin));
  return traits;
}
export function residentTraits(r,plate) {
  return [...plate.attributes.filter(a=>!['Impression','Chamber'].includes(a.trait_type)),trait('Working habit',r.habit)];
}
export function trenchPlate(id,catalogueVersion) {
  const e=edition(id,catalogueVersion);
  return {name:'The Trenches / '+serial(id),svg:planSvg(e),attributes:trenchTraits(e),
    properties:{profile,kind:'trench',edition:id,...(e.catalogueVersion===undefined?{}:{catalogueVersion:e.catalogueVersion}),shapeSeed:e.shapeSeed,evidence:e.evidence,
      sourceSelection:e.sourceSelection??null,centerline:e.path.map(p=>[p.x,p.z]),silhouette:e.silhouette,
      windows:e.windows,slots:e.slots,relief:e.relief,cutWidth:e.width,cutDepth:e.depth,
      ...(e.pigment ? {pigment:e.pigment} : {})}};
}
export function residentPlate(id) {
  const r=residentBirth(id),family=r.craft.name.toLowerCase(),plate=composePlate(family,r.seed);
  return {name:r.craft.name+' / '+serial(id),svg:plate.svg,attributes:residentTraits(r,plate),
    properties:{profile,kind:'resident',edition:id,recipe:plate.recipe,preferredMethod:r.preferredMethod}};
}
export function record(plate) {
  const {svg,...meta}=plate;
  const bytes=new TextEncoder().encode(svg);
  return {...meta,image:'data:image/svg+xml;base64,'+btoa(Array.from(bytes,b=>String.fromCharCode(b)).join(''))};
}
// The EVM renderer appends current attributes, the image, and the two origin IDs.
export function catalogueParts(plate) {
  if (!plate.svg.endsWith('</svg>')) throw Error('Invalid plate ending');
  const {name,properties,attributes}=plate;
  const prefix=JSON.stringify({name,properties,attributes});
  return [prefix.slice(0,-2),plate.svg.slice(0,-6)];
}
