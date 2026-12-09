// Genesis Trench plate generator, draft 1 (Claude, 9 Dec 2026).
// Reads one edition from the shared field catalogue and renders its plate as a
// deterministic flat-fill SVG: an isometric parcel of voxels in cut-paper inks,
// strata from the catalogue's stone bed, the trench cut from the real plan.
// Per-edition input is the edition ID (and catalogue version). Everything else
// is shared: the catalogue, this generator and the palette.
import {edition} from '../../storefront/public/field-catalogue/edition.mjs';

export const INK = {bone:'#F3E7D2', ink:'#171613', signal:'#F24723', ochre:'#C9962E', ochreDeep:'#9C7024',
  verdigris:'#3E6B5E', verdigrisDeep:'#24403A', chalk:'#ECE2CC'};

// Strata stacks by catalogue bed, top to bottom, as fractions of ground height.
const BEDS = {
  'Chalk':       [['verdigris',.05],['ink',.015],['ochre',.09],['chalk',.56],['ink',.015],['bone',.09],['verdigrisDeep',.18]],
  'Ironstone':   [['verdigris',.05],['ink',.015],['ochre',.16],['ochreDeep',.30],['ink',.03],['ochre',.14],['ink',.02],['verdigrisDeep',.285]],
  'Grey marl':   [['verdigris',.05],['ink',.015],['ochre',.11],['verdigris',.30],['bone',.04],['verdigrisDeep',.30],['ink',.185]],
  'Ochre shale': [['verdigris',.05],['ink',.015],['ochre',.14],['ink',.015],['ochreDeep',.12],['ink',.015],['ochre',.12],['ink',.015],['ochreDeep',.20],['verdigrisDeep',.295]],
};

const CELL = 0.12;
const FLOOR = {'Chalk':'chalk','Ironstone':'ochre','Grey marl':'bone','Ochre shale':'ochre'};            // plan units per voxel
const H = 26;                // ground height in voxel-height units
const C30 = Math.cos(Math.PI / 6), S30 = 0.62;   // fixed dimetric camera, a little steeper than isometric so floors stay in view

function inPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function segDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L)) : 0;
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}
const r1 = v => Math.round(v * 10) / 10;

