// Compose framed founder Trench plates, their 512-point traces, carrier WAVs and manifests.
// Usage: node render.mjs 3132 43 9 6
import {readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {trenchPlate, INK} from './trench-plate.mjs';

const sha = b => createHash('sha256').update(b).digest('hex');
const atlas = {bold: JSON.parse(readFileSync(new URL('./archivo-bold.json', import.meta.url))),
               display: JSON.parse(readFileSync(new URL('./archivo-display.json', import.meta.url)))};

// set a line in Archivo outlines: returns [svg, width]
function text(str, x, y, size, face = 'bold', anchor = 'start', fill = INK.ink) {
  const a = atlas[face], s = size / a.upm;
  let w = 0; for (const ch of str) w += (a.glyphs[ch] || a.glyphs['?'])[0];
  let cx = anchor === 'end' ? x - w * s : x, out = '';
  for (const ch of str) {
    const [adv, d] = a.glyphs[ch] || a.glyphs['?'];
    if (d) out += `<path transform="translate(${(+cx.toFixed(2))} ${y}) scale(${+s.toFixed(5)} ${-(+s.toFixed(5))})" d="${d}"/>`;
    cx += adv * s;
  }
  return `<g fill="${fill}">${out}</g>`;
}

const FAMILY_TRAITS = {
  'Returned enclosure': {section: 'Recut', structure: 'Postholes', mark: 'Brush stroke'},
  'Evaluation comb':    {section: 'Tip lines', structure: 'None', mark: 'Ranging pole'},
  'Folded traverse':    {section: 'Ditch fills', structure: 'Timber revetment', mark: 'Ranging pole'},
  'Sounding court':     {section: 'Tip lines', structure: 'Witness column', mark: 'Ranging pole'},
};

function plate(id) {
  const {e, body, veil, accent, trace, backdrop} = trenchPlate(id);
  const num = String(id).padStart(4, '0');
  // stepped trace window, about an eighth of the image, top right
  const wx = 700, wy = 90, ww = 230, st = 14;
  const win = `M${wx},${wy + st}h${st}v${-st}h${ww - 2 * st}v${st}h${st}v${ww - 2 * st}h${-st}v${st}h${-(ww - 2 * st)}v${-st}h${-st}z`;
  const tx = trace.map(p => p[0]), ty = trace.map(p => p[1]);
  const span = Math.max(Math.max(...tx) - Math.min(...tx), Math.max(...ty) - Math.min(...ty));
  const cx = (Math.max(...tx) + Math.min(...tx)) / 2, cy = (Math.max(...ty) + Math.min(...ty)) / 2;
  const f = (ww - 50) / span;
  const tline = trace.map(([a, b]) => `${(wx + ww / 2 + (a - cx) * f).toFixed(1)},${(wy + ww / 2 + (b - cy) * f).toFixed(1)}`).join(' ');
  const title = `Trench #${num}, ${e.form}`;
  const desc = `Genesis founder study. ${e.form} on ${e.stone.toLowerCase()}, after ${e.evidence.site}. Isometric cut-paper parcel with the trench cut from its catalogue plan, strata in section and its carrier trace in the window.`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" role="img" aria-labelledby="t d"><title id="t">${title}</title><desc id="d">${desc}</desc>` +
    `<rect width="1000" height="1000" fill="${INK.bone}"/>` +
    backdrop + `<g>${body}</g><g fill="${INK.ink}" stroke="${INK.ink}" stroke-width="2.4" stroke-linejoin="round" opacity=".16">${veil}</g>${accent}` +
    `<path d="${win}" fill="${INK.ink}"/><polyline points="${tline}" fill="none" stroke="${INK.signal}" stroke-width="2.2" stroke-linejoin="round"/>` +
    `<rect x="60" y="60" width="880" height="2" fill="${INK.ink}"/><rect x="60" y="890" width="880" height="2" fill="${INK.ink}"/>` +
    text(`Trench #${num}`, 60, 936, 34, 'display') +
    text(`${e.form} · ${e.stone}`, 60, 964, 17, 'bold') +
    text('Genesis founder study · revision 1 · unsigned', 940, 936, 15, 'bold', 'end') +
    text(`After ${e.evidence.site} · The Trenches by Mr G`, 940, 960, 15, 'bold', 'end') +
    `</svg>`;
  return {e, svg, trace};
}

// Carrier: 8 frames per trace point (one 4,096-frame cycle), 12 cycles, 16-bit stereo, 48 kHz.
function wav(trace) {
  const xs = trace.map(p => p[0]), ys = trace.map(p => p[1]);
  const cx = (Math.max(...xs) + Math.min(...xs)) / 2, cy = (Math.max(...ys) + Math.min(...ys)) / 2;
  const half = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)) / 2;
  const frames = 4096 * 12, data = Buffer.alloc(frames * 4);
  for (let n = 0; n < frames; n++) {
    const [x, y] = trace[(n >> 3) % 512];
    data.writeInt16LE(Math.round((x - cx) / half * 24000), n * 4);
    data.writeInt16LE(Math.round(-(y - cy) / half * 24000), n * 4 + 2);
  }
  const head = Buffer.alloc(44);
  head.write('RIFF', 0); head.writeUInt32LE(36 + data.length, 4); head.write('WAVEfmt ', 8);
  head.writeUInt32LE(16, 16); head.writeUInt16LE(1, 20); head.writeUInt16LE(2, 22);
  head.writeUInt32LE(48000, 24); head.writeUInt32LE(192000, 28); head.writeUInt16LE(4, 32); head.writeUInt16LE(16, 34);
  head.write('data', 36); head.writeUInt32LE(data.length, 40);
  return Buffer.concat([head, data]);
}

mkdirSync('out', {recursive: true});
const generatorHash = sha(readFileSync(new URL('./trench-plate.mjs', import.meta.url)) + readFileSync(new URL('./render.mjs', import.meta.url)));
const results = [];
for (const arg of process.argv.slice(2)) {
  const id = +arg, num = String(id).padStart(4, '0');
  const {e, svg, trace} = plate(id);
  const svgBuf = Buffer.from(svg, 'utf8'), traceBuf = Buffer.from(JSON.stringify(trace)), wavBuf = wav(trace);
  const recipe = Buffer.from(JSON.stringify({kind: 'trench', id, catalogueVersion: 3}));
  writeFileSync(`out/trench-${num}.svg`, svgBuf); writeFileSync(`out/trench-${num}.trace.json`, traceBuf); writeFileSync(`out/trench-${num}.wav`, wavBuf);
  const manifest = {kind: 'trench', editionId: id, revision: 1, status: 'unsigned Genesis proposal', form: e.form, stone: e.stone,
    resident: e.resident.slot, source: {site: e.evidence.site, url: e.evidence.url},
    traits: {family: e.form, geology: e.stone, ...FAMILY_TRAITS[e.form]},
    recipeBytes: recipe.length, svgBytes: svgBuf.length, svgSha256: sha(svgBuf), traceTableSha256: sha(traceBuf), wavSha256: sha(wavBuf), generatorHash};
  writeFileSync(`out/trench-${num}.manifest.json`, JSON.stringify(manifest, null, 2));
  results.push(manifest);
  console.log(num, e.form, e.stone, e.resident.slot, 'svg', svgBuf.length, 'recipe', recipe.length);
}
writeFileSync('out/founders.json', JSON.stringify(results, null, 2));
