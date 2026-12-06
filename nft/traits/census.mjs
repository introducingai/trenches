import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { currentCatalogueVersion } from '../../field/web/edition.mjs';
import { residentBirth, residentPlate, supply, trenchPlate } from '../../field/web/pair-profile.mjs';

function dimensionBand(value, low, high) {
  if (value < low) return 'Lower';
  if (value < high) return 'Middle';
  return 'Upper';
}

const indexed = attributes => Object.fromEntries(attributes.map(a=>[a.trait_type,a.value]));

export function fieldBirth(id, catalogueVersion=currentCatalogueVersion) {
  const trench=trenchPlate(id,catalogueVersion), character=residentBirth(id), resident=residentPlate(id);
  const ground=indexed(trench.attributes), traits=indexed(resident.attributes), props=trench.properties;
  const source=props.sourceSelection, form=ground['Plan family'];
  return {id, ...(catalogueVersion===1?{}:{catalogueVersion}), shapeSeed:props.shapeSeed, form, study:ground['Source study'], stone:ground.Stone,
    ...(props.pigment ? {pigment:props.pigment.name} : {}),
    fitting:ground['Studio fitting'], units:ground['Fitting units'], depth:props.cutDepth, width:props.cutWidth,
    depthBand:dimensionBand(props.cutDepth,.24,.34), widthBand:dimensionBand(props.cutWidth,.22,.27),
    cluster:source?.id, sourceUnits:source?.units, cropStart:source?.firstVertex, cropEnd:source?.lastVertex,
    sectionWindows:form==='Returned enclosure' ? props.windows.length : undefined,
    combSlots:form==='Evaluation comb' ? props.slots.length : undefined,
    resident:{role:traits.Role, seed:character.seed, tool:traits.Tool, fit:traits.Fit, ink:traits.Ink,
      habit:character.habit, preferredMethod:character.preferredMethod, paperLayers:traits['Paper layers'],
      perforations:traits['Film perforations'], stitches:traits['Patch stitches'], slugs:traits['Type slugs'],
      plateDigest:createHash('sha256').update(resident.svg).digest('hex')}};
}

function frequencies(values) {
  const counts = new Map();
  for (const value of values) {
    if (value !== undefined) counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return Object.fromEntries([...counts].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0));
}

export function fieldCensus(rows) {
  const catalogueVersion=rows[0]?.catalogueVersion;
  if(rows.some(row=>row.catalogueVersion!==catalogueVersion))throw Error('A census needs one catalogue version');
  const counts = getter => frequencies(rows.map(getter));
  const characters = {};
  for (const role of new Set(rows.map(row=>row.resident.role))) {
    const residents = rows.map(x => x.resident).filter(r => r.role === role);
    characters[role] = {
      count:residents.length, inks:frequencies(residents.map(x => x.ink)),
      paperLayers:frequencies(residents.map(x => x.paperLayers)),
      perforations:frequencies(residents.map(x => x.perforations)),
      stitches:frequencies(residents.map(x => x.stitches)), slugs:frequencies(residents.map(x => x.slugs)),
      habits:frequencies(residents.map(x=>x.habit)), preferredMethods:frequencies(residents.map(x=>x.preferredMethod)),
      distinctSeededPlateSVGs:new Set(residents.map(x=>x.plateDigest).filter(Boolean)).size,
    };
  }
  const crops = rows.filter(r => r.cropStart !== undefined);
  return {...(catalogueVersion===undefined?{}:{catalogueVersion}),editions:rows.length,form:counts(x=>x.form),study:counts(x=>x.study),
    stone:counts(x=>x.stone),...(catalogueVersion>=3 ? {pigment:counts(x=>x.pigment)} : {}),fitting:counts(x=>x.fitting),fittingUnits:counts(x=>x.units),
    widthBand:counts(x=>x.widthBand),depthBand:counts(x=>x.depthBand),
    courtCluster:counts(x=>x.cluster),soundingUnitAppearances:frequencies(rows.flatMap(x=>x.sourceUnits??[])),
    enclosureWindows:counts(x=>x.sectionWindows),combSlots:counts(x=>x.combSlots),
    distinctTraverseCrops:new Set(crops.map(r=>r.cropStart+'-'+r.cropEnd)).size,
    alternateShapeSeeds:rows.filter(r=>r.shapeSeed!==r.id).length,
    sameIdBenchPairing:counts(x=>x.form+' / '+x.resident.role),characters};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {values}=parseArgs({options:{
    summary:{type:'boolean'}, records:{type:'boolean'}, catalogue:{type:'string',default:String(currentCatalogueVersion)}
  }});
  if(values.summary && values.records)throw Error('Choose --summary or --records');
  if(!['1','2','3'].includes(values.catalogue))throw Error('Choose catalogue 1, 2 or 3');
  const version=Number(values.catalogue);
  const births = Array.from({length:supply},(_,i)=>fieldBirth(i+1,version));
  if (values.records) {
    for (const birth of births) console.log(JSON.stringify(birth));
  } else console.log(JSON.stringify(fieldCensus(births),null,2));
}