export function trenchPlate(id) {
  const e = edition(id);
  const bed = BEDS[e.stone];
  const sil = e.silhouette;
  const xs = sil.map(p => p[0]), zs = sil.map(p => p[1]);
  const x0 = Math.min(...xs), z0 = Math.min(...zs);
  const NI = Math.ceil((Math.max(...xs) - x0) / CELL), NJ = Math.ceil((Math.max(...zs) - z0) / CELL);
  const floorH = Math.round(H * (1 - (.14 + .5 * e.depth)));   // a shallow cut in a deep parcel keeps every floor in view   // deeper editions cut further
  const path = e.path.map(p => [p.x, p.z]);

  // heightmap: 0 = outside parcel
  const h = Array.from({length: NI}, () => new Int16Array(NJ));
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) {
    const x = x0 + (i + .5) * CELL, z = z0 + (j + .5) * CELL;
    if (!inPoly(x, z, sil)) continue;
    let cut = false;
    for (let k = 1; k < path.length && !cut; k++)
      if (segDist(x, z, ...path[k - 1], ...path[k]) <= e.width * 1.5) cut = true;
    for (const s of e.slots) if (!cut && segDist(x, z, ...s.a, ...s.b) <= s.r * 1.4) cut = true;
    for (const w of e.windows) if (!cut && Math.abs(x - w.x) <= w.w / 2 && Math.abs(z - w.z) <= w.h / 2) cut = true;
    h[i][j] = cut ? floorH : H;
  }
  const at = (i, j) => (i < 0 || j < 0 || i >= NI || j >= NJ) ? 0 : h[i][j];

  // projection: +i runs right-down, +j runs left-down; viewer sits at +i,+j
  const P = (i, j, y) => [(i - j) * C30, (i + j) * S30 - y * 0.55];
  const pts = [];
  for (let i = 0; i <= NI; i += NI) for (let j = 0; j <= NJ; j += NJ) for (const y of [0, H]) pts.push(P(i, j, y));
  const bx0 = Math.min(...pts.map(p => p[0])), bx1 = Math.max(...pts.map(p => p[0]));
  const by0 = Math.min(...pts.map(p => p[1])), by1 = Math.max(...pts.map(p => p[1]));
  const k = Math.min(760 / (bx1 - bx0), 640 / (by1 - by0));
  const ox = 500 - k * (bx0 + bx1) / 2, oy = 520 - k * (by0 + by1) / 2;
  const S = (i, j, y) => [r1(ox + k * P(i, j, y)[0]), r1(oy + k * P(i, j, y)[1])];

  // band colour at a height (0 = bottom, H = top)
  const bands = []; { let top = H; for (const [c, f] of bed) { bands.push([top - f * H, top, c]); top -= f * H; } }
  const colourAt = y => (bands.find(([lo, hi]) => y > lo && y <= hi) || bands[bands.length - 1])[2];

  const polys = [];   // [fill, points, shade?]
  const quad = (a, b, c, d, fill, shade) => polys.push([fill, [a, b, c, d], shade]);
  function side(i0, j0, i1, j1, ylo, yhi, shade) {   // vertical face between plan points, stacked bands
    for (const [lo, hi, c] of bands) {
      const a = Math.max(lo, ylo), b = Math.min(hi, yhi);
      if (b - a <= 1e-6) continue;
      quad(S(i0, j0, a), S(i1, j1, a), S(i1, j1, b), S(i0, j0, b), INK[c], shade);
    }
  }
  // painter's order: back (small i+j) to front
  const order = [];
  for (let i = 0; i < NI; i++) for (let j = 0; j < NJ; j++) if (h[i][j]) order.push([i + j, i, j]);
  order.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const wallRuns = [];
  for (const [, i, j] of order) {
    const y = h[i][j];
    const top = y === H ? INK.verdigris : INK[FLOOR[e.stone]];
    quad(S(i, j, y), S(i + 1, j, y), S(i + 1, j + 1, y), S(i, j + 1, y), top, 0);
    const ni = at(i + 1, j), nj = at(i, j + 1);
    if (ni < y) { side(i + 1, j, i + 1, j + 1, ni, y, 1); if (ni > 0) wallRuns.push(['i', i + 1, j, ni, y]); }
    if (nj < y) { side(i, j + 1, i + 1, j + 1, nj, y, 2); if (nj > 0) wallRuns.push(['j', i, j + 1, nj, y]); }
  }

  // signal accent: Captionist plates get a brush stroke on their longest visible inner wall;
  // every other plate gets a red-and-white ranging pole laid on the turf beside the cut.
  let accent = '';
  const runs = new Map();
  for (const [ax, i, j, lo, hi] of wallRuns) {
    const key = ax === 'i' ? 'i' + i : 'j' + j, pos = ax === 'i' ? j : i;
    (runs.get(key) || runs.set(key, []).get(key)).push([pos, i, j, lo, hi, ax]);
  }
  let best = null;
  for (const list of runs.values()) {
    list.sort((a, b) => a[0] - b[0]);
    let start = 0;
    for (let n = 1; n <= list.length; n++) {
      if (n === list.length || list[n][0] !== list[n - 1][0] + 1) {
        const len = n - start;
        if (!best || len > best.length) best = list.slice(start, n);
        start = n;
      }
    }
  }
  if (e.resident.slot === 'console' && best && best.length >= 6) {
    const [, i0, j0, lo, hi, ax] = best[Math.floor(best.length * .15)];
    const [, i1, j1] = best[Math.floor(best.length * .85)];
    const ya = lo + (hi - lo) * .3, yb = lo + (hi - lo) * .78, t = (hi - lo) * .07;
    const A = S(i0, j0, ya), B = S(i1 + (ax === 'j' ? 1 : 0), j1 + (ax === 'i' ? 1 : 0), yb);
    const A2 = S(i0, j0, ya + t), B2 = S(i1 + (ax === 'j' ? 1 : 0), j1 + (ax === 'i' ? 1 : 0), yb + t);
    accent = `<polygon points="${[A, B, B2, A2].map(p => p.join(',')).join(' ')}" fill="${INK.signal}"/>`;
  } else {
    // pole on the first turf cell, scanning front-to-back along the middle, that has turf for 14 cells in +i
    let placed = null;
    for (let j = Math.floor(NJ * .5); j < NJ && !placed; j++) for (let i = 2; i < NI - 16 && !placed; i++)
      if ([...Array(14)].every((_, d) => h[i + d][j] === H) && at(i, j + 1) < H) placed = [i, j];
    if (placed) {
      const [i, j] = placed, segs = 6;
      for (let s = 0; s < segs; s++) {
        const a = S(i + s * 2.2, j + .2, H), b = S(i + (s + 1) * 2.2, j + .2, H), c = S(i + (s + 1) * 2.2, j + .8, H), d = S(i + s * 2.2, j + .8, H);
        accent += `<polygon points="${[a, b, c, d].join(' ')}" fill="${s % 2 ? INK.bone : INK.signal}" stroke="${INK.ink}" stroke-width="1"/>`;
      }
    }
  }

  // backdrop: a torn verdigris rise behind the two back edges, seeded by the edition
  let seed = (id * 2654435761) >>> 0; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const ridgePts = [S(0, NJ, H)];
  for (let t = 0; t <= 10; t++) ridgePts.push(S(0, NJ * (1 - t / 10), H + 4 + rnd() * 9));
  for (let t = 1; t <= 12; t++) ridgePts.push(S(NI * t / 12, 0, H + 4 + rnd() * 9));
  ridgePts.push(S(NI, 0, H));
  const backdrop = `<polygon points="${ridgePts.map(p => p.join(',')).join(' ')}" fill="${INK.verdigrisDeep}"/>`;
  // body
  const body = polys.map(([fill, p, shade]) =>
    `<polygon points="${p.map(q => q.join(',')).join(' ')}" fill="${fill}" stroke="${fill}" stroke-width="2.4" stroke-linejoin="round"/>`).join('');
  // shade the two visible face directions with a flat ink veil (overlap, not gradient)
  const veil = polys.filter(p => p[2] === 2).map(([, p]) => `<polygon points="${p.map(q => q.join(',')).join(' ')}"/>`).join('');

  // 512-point trace: parcel rim at ground level (160) then the cut path on the floor (352)
  const resample = (line, n) => {
    const seg = []; let tot = 0;
    for (let q = 1; q < line.length; q++) { const l = Math.hypot(line[q][0] - line[q - 1][0], line[q][1] - line[q - 1][1]); seg.push(l); tot += l; }
    const out = [];
    for (let m = 0; m < n; m++) {
      let t = tot * m / n, q = 0;
      while (q < seg.length - 1 && t > seg[q]) { t -= seg[q]; q++; }
      const f = seg[q] ? t / seg[q] : 0, a = line[q], b = line[q + 1];
      out.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]);
    }
    return out;
  };
  const toIJ = ([x, z]) => [(x - x0) / CELL, (z - z0) / CELL];
  const rim = resample([...sil, sil[0]].map(toIJ), 160).map(([i, j]) => S(i, j, H));
  const cut = resample(path.map(toIJ), 352).map(([i, j]) => S(i, j, floorH));
  const trace = [...rim, ...cut].map(([a, b]) => [Math.round(a), Math.round(b)]);

  return {e, body, veil, accent, trace, floorH, NI, NJ, backdrop};
}
