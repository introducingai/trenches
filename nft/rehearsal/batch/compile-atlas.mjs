import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const defaultFieldWebDir = fileURLToPath(new URL('../catalogue/', import.meta.url));
export const maxFragmentBytes = 16_000;
const svgDataPrefix = 'data:image/svg+xml;base64,';
const digest = bytes => '0x' + createHash('sha256').update(bytes).digest('hex');

// Keep each embedded layer independent of the mask/placement around it.
// Long point lists can occur twice when the plan fills and outlines one cut.
function* svgPieces(svg) {
  const assets = /data:image\/[\w.+-]+;base64,[A-Za-z0-9+/]+=*|points="[^"]{64,}"/g;
  let start = 0;
  for (const match of svg.matchAll(assets)) {
    if (start < match.index) yield svg.slice(start, match.index);
    yield match[0];
    start = match.index + match[0].length;
  }
  if (start < svg.length) yield svg.slice(start);
}

function parsePlate(meta) {
  if (!meta.image?.startsWith(svgDataPrefix)) throw Error('Expected a self-contained cabinet SVG');
  const encoded = meta.image.slice(svgDataPrefix.length);
  const bytes = Buffer.from(encoded, 'base64');
  if (!encoded || bytes.toString('base64') !== encoded) throw Error('Invalid cabinet image encoding');
  const svg = new TextDecoder('utf-8', {fatal: true, ignoreBOM: true}).decode(bytes);
  const json = JSON.stringify(meta);
  const imageField = '"image":"' + svgDataPrefix;
  const imageOffset = json.indexOf(imageField);
  const start = imageOffset + imageField.length;
  if (imageOffset < 0 || !json.startsWith(encoded + '"', start)) throw Error('Cabinet JSON image mismatch');
  return {
    design: meta.properties.edition,
    name: meta.name,
    prefix: json.slice(0, start),
    svg: [...svgPieces(svg)],
    suffix: json.slice(start + encoded.length),
    metadataHash: digest(json),
    imageHash: digest(bytes)
  };
}

/** Compile exact outputs of the cabinet record() into two ordered recipe tables. */
export function compileRecords(cabinets) {
  if (cabinets.length !== 2 || cabinets.some(rows => !rows.length)) throw Error('Both cabinets need records');
  const plates = cabinets.map(rows => rows.map(parsePlate));
  // Merge adjacent single-use SVG markup. Image payloads always retain their
  // own fragment boundaries, including layers used by just one sampled pair.
  const counts = new Map();
  for (const rows of plates) for (const plate of rows) for (const piece of plate.svg) {
    counts.set(piece, (counts.get(piece) ?? 0) + 1);
  }

  const fragments = [];
  const indexes = new Map();
  function storePiece(text, refs) {
    const bytes = Buffer.from(text);
    for (let start = 0; start < bytes.length; start += maxFragmentBytes) {
      const part = bytes.subarray(start, start + maxFragmentBytes);
      const hash = digest(part);
      let index = indexes.get(hash);
      if (index === undefined) {
        index = fragments.length;
        if (index > 0xffff) throw Error('Atlas exceeds the uint16 fragment index');
        fragments.push(part);
        indexes.set(hash, index);
      }
      refs.push(index);
    }
  }

  const records = plates.map(rows => rows.map(plate => {
    const prefix = [], svg = [], suffix = [];
    storePiece(plate.prefix, prefix);
    let literal = '';
    for (const piece of plate.svg) {
      if (counts.get(piece) === 1 && !piece.startsWith('data:image/')) {
        literal += piece;
      } else {
        storePiece(literal, svg);
        literal = '';
        storePiece(piece, svg);
      }
    }
    storePiece(literal, svg);
    storePiece(plate.suffix, suffix);
    return {design: plate.design, name: plate.name, metadataHash: plate.metadataHash,
      imageHash: plate.imageHash, prefix, svg, suffix};
  }));
  return {fragments, records};
}

export async function buildAtlas(fieldWebDir = defaultFieldWebDir, {trenchIds, residentIds} = {}) {
  const cabinet = name => pathToFileURL(resolve(fieldWebDir, name)).href;
  const [{trenchPlate, record, supply}, {anatomyPlate}] = await Promise.all([
    import(cabinet('pair-profile.mjs')), import(cabinet('resident-anatomy.mjs'))
  ]);
  for (const ids of [trenchIds, residentIds]) {
    if (!Array.isArray(ids) || !ids.length || new Set(ids).size !== ids.length ||
        ids.some(id => !Number.isInteger(id) || id < 1 || id > supply)) {
      throw Error('Each cabinet needs distinct edition IDs in the published range');
    }
  }
  return compileRecords([
    trenchIds.map(id => record(trenchPlate(id, 3))),
    residentIds.map(id => record(anatomyPlate(id, 'gen0-v2')))
  ]);
}
