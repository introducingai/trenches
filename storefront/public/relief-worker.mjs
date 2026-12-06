// field/web/edition-pigments.mjs
var pigments = Object.freeze([
  {
    id: "acid-press",
    name: "Acid Press",
    origin: "Paste room",
    story: "Flybills went into the paste bath by the armful. Sulfur yellow floated to the top, and each torn magenta sheet left a line in the cut.",
    surface: "#DAFF18",
    seam: "#FF278F",
    edge: "#28DBDE",
    floor: "#5A217B",
    ink: "#1A1027"
  },
  {
    id: "ultraviolet",
    name: "Ultraviolet",
    origin: "Exposure room",
    story: "Abandoned stencil screens kept exposing after the lamps went out. Violet settled on the raised faces and cyan collected along their cut edges.",
    surface: "#B957FF",
    seam: "#1FEBED",
    edge: "#FF4EA5",
    floor: "#243C84",
    ink: "#13122F"
  },
  {
    id: "solar-ink",
    name: "Solar Ink",
    origin: "Drying roof",
    story: "Editions dried in stacks beneath a second sun. Orange varnish hardened on the exposed sheets and pink ink stayed wet between them.",
    surface: "#FF931C",
    seam: "#FF319A",
    edge: "#F5FF60",
    floor: "#69317F",
    ink: "#21102C"
  }
].map(Object.freeze));
function pigmentForEdition(id) {
  if (!Number.isInteger(id) || id < 1 || id > 4e3) throw RangeError("Choose an edition from 1 to 4000.");
  const index = ((id - 1) * 1327 + 1) % 4e3;
  return pigments[index % pigments.length];
}

// field/web/kenan-study.mjs
var kenanSource = {
  publication: "Bradley J. Parker, Andrew Creekmore and Lynn Swartz Dodd, UTARP: A Preliminary Synthesis of the Cultural History of Kenan Tepe (2004)",
  figure: "Figure 2, printed p. 567, August 2001 plan",
  dimensions: "2001 season summary, printed p. 582",
  figureUrl: "https://collections.lib.utah.edu/dl_files/06/44/06448a84a351a883b7585afee376959f7806ee67.pdf#page=21",
  dimensionUrl: "https://collections.lib.utah.edu/dl_files/06/44/06448a84a351a883b7585afee376959f7806ee67.pdf#page=36",
  projectUrl: "https://opencontext.org/projects/3de4cd9c-259e-4c14-9b03-8b10454ba66e",
  reading: "Trench centers are estimates read from the printed plan. Unit side lengths come from the field report. Simplified rectangular outlines, connecting routes, floors, wall depths and chambers are studio decisions.",
  reuse: "The Open Context project record credits Bradley Parker and lists CC BY 4.0. The cited PDF has a separate publisher. This module contains independently recorded measurements and factual descriptions, with links to the originals. No map image or traced contour artwork is included."
};
var kenanUnits = {
  C1: { x: 0.046, z: 0.302, sizeM: [5, 5] },
  C2: { x: 0.058, z: 0.37, sizeM: [5, 5] },
  C3: { x: 0.066, z: 0.394, sizeM: [10, 10] },
  C4: { x: 0.07, z: 0.312, sizeM: [10, 10] },
  D4: { x: 0.35, z: 0.396, sizeM: [5, 10] },
  D5: { x: 0.366, z: 0.382, sizeM: [5, 10] },
  F1: { x: 0.844, z: 0.128, sizeM: [5, 5] },
  F2: { x: 0.88, z: 0.066, sizeM: [5, 5] },
  F4: { x: 0.854, z: 0.148, sizeM: [4, 5] },
  F7: { x: 0.854, z: 0.056, sizeM: [10, 10] },
  F8: { x: 0.88, z: 0.09, sizeM: [5, 10] },
  F10: { x: 0.702, z: 0.068, sizeM: [1, 1] }
};
var kenanGroups = [
  { id: "area-c", label: "Area C, main mound", units: ["C1", "C4", "C2", "C3"] },
  { id: "area-f", label: "Area F, lower settlement", units: ["F7", "F2", "F8", "F1", "F4"] },
  { id: "western-sounding", label: "F10 and the Area F cluster", units: ["F10", "F7", "F2", "F8"] },
  { id: "mound-transect", label: "Areas C and D, main mound", units: ["C1", "C3", "D4", "D5"] }
];

// field/web/source.mjs
var crop = Object.freeze({ x: 5018, y: 8940, width: 540, height: 365 });
var pixels = [
  [12, 351],
  [20, 343],
  [20, 334],
  [26, 331],
  [30, 341],
  [37, 338],
  [36, 329],
  [43, 327],
  [46, 334],
  [52, 333],
  [54, 324],
  [61, 324],
  [65, 331],
  [68, 325],
  [77, 328],
  [82, 317],
  [88, 312],
  [85, 307],
  [93, 308],
  [96, 303],
  [103, 307],
  [109, 305],
  [110, 301],
  [120, 306],
  [127, 305],
  [131, 311],
  [136, 307],
  [141, 307],
  [144, 299],
  [149, 297],
  [152, 289],
  [158, 290],
  [161, 296],
  [166, 289],
  [174, 292],
  [179, 283],
  [181, 275],
  [188, 274],
  [185, 269],
  [194, 266],
  [189, 260],
  [184, 257],
  [184, 246],
  [175, 248],
  [174, 236],
  [165, 236],
  [163, 225],
  [154, 227],
  [151, 218],
  [146, 221],
  [141, 209],
  [133, 212],
  [128, 205],
  [119, 208],
  [114, 198],
  [107, 203],
  [102, 193],
  [92, 199],
  [86, 191],
  [81, 194],
  [75, 186],
  [66, 192],
  [62, 183],
  [57, 187],
  [51, 177],
  [44, 175],
  [48, 167],
  [46, 161],
  [53, 162],
  [54, 151],
  [60, 151],
  [63, 140],
  [68, 139],
  [69, 129],
  [75, 129],
  [76, 117],
  [83, 115],
  [82, 107],
  [88, 106],
  [88, 98],
  [95, 97],
  [93, 91],
  [100, 88],
  [100, 79],
  [105, 76],
  [104, 66],
  [109, 64],
  [109, 53],
  [114, 51],
  [113, 42],
  [117, 37],
  [116, 27],
  [120, 24],
  [120, 16],
  [126, 14],
  [129, 21],
  [136, 19],
  [140, 26],
  [148, 21],
  [152, 30],
  [159, 27],
  [161, 34],
  [168, 30],
  [173, 37],
  [177, 35],
  [182, 42],
  [188, 37],
  [194, 45],
  [199, 42],
  [203, 50],
  [209, 45],
  [215, 54],
  [221, 49],
  [227, 58],
  [232, 54],
  [237, 60],
  [243, 57],
  [246, 64],
  [252, 59],
  [260, 63],
  [264, 77],
  [269, 74],
  [271, 86],
  [278, 86],
  [280, 97],
  [286, 96],
  [291, 105],
  [298, 101],
  [302, 110],
  [310, 105],
  [315, 113],
  [323, 108],
  [329, 117],
  [336, 112],
  [341, 120],
  [347, 117],
  [354, 124],
  [361, 120],
  [367, 127],
  [374, 125],
  [381, 133],
  [387, 131],
  [391, 138],
  [400, 135],
  [404, 142],
  [411, 142],
  [415, 134],
  [423, 137],
  [426, 130],
  [434, 133],
  [437, 125],
  [445, 127],
  [448, 117],
  [455, 120],
  [458, 111],
  [466, 113],
  [466, 105],
  [474, 107],
  [477, 101],
  [485, 103],
  [491, 98],
  [498, 101],
  [504, 96],
  [506, 84],
  [513, 89],
  [516, 82],
  [524, 87],
  [526, 81]
];
var sourceTrace = Object.freeze({
  shortTitle: "Dun-sur-Meuse",
  date: "6 Oct 1918",
  accession: "NARA 7369132",
  catalogueUrl: "https://catalog.archives.gov/id/7369132",
  scanUrl: "https://commons.wikimedia.org/wiki/File:Dun-Sur_Meuse_Trench_Map_-_NARA_-_7369132_(page_1).jpg",
  crop,
  scanWidth: 8736,
  scanHeight: 10738,
  points: Object.freeze(pixels.map(([x, y]) => Object.freeze([x / crop.width, y / crop.height])))
});

// field/web/edition.mjs
var cast = [
  { slot: "graft", name: "Vandal", tool: "Printer", image: "/characters-v1.jpg" },
  { slot: "lobo", name: "Splicer", tool: "Splice jig", image: "/splicer.svg" },
  { slot: "avo", name: "Billposter", tool: "Paste brush", image: "/billposter.svg" },
  { slot: "console", name: "Captionist", tool: "Type case", image: "/characters-c2.jpg" }
];
var beds = [
  ["Chalk", [0.84, 0.78, 0.66]],
  ["Ironstone", [0.7, 0.49, 0.37]],
  ["Grey marl", [0.62, 0.65, 0.62]],
  ["Ochre shale", [0.78, 0.65, 0.43]]
];
var studies = [
  {
    form: "Folded traverse",
    site: "Dun-sur-Meuse",
    kind: "Military cartography",
    url: sourceTrace.catalogueUrl,
    observation: "A hand-traced crop of the 6 October 1918 map preserves the repeated serrations of the marked line.",
    translation: "An edition selects a span of the traced line, then scales, turns and reflects it across a stone slab."
  },
  {
    form: "Sounding court",
    site: "Kenan Tepe",
    kind: "Excavation method",
    url: kenanSource.figureUrl,
    observation: "The 2001 plan locates the units selected in this edition.",
    translation: "Relative center spacing and unit proportions survive a uniform fit, turns and reflections. The paths between units, room magnification and depth belong to the studio."
  },
  {
    form: "Returned enclosure",
    site: "The Greater Cursus, Durrington",
    kind: "Excavated monument",
    url: "https://historicengland.org.uk/research/results/reports/103-2011",
    observation: "Excavations at the west end found a stronger terminal ditch and a sharper south-west corner than the surface suggested.",
    translation: "Two long strokes meet a wider, square-ended return around a raised interior. The proportions are compressed; some editions include transverse section windows."
  },
  {
    form: "Evaluation comb",
    site: "Bursledon, Hampshire",
    kind: "Excavation method",
    url: "https://archaeologydataservice.ac.uk/library/browse/issue.xhtml?recordId=1223548&recordType=GreyLitSeries",
    observation: "The evaluation sampled 4% of the area with 30 trial trenches measuring 30 \xD7 1.8 m.",
    translation: "Repeated narrow slots cut across a low sampling slab; their count, orientation and connecting aisle are composed."
  }
];
var point = ([x, z]) => ({ x: +x.toFixed(5), z: +z.toFixed(5) });
var alternateShapeSeeds = /* @__PURE__ */ new Map([
  [671, 4767],
  [699, 4795],
  [1252, 5348],
  [1534, 5630],
  [1690, 5786],
  [1908, 6004],
  [1986, 6082],
  [2004, 6100],
  [2444, 6540],
  [2911, 7007],
  [2916, 7012],
  [2947, 7043],
  [3031, 7127],
  [3091, 7187],
  [3216, 7312],
  [3228, 7324],
  [3415, 7511],
  [3482, 7578],
  [3504, 7600],
  [3540, 7636],
  [3541, 7637],
  [3590, 7686],
  [3619, 7715],
  [3686, 11878],
  [3689, 7785],
  [3710, 7806],
  [3734, 7830],
  [3763, 7859],
  [3890, 7986],
  [3967, 8063]
]);
var foundingShapeSeeds = /* @__PURE__ */ new Map([
  [298, 4084],
  [416, 11487],
  [524, 10811],
  [958, 9929],
  [960, 11751],
  [1307, 5910],
  [1348, 6112],
  [1357, 14311],
  [1505, 12926],
  [1518, 12386],
  [1522, 16030],
  [1561, 14410],
  [1666, 11001],
  [1726, 4777],
  [1775, 11236],
  [2007, 12077],
  [2144, 13054],
  [2228, 15280],
  [2273, 6743],
  [2447, 4278],
  [2455, 11566],
  [2530, 5593],
  [2547, 8697],
  [2551, 12341],
  [2585, 7197],
  [2587, 7988],
  [2789, 6265],
  [2801, 4814],
  [2902, 10144],
  [2928, 9064],
  [3024, 9839],
  [3091, 8961],
  [3103, 7510],
  [3127, 4608],
  [3139, 15540],
  [3146, 9534],
  [3199, 10347],
  [3206, 14662],
  [3230, 12791],
  [3305, 6818],
  [3392, 10746],
  [3415, 6933],
  [3420, 11488],
  [3474, 11150],
  [3480, 4233],
  [3487, 10610],
  [3631, 6612],
  [3653, 13240],
  [3658, 5412],
  [3679, 12160],
  [3715, 8838],
  [3737, 15466],
  [3783, 7840],
  [3816, 14168],
  [3823, 7131],
  [3850, 6962]
]);
var currentCatalogueVersion = 3;
function stream(id, salt) {
  let state = (id ^ salt) >>> 0;
  return () => {
    state = state + 2654435769 >>> 0;
    let value = Math.imul(state ^ state >>> 16, 569420461);
    value = Math.imul(value ^ value >>> 15, 1935289751);
    return ((value ^ value >>> 15) >>> 0) / 4294967296;
  };
}
function routeThrough(vertices) {
  const route = vertices.filter(([x, z], i) => !i || Math.hypot(x - vertices[i - 1][0], z - vertices[i - 1][1]) > 1e-5);
  const stops = [0];
  for (let i = 1; i < route.length; i++) stops.push(stops[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]));
  let j = 1;
  return sourceTrace.points.map((_, i) => {
    const s = stops.at(-1) * i / (sourceTrace.points.length - 1);
    while (j < stops.length - 1 && s > stops[j]) j++;
    const f = (s - stops[j - 1]) / (stops[j] - stops[j - 1]), a = route[j - 1], b = route[j];
    return point([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]);
  });
}
function slab(halfX, halfZ, chip) {
  return [
    [-halfX, -halfZ + chip],
    [-halfX + chip * 0.76, -halfZ],
    [halfX - chip, -halfZ],
    [halfX, -halfZ + chip * 0.67],
    [halfX, halfZ - chip * 0.85],
    [halfX - chip * 0.66, halfZ],
    [-halfX + chip * 1.4, halfZ],
    [-halfX, halfZ - chip * 0.75]
  ];
}
function traverse(random) {
  const count = 62 + Math.floor(random() * 107);
  const start = Math.floor(random() * (sourceTrace.points.length - count + 1));
  const slice = sourceTrace.points.slice(start, start + count);
  const angle = (random() - 0.5) * Math.PI;
  const cs = Math.cos(angle), sn = Math.sin(angle);
  const trace = slice.map(([u, v]) => [540 * u * cs - 365 * v * sn, 540 * u * sn + 365 * v * cs]);
  const xs = trace.map((p) => p[0]), zs = trace.map((p) => p[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
  const scale = Math.min((4 + random() * 1.6) / (right - left), (2.65 + random() * 0.95) / (bottom - top));
  const ox = (random() - 0.5) * 0.35, oz = (random() - 0.5) * 0.28;
  const route = trace.map(([x, z]) => [(x - (left + right) / 2) * scale + ox, (z - (top + bottom) / 2) * scale + oz]);
  return {
    route,
    silhouette: slab(3.08, 2.16, 0.24 + random() * 0.48),
    windows: [],
    slots: [],
    relief: 0.68 + random() * 0.43,
    sourceSelection: { firstVertex: start, lastVertex: start + count - 1, traceVertexCount: sourceTrace.points.length }
  };
}
function soundingCourt(random) {
  const group = kenanGroups[Math.floor(random() * kenanGroups.length)];
  const turn = random() < 0.5;
  const entries = group.units.map((label) => {
    const unit3 = kenanUnits[label];
    return { label, center: turn ? [unit3.z, -unit3.x] : [unit3.x, unit3.z], sizeM: unit3.sizeM };
  });
  const xs = entries.map((e) => e.center[0]), zs = entries.map((e) => e.center[1]);
  const left = Math.min(...xs), right = Math.max(...xs), top = Math.min(...zs), bottom = Math.max(...zs);
  let scale = Math.min((3.25 + 1.55 * random()) / (right - left), (1.9 + 0.85 * random()) / (bottom - top));
  const xShift = (random() - 0.5) * 0.6, zShift = (random() - 0.5) * 0.45;
  const magnification = 0.076 + random() * 0.042;
  for (const { center, sizeM } of entries) {
    const offsets = [center[0] - (right + left) / 2, center[1] - (top + bottom) / 2];
    const bounds = [2.58, 1.58], shifts = [xShift, zShift];
    for (const [axis, offset] of offsets.entries()) {
      if (Math.abs(offset) < 1e-9) continue;
      const halfSize = sizeM[turn ? 1 - axis : axis] * magnification / 2;
      scale = Math.min(scale, (bounds[axis] - Math.sign(offset) * shifts[axis] - halfSize) / Math.abs(offset));
    }
  }
  const windows = entries.map(({ label, center, sizeM }) => ({
    x: (center[0] - (right + left) / 2) * scale + xShift,
    z: (center[1] - (top + bottom) / 2) * scale + zShift,
    w: sizeM[turn ? 1 : 0] * magnification,
    h: sizeM[turn ? 0 : 1] * magnification,
    sourceUnit: label
  }));
  const silhouette = [
    [-3.12, -1.53],
    [-2.62, -1.53],
    [-2.62, -2.14],
    [0.4, -2.14],
    [0.4, -1.95],
    [2.95, -1.95],
    [2.95, 1.62],
    [2.21, 1.62],
    [2.21, 2.12],
    [-2.93, 2.12],
    [-2.93, 1.52],
    [-3.12, 1.52]
  ];
  const ordered = random() < 0.5 ? [...windows].reverse() : windows;
  const first = ordered[0], last = ordered.at(-1);
  const portal = (room) => {
    const face = Math.floor(random() * 4);
    const drift = (random() - 0.5) * 1.45;
    if (face < 2) return [face === 0 ? -2.77 : 2.77, Math.max(-1.32, Math.min(1.32, room.z + drift))];
    return [Math.max(-2.04, Math.min(2.04, room.x + drift)), face === 2 ? -1.83 : 1.79];
  };
  const route = [portal(first), [first.x, first.z]];
  for (let i = 1; i < ordered.length; i++) {
    const prev = ordered[i - 1], next = ordered[i];
    if (random() < 0.5) route.push([prev.x, next.z]);
    else route.push([next.x, prev.z]);
    route.push([next.x, next.z]);
  }
  route.push(portal(last));
  return {
    route,
    silhouette,
    windows,
    slots: [],
    relief: 0.67 + random() * 0.47,
    sourceSelection: {
      id: group.id,
      label: group.label,
      units: group.units,
      figure: kenanSource.figure,
      citation: kenanSource.publication,
      dimensionsUrl: kenanSource.dimensionUrl,
      reading: kenanSource.reading,
      unitRecords: group.units.map((label) => ({ label, ...kenanUnits[label] }))
    }
  };
}
function enclosure(random, width) {
  const L = 2.59 + 0.56 * random(), H = 1.13 + random() * 0.93;
  const terminal = -L + 0.47 + random() * 1.18, n = -H + 0.25 + random() * 0.58, s = H - 0.25 - random() * 0.55;
  const firstEnd = L - 0.36 - random() * 1.06, lastEnd = L - 0.36 - random() * 1.15;
  const offset = (random() - 0.5) * 0.92;
  const upper = [terminal, n], lower = [terminal + offset, s];
  const topEnd = [firstEnd, n + (random() - 0.5) * 0.49], bottomEnd = [lastEnd, s + (random() - 0.5) * 0.49];
  const sectionCount = Math.floor(random() * 4), windows = [];
  for (let i = 0; i < sectionCount; i++) {
    const f = 0.15 + 0.64 * (i + random() * 0.35) / Math.max(1, sectionCount - 1 + 0.35);
    const a = i % 2 ? lower : upper, b = i % 2 ? bottomEnd : topEnd;
    windows.push({ x: a[0] + f * (b[0] - a[0]), z: a[1] + f * (b[1] - a[1]), w: 0.23 + random() * 0.29, h: 0.67 + random() * 0.58 });
  }
  const route = [topEnd, upper, lower, bottomEnd];
  return {
    route: random() < 0.5 ? route : route.reverse(),
    silhouette: slab(L, H, 0.16 + random() * 0.31),
    windows,
    slots: [{ a: upper, b: lower, r: width + 0.07 + random() * 0.17 }],
    relief: 0.54 + random() * 0.36
  };
}
function evaluation(random) {
  const n = 3 + Math.floor(random() * 5);
  const staggered = random() < 0.5, startZ = staggered ? (random() - 0.5) * 1.1 : -1.5 + random() * 0.53;
  const endZ = startZ + (random() - 0.5) * 0.85;
  const left = -2.68 + random() * 0.39, right = 2.68 - random() * 0.39, slots = [];
  for (let i = 0; i < n; i++) {
    const f = (i + 0.25 + random() * 0.45) / n;
    const x = left + f * (right - left), z = startZ + f * (endZ - startZ);
    const tip = staggered && i % 2 === 0 ? -1.85 + random() * 0.49 : 1.83 - random() * 0.62;
    slots.push({ a: [x, z], b: [x + (random() - 0.5) * 0.64, tip], r: 0.09 + random() * 0.075 });
  }
  const first = slots[0], last = slots.at(-1);
  const route = [random() < 0.55 ? first.b : [-3.03, startZ], first.a, last.a, random() < 0.55 ? last.b : [3.03, endZ]];
  return { route, silhouette: slab(3.12, 2.17, 0.29 + random() * 0.43), slots, windows: [], relief: 0.55 + random() * 0.32 };
}
function edition(id, catalogueVersion = currentCatalogueVersion) {
  if (!Number.isInteger(id) || id < 1 || id > 4e3) throw RangeError("Choose an edition from 1 to 4000.");
  const oldSeed = alternateShapeSeeds.get(id) ?? id;
  if (catalogueVersion === 1) return generateEdition(id, oldSeed);
  if (catalogueVersion !== 2 && catalogueVersion !== currentCatalogueVersion) throw RangeError("Unknown edition catalogue version.");
  return {
    ...generateEdition(id, foundingShapeSeeds.get(id) ?? oldSeed),
    catalogueVersion,
    ...catalogueVersion === 3 ? { pigment: pigmentForEdition(id) } : {}
  };
}
function generateEdition(id, shapeSeed) {
  const code = ((id - 1) * 2389 + 1637) % 4096, family = code >> 10;
  const random = stream(shapeSeed, 2135587861), surface = stream(id, 1277815927), fitting = stream(id, 602020405);
  const width = 0.172 + surface() * 0.148, depth = 0.16 + surface() * 0.26;
  const plan = [traverse, soundingCourt, enclosure, evaluation][family](random, width);
  const sx = random() < 0.5 ? -1 : 1, sz = random() < 0.5 ? -1 : 1, flip = ([x, z]) => [x * sx, z * sz];
  const [stone, color] = beds[Math.floor(surface() * beds.length)];
  const resident = cast[(id - 1) % 4], evidence = { ...studies[family] };
  if (family === 1) {
    evidence.observation = plan.sourceSelection.label + " \xB7 " + plan.sourceSelection.units.join(", ") + ". Unit centers follow figure 2 (2001 season); excavation dimensions come from p. 582.";
  }
  if (family === 0) {
    evidence.translation = "Vertices " + plan.sourceSelection.firstVertex + "\u2013" + plan.sourceSelection.lastVertex + " from the 168-point transcription supply this edition\u2019s walk. The sculptor turns, reflects and scales the crop.";
  }
  return {
    id,
    shapeSeed,
    code,
    family,
    form: evidence.form,
    evidence,
    sourceSelection: plan.sourceSelection,
    path: routeThrough(plan.route.map(flip)),
    silhouette: plan.silhouette.map(flip),
    windows: plan.windows.map((r) => ({ ...r, x: r.x * sx, z: r.z * sz })),
    slots: plan.slots.map((s) => ({ ...s, a: flip(s.a), b: flip(s.b) })),
    relief: plan.relief,
    resident,
    stone,
    color,
    width,
    depth,
    bends: Array.from({ length: 4 }, () => Math.floor(fitting() * 8)),
    module: ["Inking table", "Film rack", "Drying rack", "Type case"][(id - 1) % 4],
    pieces: 2 + Math.floor(fitting() * 5)
  };
}

// field/web/wall-mount.mjs
var wallMount = Object.freeze({
  stationId: "graft",
  along: -0.133,
  height: 0.457,
  depth: 0.374,
  width: 0.292,
  boardHeight: 0.239,
  thickness: 0.014,
  margin: 9e-3
});
function installWallBoard(writer, station, reach, stationId = wallMount.stationId) {
  const m = wallMount;
  if (station.id !== stationId) return;
  const bottom = station.y + m.height - m.boardHeight / 2;
  for (const side of [-1, 1]) {
    writer.slabBox(
      station,
      m.along + side * m.width * 0.31,
      reach + m.depth + 0.045,
      bottom + 0.011,
      0.022,
      0.09,
      m.boardHeight - 0.023,
      [0.27, 0.2, 0.15],
      3
    );
  }
  writer.slabBox(station, m.along, reach + m.depth, bottom, m.width, m.thickness, m.boardHeight, [0.39, 0.31, 0.23], 3);
  for (const side of [-1, 1]) {
    writer.slabBox(
      station,
      m.along + side * (m.width / 2 - 45e-4),
      reach + m.depth - m.thickness / 2,
      bottom + m.boardHeight / 2 - 6e-3,
      5e-3,
      4e-3,
      0.012,
      [0.69, 0.55, 0.32],
      5
    );
  }
}

// field/web/resident-sculpt.mjs
function fitStudio(w, s, e) {
  const reach = (s.wallX - s.x) * s.nx + (s.wallZ - s.z) * s.nz;
  const foot = s.y;
  const pos = (u, y, d2) => [s.x + s.tx * u + s.nx * d2, foot + y, s.z + s.tz * u + s.nz * d2];
  const cloth = e.color, ink = [0.245, 0.227, 0.19], brass = [0.58, 0.42, 0.24], flesh = [0.64, 0.5, 0.37], paper = [0.86, 0.78, 0.62], rust = [0.67, 0.285, 0.145];
  const box = (u, y, d2, width, height, depth, color, material = 3) => w.slabBox(s, u, d2, foot + y, width, depth, height, color, material);
  function ringBody(u, d2, rings, color) {
    for (let j = 1; j < rings.length; j++) {
      const vertex = (r, i) => {
        const a = 2 * Math.PI * i / 12;
        return pos(u + r[1] * Math.cos(a), r[0], d2 + r[2] * Math.sin(a));
      };
      for (let i = 0; i < 12; i++) {
        const face = [vertex(rings[j - 1], i), vertex(rings[j], i), vertex(rings[j], i + 1), vertex(rings[j - 1], i + 1)];
        if (s.tx * s.nz - s.tz * s.nx < 0) face.reverse();
        w.quad(...face, color, 3);
      }
    }
  }
  const d = reach + 0.05;
  for (const sign of [-1, 1]) {
    box(sign * 0.043, 0.012, d - 0.027, 0.061, 0.036, 0.094, ink);
    ringBody(sign * 0.043, d, [[0.039, 0.025, 0.029], [0.13, 0.03, 0.031], [0.157, 0.04, 0.041]], ink);
    ringBody(sign * 0.091, d - 0.019, [[0.198, 0.015, 0.018], [0.219, 0.023, 0.026], [0.272, 0.028, 0.032], [0.293, 0.018, 0.018]], cloth);
  }
  ringBody(0, d, [[0.13, 0.09, 0.052], [0.17, 0.096, 0.056], [0.23, 0.071, 0.049], [0.285, 0.094, 0.048], [0.304, 0.055, 0.037]], cloth);
  ringBody(0, d, [[0.302, 0.026, 0.029], [0.317, 0.036, 0.033], [0.341, 0.044, 0.045], [0.372, 0.046, 0.046], [0.393, 0.031, 0.033], [0.398, 2e-3, 2e-3]], flesh);
  box(0, 0.343, d - 0.043, 0.018, 0.015, 0.018, flesh);
  if (s.id === "avo") {
    ringBody(0, d, [[0.378, 0.087, 0.075], [0.386, 0.086, 0.074], [0.419, 0.051, 0.048], [0.423, 0.037, 0.037], [0.425, 1e-3, 1e-3]], paper);
    for (let i = 0; i < 3 + e.bends[1] % 4; i++) box(-0.025 + i * 6e-3, 0.166 + i * 8e-3, d + 0.055 + i * 5e-3, 0.133, 0.137, 9e-3, i % 2 ? paper : brass);
    box(0.092, 0.217, d - 0.03, 0.013, 0.119, 0.014, brass);
    box(0.092, 0.325, d - 0.03, 0.05, 0.036, 0.021, paper);
  } else if (s.id === "lobo") {
    for (const sign of [-1, 1]) {
      const x = sign * 0.087, y = 0.278;
      for (let i = 0; i < 12; i++) {
        const a = i * Math.PI / 6, b = (i + 1) * Math.PI / 6;
        const edge = (r, t) => pos(x + r * Math.cos(t), y + r * Math.sin(t), d - 0.049);
        w.quad(edge(0.042, a), edge(0.042, b), edge(0.031, b), edge(0.031, a), brass, 5);
        if (i % 3 === 0) w.tri(edge(0.032, a), edge(0.032, b), edge(4e-3, a), brass, 5);
      }
    }
    box(0.079, 0.207, d - 0.03, 0.093, 0.019, 0.045, ink);
  } else if (s.id === "graft") {
    ringBody(0.094, d - 0.03, [[0.201, 0.021, 0.022], [0.228, 0.027, 0.027], [0.241, 0.016, 0.017]], rust);
    box(0.097, 0.23, d - 0.035, 0.013, 0.104, 0.013, brass);
    box(0.097, 0.327, d - 0.035, 0.043, 0.036, 0.02, paper);
  } else {
    box(0.07, 0.207, d - 0.035, 0.115, 0.022, 0.088, ink);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 5; i++) box(0.031 + i * 0.017, 0.23, d - 0.065 + j * 0.018, 0.012, 5e-3, 0.012, paper);
    box(0, 0.357, d - 0.043, 0.089, 0.013, 0.015, ink);
  }
  const side = reach + 0.18;
  for (let i = 0; i < e.pieces; i++) {
    const u = -0.216 + i * (0.4 / Math.max(1, e.pieces - 1));
    if (e.module === "Type case") box(u, 0.199, side, 0.035, 0.023 + i * 5e-3, 0.091, brass);
    if (e.module === "Drying rack") {
      box(u, 0.194, side, 0.012, 0.121, 0.012, ink);
      box(u + 0.012, 0.235, side, 0.043, 0.072, 8e-3, paper);
    }
    if (e.module === "Film rack") {
      ringBody(u, side, [[0.198, 0.019, 0.02], [0.207, 0.025, 0.024], [0.252, 0.015, 0.016], [0.259, 0.025, 0.024]], brass);
    }
    if (e.module === "Inking table") {
      box(u, 0.193, side, 0.043, 0.014, 0.082, ink);
      box(u, 0.211, side, 0.022, 0.029, 0.029, i % 2 ? rust : brass);
    }
  }
}

// field/web/relief-geometry.mjs
function buildRelief(edition2 = null) {
  const HALF_X = 3.2;
  const HALF_Z = 2.3;
  const BOTTOM = -0.9;
  const CUT_WIDTH = edition2?.width ?? 0.256;
  const STRATA = [0, 0.085, 0.16, 0.24, 0.28, 0.36, 0.45, 0.5, 0.6, 0.635, 0.655, 0.69, 0.735, 0.83, 0.89, 0.94, 0.976, 1];
  const palette = edition2 ? edition2.pigment : pigmentForEdition(3);
  const rgb = (hex) => [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const ROCK = palette ? rgb(palette.seam) : [0.75, 0.663, 0.557];
  const CROWN = palette ? rgb(palette.surface) : edition2?.color ?? [0.843, 0.775, 0.675];
  const SEDIMENT = palette ? rgb(palette.floor) : [0.335, 0.288, 0.234];
  const EDGE = palette ? rgb(palette.edge) : ROCK;
  const INK = palette ? rgb(palette.ink) : [0.48, 0.409, 0.337];
  const TIMBER = palette ? SEDIMENT : [0.292, 0.237, 0.181];
  const IRON = palette ? EDGE : [0.245, 0.203, 0.159];
  function bedColor(t) {
    if (!palette) return ROCK;
    if (t < 0.24) return SEDIMENT;
    if (t < 0.36) return EDGE;
    if (t < 0.45) return INK;
    if (t < 0.735) return ROCK;
    return t < 0.83 ? EDGE : CROWN;
  }
  const clamp2 = (x, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => {
    const t = clamp2((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const fraction = (x) => x - Math.floor(x);
  function hash(i, j, seed = 0) {
    let h = Math.imul(i, 1597334677) ^ Math.imul(j, 3812015801) ^ Math.imul(seed, 958689323);
    h = Math.imul(h ^ h >>> 16, 2246822507);
    h = Math.imul(h ^ h >>> 13, 3266489909);
    return ((h ^ h >>> 16) >>> 0) / 4294967296;
  }
  function noise(x, z, seed = 0) {
    const ix = Math.floor(x), iz = Math.floor(z);
    const fx = fraction(x), fz = fraction(z);
    const tx = fx * fx * (3 - 2 * fx), tz = fz * fz * (3 - 2 * fz);
    return lerp(
      lerp(hash(ix, iz, seed), hash(ix + 1, iz, seed), tx),
      lerp(hash(ix, iz + 1, seed), hash(ix + 1, iz + 1, seed), tx),
      tz
    );
  }
  function random(seed) {
    let s = seed >>> 0;
    return () => {
      s = Math.imul(s, 1664525) + 1013904223 >>> 0;
      return s / 4294967296;
    };
  }
  const pigment = (rgb2, n) => [rgb2[0] * n, rgb2[1] * n, rgb2[2] * n];
  function topY(x, z) {
    const fold = 0.062 * Math.abs(x * 0.36 - z * 0.58 + 0.21);
    return (edition2?.relief ?? 0.867) + fold + 0.036 * (noise(x * 0.79, z * 0.79, 3) - 0.5) + 0.026 * (noise(x * 2.5, z * 2.5, 67) - 0.5) + 0.014 * (noise(x * 6, z * 6, 6) - 0.5) + 0.014 * (noise(x * 12.7, z * 12.7, 9) - 0.5) + 0.017 * z;
  }
  function earthY(x, z) {
    return -(edition2?.depth ?? 0.255) + 0.046 * (noise(x * 2.1, z * 2.1, 28) - 0.5) + 0.018 * (noise(x * 8, z * 8, 16) - 0.5);
  }
  function perimeter(x, z) {
    if (edition2?.silhouette) {
      let inside = false, nearest = Infinity;
      const outline = edition2.silhouette;
      for (let i = 0, j = outline.length - 1; i < outline.length; j = i++) {
        const [ax, az] = outline[j], [bx, bz] = outline[i], dx = bx - ax, dz = bz - az;
        const t = clamp2(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz));
        nearest = Math.min(nearest, (x - ax - t * dx) ** 2 + (z - az - t * dz) ** 2);
        if (az > z !== bz > z && x < (bx - ax) * (z - az) / (bz - az) + ax) inside = !inside;
      }
      return (inside ? 1 : -1) * Math.sqrt(nearest) + 0.036 * (noise(4 * x, 4 * z, 12) - 0.5);
    }
    const radius = 0.22;
    const qx = Math.abs(x + 0.034 * Math.sin(z * 1.8)) - HALF_X + radius;
    const qz = Math.abs(z + 0.028 * Math.sin(x * 1.7 + 0.2)) - HALF_Z + radius;
    const shape = Math.hypot(Math.max(0, qx), Math.max(0, qz)) + Math.min(Math.max(qx, qz), 0) - radius;
    const broad = Math.min(-shape, 3.97 - 0.74 * x - 0.8 * z, 4.06 + 0.74 * x - 0.74 * z, 3.78 + 0.79 * x + 0.82 * z);
    return broad + 0.115 * (noise(4 * x, 4 * z, 12) - 0.5) + 0.047 * (noise(11 * x, 11 * z, 33) - 0.5) + 0.06 * (noise(x, z, 20) - 0.5);
  }
  const trace = edition2?.path ?? sourceTrace.points.map(([u, v]) => ({ x: (u - 0.5) * 6.38, z: (v - 0.5) * 4.36 }));
  const carvedTrace = edition2 ? trace : [{ x: trace[0].x - 0.27, z: trace[0].z + 0.32 }, ...trace, { x: trace.at(-1).x + 0.45, z: trace.at(-1).z - 0.07 }];
  const segments = carvedTrace.slice(1).map((b, i) => {
    const a = carvedTrace[i], dx = b.x - a.x, dz = b.z - a.z;
    return { x: a.x, z: a.z, dx, dz, inv: 1 / (dx * dx + dz * dz) };
  });
  const buckets = /* @__PURE__ */ new Map();
  const bucketKey = (ix, iz) => ix + 32 * iz;
  for (const seg of segments) {
    const margin = 0.52;
    const x1 = Math.floor((Math.min(seg.x, seg.x + seg.dx) - margin) * 2), x2 = Math.floor((Math.max(seg.x, seg.x + seg.dx) + margin) * 2);
    const z1 = Math.floor((Math.min(seg.z, seg.z + seg.dz) - margin) * 2), z2 = Math.floor((Math.max(seg.z, seg.z + seg.dz) + margin) * 2);
    for (let iz = z1; iz <= z2; iz++) for (let ix = x1; ix <= x2; ix++) {
      const key = bucketKey(ix, iz);
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(seg);
    }
  }
  function distanceToLine(x, z) {
    let nearest2 = 9;
    const local = buckets.get(bucketKey(Math.floor(x * 2), Math.floor(z * 2))) || [];
    for (const seg of local) {
      const px = x - seg.x, pz = z - seg.z;
      const t = clamp2((px * seg.dx + pz * seg.dz) * seg.inv);
      const rx = px - seg.dx * t, rz = pz - seg.dz * t;
      nearest2 = Math.min(nearest2, rx * rx + rz * rz);
    }
    return Math.sqrt(nearest2);
  }
  function cut(x, z) {
    let clearance = distanceToLine(x, z) - CUT_WIDTH;
    for (const r of edition2?.windows ?? []) {
      const dx = Math.abs(x - r.x) - r.w / 2, dz = Math.abs(z - r.z) - r.h / 2;
      clearance = Math.min(clearance, Math.hypot(Math.max(0, dx), Math.max(0, dz)) + Math.min(0, Math.max(dx, dz)));
    }
    for (const s of edition2?.slots ?? []) {
      const dx = s.b[0] - s.a[0], dz = s.b[1] - s.a[1];
      const t = clamp2(((x - s.a[0]) * dx + (z - s.a[1]) * dz) / (dx * dx + dz * dz));
      clearance = Math.min(clearance, Math.hypot(x - s.a[0] - t * dx, z - s.a[1] - t * dz) - s.r);
    }
    return clearance - 0.014 - 0.035 * (noise(x * 2.7, z * 2.7, 14) - 0.5) - 0.036 * (noise(x * 10, z * 10, 50) - 0.5);
  }
  function crownY(x, z) {
    const clearance = Math.min(perimeter(x, z), cut(x, z));
    const fault = noise(x * 2.5 + 0.4 * z, z * 2.7, 71);
    const chip = smooth(0.31, 0.82, fault);
    const bevel = 0.039 + 0.22 * chip;
    const heel = Math.max(0, 1 - Math.max(0, clearance) / bevel);
    const breakDepth = 0.048 + 0.18 * chip;
    return topY(x, z) - heel * (breakDepth + 0.036 * (noise(x * 7, z * 7, 55) - 0.5));
  }
  function gradient(fn, x, z) {
    const e = 0.014;
    const dx = fn(x + e, z) - fn(x - e, z), dz = fn(x, z + e) - fn(x, z - e);
    const length = Math.hypot(dx, dz) || 1;
    return [dx / length, dz / length];
  }
  function stationsOnLine() {
    const cast2 = [
      { id: "graft", i: 73, side: -1, band: 1 },
      { id: "lobo", i: 120, side: -1, band: 2 },
      { id: "avo", i: 29, side: 1, band: 0 },
      { id: "console", i: 153, side: 1, band: 3 }
    ];
    const landmarks = edition2 ? [...edition2.windows.map((r) => [r.x, r.z]), ...edition2.slots.map((s) => s.a)] : [];
    const placed = [];
    for (const { id, i, side, band } of cast2) {
      const start = edition2 ? Math.round(trace.length * (0.045 + 0.238 * band)) : i;
      const end = edition2 ? Math.round(trace.length * (0.208 + 0.238 * band)) : i;
      let best = null;
      for (let index = start; index <= end; index += 2) {
        const a = trace[index - 4], b = trace[index + 4], q = trace[index];
        let interest = 0;
        if (edition2) {
          const ux = q.x - a.x, uz = q.z - a.z, vx = b.x - q.x, vz = b.z - q.z;
          const cosine = (ux * vx + uz * vz) / Math.max(1e-9, Math.hypot(ux, uz) * Math.hypot(vx, vz));
          interest = 0.5 * clamp2(1 - cosine, 0, 1);
          for (const [x, z] of landmarks) interest = Math.max(interest, 0.39 * Math.exp(-Math.hypot(q.x - x, q.z - z) * 2));
        }
        const len = Math.hypot(b.x - a.x, b.z - a.z) || 1, tx = (b.x - a.x) / len, tz = (b.z - a.z) / len;
        for (const bank of edition2 ? [side, -side] : [side]) {
          const nx = -tz * bank, nz = tx * bank;
          let reach = 0.03;
          while (reach < 1.65 && cut(q.x + nx * reach, q.z + nz * reach) < 0) reach += 9e-3;
          const wallX = q.x + nx * reach, wallZ = q.z + nz * reach;
          const margin = perimeter(wallX + nx * 0.44, wallZ + nz * 0.44);
          let penalty = Math.max(0, -margin + 0.05) * 8 + Math.max(0, reach - 0.53) * 2 + (bank === side ? 0 : 0.07) - interest;
          if (edition2) {
            penalty += 4e-3 * Math.abs(index - (start + end) / 2);
            for (const s of placed) penalty += Math.max(0, 0.9 - Math.hypot(wallX - s.wallX, wallZ - s.wallZ)) * 8;
          }
          if (best && best.penalty <= penalty) continue;
          best = { penalty, station: { id, x: q.x, y: earthY(q.x, q.z), z: q.z, pathIndex: index, wallX, wallZ, nx, nz, tx, tz } };
        }
      }
      placed.push(best.station);
    }
    return placed;
  }
  function meshWriter() {
    const p = [], n = [], c = [], m = [];
    function tri(a, b, d, rgb2, material) {
      const ax = b[0] - a[0], ay = b[1] - a[1], az = b[2] - a[2];
      const bx = d[0] - a[0], by = d[1] - a[1], bz = d[2] - a[2];
      const nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
      const len = Math.hypot(nx, ny, nz);
      if (len < 1e-9) return;
      p.push(...a, ...b, ...d);
      const scale = palette ? 1 / Math.max(1, rgb2[0], rgb2[1], rgb2[2]) : 1;
      for (let i = 0; i < 3; i++) {
        n.push(nx / len, ny / len, nz / len);
        c.push(rgb2[0] * scale, rgb2[1] * scale, rgb2[2] * scale);
        m.push(material);
      }
    }
    function quad(a, b, d, e, rgb2, mat) {
      tri(a, b, d, rgb2, mat);
      tri(a, d, e, rgb2, mat);
    }
    function slabBox(s, along, depth, y, w, d, h, rgb2, mat) {
      const pt = (x, z, up) => [s.x + s.tx * x + s.nx * z, up, s.z + s.tz * x + s.nz * z];
      const ring = (yy) => [
        pt(along - w / 2, depth - d / 2, yy),
        pt(along + w / 2, depth - d / 2, yy),
        pt(along + w / 2, depth + d / 2, yy),
        pt(along - w / 2, depth + d / 2, yy)
      ];
      const l = ring(y), u = ring(y + h);
      if (s.tx * s.nz - s.tz * s.nx > 0) {
        l.reverse();
        u.reverse();
      }
      quad(...u, rgb2, mat);
      for (let i = 0; i < 4; i++) {
        const j = (i + 1) % 4;
        quad(l[i], l[j], u[j], u[i], rgb2, mat);
      }
    }
    function done() {
      return { positions: new Float32Array(p), normals: new Float32Array(n), colors: new Float32Array(c), materials: new Float32Array(m) };
    }
    return { tri, quad, slabBox, done };
  }
  function clip(poly, key, sign) {
    if (!poly.length) return [];
    const kept = [];
    let a = poly.at(-1);
    for (const b of poly) {
      const av = sign * a[key], bv = sign * b[key];
      if (av >= 0 !== bv >= 0) {
        const t = av / (av - bv);
        kept.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), edge: lerp(a.edge, b.edge, t), cut: lerp(a.cut, b.cut, t), [key]: 0 });
      }
      if (bv >= 0) kept.push(b);
      a = b;
    }
    return kept;
  }
  const toward = (y, p) => [p.x, y, p.z];
  function wallAt(q, isExterior, stations2) {
    const grad = gradient(isExterior ? perimeter : cut, q.x, q.z);
    let alcove = 0;
    let alcoveN = grad;
    if (!isExterior) for (const station of stations2) {
      const dx = q.x - station.wallX, dz = q.z - station.wallZ;
      const along = dx * station.tx + dz * station.tz, off = dx * station.nx + dz * station.nz;
      if (Math.abs(off) > 0.25 || grad[0] * station.nx + grad[1] * station.nz < 0.1) continue;
      const inset = (1 - smooth(0.31, 0.42, Math.abs(along))) * (1 - smooth(0.14, 0.25, Math.abs(off)));
      if (inset > alcove) {
        alcove = inset;
        alcoveN = [station.nx, station.nz];
      }
    }
    const low = earthY(q.x, q.z), high = crownY(q.x, q.z);
    const { x, z } = q;
    const face = noise(x * 1.4 + 0.52 * z, z * 1.7, 61);
    const erosion = smooth(0.18, 0.72, face);
    const pocket = noise(x * 3.3, z * 3.3, 73);
    const slope = 0.12 * (noise(x * 1.15, z * 0.94, 74) - 0.5) + 0.062 * Math.sin(0.9 * x + 0.51 * z);
    const points = STRATA.map((t) => {
      const bow = Math.sin(Math.PI * t);
      const verticalBlock = 0.108 * (noise(x * 3.9 + t * 0.39, z * 3.9 - t * 0.29, 57) - 0.5);
      const abrasion = 0.052 * (noise(x * 6.8 + t * 5.2, z * 6.8 - t * 3, 123) - 0.5);
      const seam = 0.091 * erosion * (smooth(0.14, 0.24, t) - smooth(0.28, 0.38, t)) + 0.065 * smooth(0.37, 0.82, pocket) * (smooth(0.61, 0.65, t) - smooth(0.7, 0.76, t));
      const inset = bow * (verticalBlock + abrasion + seam) + smooth(0.76, 0.94, t) * (1 - smooth(0.94, 1, t)) * 0.04 * erosion;
      const tunnel = alcove * 0.48 * (1 - smooth(0.635, 0.69, t));
      const ripple = bow * slope + 0.032 * bow * (noise(x * 4 + t * 0.81, z * 4, 75) - 0.5);
      return [x + grad[0] * inset + alcoveN[0] * tunnel, lerp(low, high, t) + ripple, z + grad[1] * inset + alcoveN[1] * tunnel];
    });
    return { grad, points, alcove, low };
  }
  function drawWall(w, a, b, exterior, stations2) {
    const A = wallAt(a, exterior, stations2), B = wallAt(b, exterior, stations2);
    const sx = (a.x + b.x) * 0.5, sz = (a.z + b.z) * 0.5;
    const shade = noise(sx * 12, sz * 12, 14) * 0.044;
    const cave = (A.alcove + B.alcove) * 0.5;
    const outside = exterior ? 1 : 0.91;
    const dot2 = (b.z - a.z) * -A.grad[0] - (b.x - a.x) * -A.grad[1];
    function face(a0, b0, b1, a1, color, material) {
      if (dot2 < 0) w.quad(b0, a0, a1, b1, color, material);
      else w.quad(a0, b0, b1, a1, color, material);
    }
    for (let i = 0; i < STRATA.length - 1; i++) {
      const t = (STRATA[i] + STRATA[i + 1]) * 0.5;
      const spot = noise(sx * 1.4 + 0.5 * sz, sz * 1.7, 61);
      const joint = (smooth(0.15, 0.23, t) - smooth(0.29, 0.41, t)) * smooth(0.23, 0.8, spot);
      const patina = 0.054 * (noise(sx * 3 + t * 2.7, sz * 3 - t * 0.9, 11) - 0.5);
      const value = (0.82 + 0.146 * t - 0.15 * joint + patina) * outside * (0.974 + shade);
      const shadow = exterior ? 1 : (0.72 + 0.26 * t) * (1 - 0.6 * cave * (1 - smooth(0.64, 0.72, t)));
      face(A.points[i + 1], B.points[i + 1], B.points[i], A.points[i], pigment(bedColor(t), value * shadow), 1);
    }
    face(A.points[0], B.points[0], toward(B.low, b), toward(A.low, a), pigment(SEDIMENT, 0.65), 2);
  }
  function baseWall(w, a, b) {
    const A = gradient(perimeter, a.x, a.z), B = gradient(perimeter, b.x, b.z);
    const levels = [0, 0.09, 0.21, 0.29, 0.35, 0.42, 0.57, 0.72, 0.8, 0.94, 1];
    function ring(p, n, band) {
      const t = levels[band];
      const bow = Math.sin(t * Math.PI);
      const rubble = noise(p.x * 2.1, p.z * 2.1, 86);
      const fissure = (smooth(0.16, 0.29, t) - smooth(0.35, 0.5, t)) * 0.079 * smooth(0.2, 0.79, rubble);
      const block = 0.071 * (noise(p.x * 5 + t * 0.83, p.z * 5 - t * 0.69, 35) - 0.5);
      const ripple = bow * (0.15 * (noise(p.x * 0.95, p.z * 1.3, 34) - 0.5) + 0.038 * (noise(p.x * 4, p.z * 4, 49) - 0.5));
      const offset = (1 - t) * 0.026 + bow * (fissure + block);
      return [p.x + n[0] * offset, lerp(BOTTOM, earthY(p.x, p.z), t) + ripple, p.z + n[1] * offset];
    }
    w.tri([0, BOTTOM, 0], ring(b, B, 0), ring(a, A, 0), pigment(ROCK, 0.61), 1);
    for (let i = 0; i < levels.length - 1; i++) {
      const a0 = ring(a, A, i), a1 = ring(a, A, i + 1), b0 = ring(b, B, i), b1 = ring(b, B, i + 1);
      const t = (levels[i] + levels[i + 1]) * 0.5, x = (a.x + b.x) * 0.5, z = (a.z + b.z) * 0.5;
      const carbon = (smooth(0.1, 0.28, t) - smooth(0.39, 0.52, t)) * (0.7 + 0.3 * noise(x * 1.4, z * 1.8, 92));
      const rgb2 = pigment(bedColor(t), 0.725 + 0.085 * t - 0.17 * carbon + 0.05 * (noise(x * 4 + t * 0.72, z * 4, 99) - 0.5));
      w.quad(a0, b0, b1, a1, rgb2, 1);
    }
  }
  function triangulateSurface(w, poly, soil, seed) {
    if (poly.length < 3) return;
    const calc = soil ? earthY : crownY;
    const pt = poly.map((q) => toward(calc(q.x, q.z), q));
    for (let i = 1; i < pt.length - 1; i++) {
      const x = (pt[0][0] + pt[i][0] + pt[i + 1][0]) / 3, z = (pt[0][2] + pt[i][2] + pt[i + 1][2]) / 3;
      const variation = 0.976 + 0.023 * noise(x * 6, z * 6, 8) + 0.016 * (hash(seed, i, 19) - 0.5);
      const value = soil ? (0.79 + 0.2 * smooth(0, 0.23, -cut(x, z))) * variation : variation;
      w.tri(pt[0], pt[i], pt[i + 1], pigment(soil ? SEDIMENT : CROWN, value), soil ? 2 : 0);
    }
  }
  function sculptStone(w, stations2) {
    const nx = 102, nz = 76, dx = 6.8 / nx, dz = 4.96 / nz;
    const grid = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = -3.4 + dx * (i + (hash(i, j, 11) - 0.5) * 0.36);
      const z = -2.48 + dz * (j + (hash(i, j, 14) - 0.5) * 0.36);
      grid.push({ x, z, edge: perimeter(x, z), cut: cut(x, z) });
    }
    function drawTriangle(a, b, c, index) {
      if (a.edge < 0 && b.edge < 0 && c.edge < 0) return;
      const inside = clip([a, b, c], "edge", 1);
      if (inside.length < 3) return;
      for (let i = 0; i < inside.length; i++) {
        const u = inside[i], v = inside[(i + 1) % inside.length];
        if (u.edge === 0 && v.edge === 0) baseWall(w, u, v);
      }
      const top = clip(inside, "cut", 1), floor = clip(inside, "cut", -1);
      triangulateSurface(w, top, false, index);
      triangulateSurface(w, floor, true, index);
      for (let i = 0; i < top.length; i++) {
        const u = top[i], v = top[(i + 1) % top.length];
        if (u.edge === 0 && v.edge === 0) drawWall(w, u, v, true, stations2);
        if (u.cut === 0 && v.cut === 0) drawWall(w, u, v, false, stations2);
      }
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i, b = a + 1, d = a + nx + 1, c = d + 1;
      if ((i + j) % 2) {
        drawTriangle(grid[a], grid[d], grid[c], a);
        drawTriangle(grid[a], grid[c], grid[b], b);
      } else {
        drawTriangle(grid[a], grid[d], grid[b], a);
        drawTriangle(grid[d], grid[c], grid[b], b);
      }
    }
  }
  function fractures(w) {
    const rand = random(19491);
    function crack(x, z, heading, steps, width) {
      for (let j = 0; j < steps; j++) {
        const turn = (rand() - 0.5) * 0.9;
        heading += turn;
        const distance = 0.036 + rand() * 0.053;
        const dx = Math.cos(heading) * distance, dz = Math.sin(heading) * distance;
        const nextX = x + dx, nextZ = z + dz;
        const size = width * (1 - (j + 0.25) / steps);
        if (Math.min(perimeter(x, z), cut(x, z), perimeter(nextX, nextZ), cut(nextX, nextZ)) > 0.1) {
          const ox = -dz / distance * size, oz = dx / distance * size;
          const point2 = (u, v) => [u, crownY(u, v) + 6e-3, v];
          w.quad(point2(x - ox, z - oz), point2(x + ox, z + oz), point2(nextX + ox * 0.65, nextZ + oz * 0.65), point2(nextX - ox * 0.65, nextZ - oz * 0.65), INK, 5);
        }
        x = nextX;
        z = nextZ;
      }
    }
    for (let i = 0; i < 56; i++) crack((rand() - 0.5) * 6.3, (rand() - 0.5) * 4.45, rand() * Math.PI * 2, 4 + Math.floor(rand() * 15), 15e-4 + rand() * 53e-4);
  }
  function gravel(w) {
    const rand = random(201611);
    for (let i = 0; i < 2100; i++) {
      const x = (rand() - 0.5) * 6.6, z = (rand() - 0.5) * 4.7;
      if (cut(x, z) > -0.015 || perimeter(x, z) < 0.03) continue;
      const radius = 0.011 + Math.pow(rand(), 2.9) * 0.062;
      const y = earthY(x, z) + 5e-3;
      const top = [x + radius * 0.065, y + radius * (0.4 + rand() * 0.54), z];
      const points = [];
      const k = 4 + Math.floor(rand() * 3);
      const phase = rand() * 7;
      for (let j = 0; j < k; j++) {
        const a = phase + j * 2 * Math.PI / k, r = radius * (0.67 + 0.3 * rand());
        points.push([x + r * Math.cos(a), y - 3e-3, z + r * Math.sin(a) * 0.71]);
      }
      const tint = 0.59 + rand() * 0.45;
      for (let j = 0; j < k; j++) w.tri(points[(j + 1) % k], points[j], top, pigment(ROCK, tint * (0.95 + 0.05 * rand())), 1);
    }
  }
  function wallLamp(w, s, depth) {
    const floor = s.y, along = 0.052;
    const brass = [0.365, 0.279, 0.18], cast2 = [0.188, 0.176, 0.151];
    const foot = depth - 0.05;
    const position = (u, y, d) => [s.x + s.tx * u + s.nx * d, floor + y, s.z + s.tz * u + s.nz * d];
    const turned = (a, b, r0, r1, color, mat) => {
      const point2 = (y, r, i) => position(along + Math.sin(i * Math.PI / 6) * r, y, foot + Math.cos(i * Math.PI / 6) * r * 0.79);
      for (let i = 0; i < 12; i++) {
        const verts = [point2(a, r0, i), point2(a, r0, i + 1), point2(b, r1, i + 1), point2(b, r1, i)];
        if (s.tx * s.nz - s.tz * s.nx < 0) verts.reverse();
        w.quad(...verts, color, mat);
      }
    };
    w.slabBox(s, along, depth + 8e-3, floor + 0.35, 0.079, 0.032, 0.128, cast2, 5);
    w.slabBox(s, along, depth - 0.012, floor + 0.36, 0.044, 0.05, 0.014, brass, 5);
    turned(0.355, 0.37, 0.031, 0.036, cast2, 5);
    turned(0.37, 0.381, 0.036, 0.027, brass, 5);
    turned(0.381, 0.394, 0.02, 0.025, [1, 0.65, 0.29], 4);
    turned(0.394, 0.425, 0.025, 0.024, [1, 0.65, 0.29], 4);
    turned(0.425, 0.438, 0.024, 0.017, [1, 0.65, 0.29], 4);
    turned(0.437, 0.444, 0.035, 0.038, cast2, 5);
    turned(0.444, 0.464, 0.046, 0.019, brass, 5);
    turned(0.464, 0.47, 0.019, 4e-3, cast2, 5);
    for (const u of [-0.019, 0, 0.019]) {
      w.slabBox(s, along + u, foot - (u === 0 ? 0.022 : 0.017), floor + 0.377, 4e-3, 6e-3, 0.06, cast2, 5);
    }
    for (const y of [0.393, 0.423]) turned(y, y + 3e-3, 0.028, 0.028, brass, 5);
    for (const u of [-0.033, 0.033]) for (const y of [0.36, 0.465]) {
      w.slabBox(s, along + u, depth - 0.012, floor + y, 6e-3, 9e-3, 6e-3, brass, 5);
    }
    return { x: s.x + s.tx * along + s.nx * (foot - 0.028), y: floor + 0.411, z: s.z + s.tz * along + s.nz * (foot - 0.028) };
  }
  function threshold(w) {
    const end = trace.at(-1), before = trace.at(-7);
    const dx = before.x - end.x, dz = before.z - end.z, length = Math.hypot(dx, dz);
    const tx = dx / length, tz = dz / length, nx = -tz, nz = tx;
    for (let step = 0; step < 3; step++) {
      const offset = 0.042 + 0.141 * step, half = 0.203 - 0.013 * step;
      const x = end.x + tx * offset, z = end.z + tz * offset;
      const base = earthY(x, z) - 0.012, top = base + 0.046 + 0.048 * step;
      const point2 = (a, b, y) => [x + tx * a + nx * b, y, z + tz * a + nz * b];
      const corners = [[0.074, -half], [-0.04, -half], [-0.075, -half + 0.032], [-0.074, 0.018], [-0.061, half - 0.026], [-0.038, half], [0.064, half]].reverse();
      const low = corners.map(([a, b]) => point2(a, b, base));
      const up = corners.map(([a, b]) => point2(a + 4e-3, b * 0.995, top + 9e-3 * noise(13 * a, 12 * b, step)));
      const col = pigment(ROCK, 0.73 + 0.04 * step);
      const center = point2(0, 0, top + 2e-3);
      for (let i = 0; i < corners.length; i++) {
        const j = (i + 1) % corners.length;
        w.tri(up[j], up[i], center, col, 1);
        w.quad(low[i], up[i], up[j], low[j], pigment(col, 0.84), 1);
      }
    }
  }
  function installations(w, stations2) {
    const lamps2 = [];
    for (const s of stations2) {
      const floor = s.y;
      const reach = (s.wallX - s.x) * s.nx + (s.wallZ - s.z) * s.nz;
      const back = reach + 0.35;
      installWallBoard(w, s, reach, edition2?.resident.slot);
      for (let i = 0; i < 3; i++) {
        const depth = reach + 0.125 + i * 0.062, width = [0.508, 0.491, 0.498][i], tint = [0.88, 1, 0.935][i];
        w.slabBox(s, i === 1 ? 5e-3 : 0, depth, floor + 0.154, width, 0.057, 0.037, pigment(TIMBER, tint), 3);
        for (const sign of [-1, 1]) w.slabBox(s, 0.187 * sign, depth, floor + 0.1915, 6e-3, 8e-3, 2e-3, pigment(IRON, 0.83), 5);
      }
      for (const sign of [-1, 1]) {
        w.slabBox(s, sign * 0.185, reach + 0.184, floor + 0.127, 0.04, 0.185, 0.03, pigment(TIMBER, 0.78), 3);
        for (const d of [0.134, 0.234]) w.slabBox(s, sign * 0.185, reach + d, floor - 4e-3, 0.027, 0.035, 0.136, pigment(TIMBER, 0.82), 3);
      }
      w.slabBox(s, 0, reach + 0.184, floor + 0.047, 0.397, 0.019, 0.022, pigment(TIMBER, 0.72), 3);
      lamps2.push(wallLamp(w, s, back));
      for (let i = 0; i < 2; i++) w.slabBox(s, 0.218, reach + 0.055 - i * 0.073, floor - 2e-3, 0.19, 0.076, 0.082 - i * 0.035, pigment(ROCK, 0.74), 1);
    }
    threshold(w);
    const stains = [{ x: 0.7, z: 1.14, angle: -0.5 }, { x: -2.52, z: -1.5, angle: 1.68 }];
    for (const stain of stains) {
      const tx = Math.cos(stain.angle), tz = Math.sin(stain.angle), s = { ...stain, tx, tz, nx: -tz, nz: tx };
      if (Math.min(perimeter(s.x, s.z), cut(s.x, s.z)) > 0.22) {
        const y = crownY(s.x, s.z) + 6e-3;
        w.slabBox(s, 0, 0, y, 0.26, 0.014, 6e-3, [0.37, 0.17, 0.105], 5);
      }
    }
    return lamps2;
  }
  const writer = meshWriter(), stations = stationsOnLine();
  sculptStone(writer, stations);
  fractures(writer);
  gravel(writer);
  const lamps = installations(writer, stations);
  if (edition2) fitStudio(writer, stations.find((s) => s.id === edition2.resident.slot), edition2);
  const path = trace.map(({ x, z }) => ({ x, y: earthY(x, z), z }));
  return { ...writer.done(), stations, path, lamps };
}

// field/web/slate.mjs
function slateRounds(recent, residentId) {
  const rows = (recent || []).slice(0, 5).reverse().map((round) => {
    if (round.authorId === residentId) return "selected";
    return round.finalists?.some((entry) => entry.authorId === residentId) ? "proposed" : "absent";
  });
  return [...Array(5 - rows.length).fill("absent"), ...rows];
}
function addSlates(mesh, state, triangle) {
  for (const s of mesh.stations) {
    const stakes = slateRounds(state?.recent, s.id);
    const world = (u, v, d) => [
      s.wallX + s.tx * (u - 0.117) + s.nx * (0.187 + 0.17 * v - d),
      s.y + 0.192 + v,
      s.wallZ + s.tz * (u - 0.117) + s.nz * (0.187 + 0.17 * v - d)
    ];
    const quad = (p, color, mat) => {
      if (s.tx * s.nz - s.tz * s.nx > 0) p.reverse();
      triangle(p[0], p[1], p[2], color, mat);
      triangle(p[0], p[2], p[3], color, mat);
    };
    quad([world(-0.115, 0, 0), world(0.115, 0, 0), world(0.115, 0.117, 0), world(-0.115, 0.117, 0)], [0.29, 0.27, 0.234], 5);
    for (let j = 0; j < stakes.length; j++) {
      const mark = stakes[j];
      if (mark === "absent") continue;
      const x = (j - 2) * 0.041;
      const color = mark === "selected" ? [0.92, 0.79, 0.53] : [0.62, 0.36, 0.22];
      const length = mark === "selected" ? 0.072 : 0.054;
      quad([world(x - 4e-3, 0.022, 2e-3), world(x + 4e-3, 0.022, 2e-3), world(x + 0.015, 0.022 + length, 2e-3), world(x + 5e-3, 0.022 + length, 2e-3)], color, 5);
    }
  }
}

// field/web/relief-render.mjs
function unit(v) {
  const d = Math.hypot(...v) || 1;
  return v.map((e) => e / d);
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function propsFor(mesh, state, selected) {
  const output = [];
  const metal = [0.28, 0.26, 0.21], walnut = [0.44, 0.31, 0.21], cream = [0.73, 0.64, 0.45], cloth = [0.51, 0.23, 0.14];
  function tri(a, b, c, color, mat) {
    const n = unit(cross(b.map((v, i) => v - a[i]), c.map((v, i) => v - a[i])));
    for (const v of [a, b, c]) output.push(...v, ...n, ...color, mat);
  }
  function box(x, y, z, dx, dy, dz, color, mat = 3) {
    const pts = Array.from({ length: 8 }, (_, i) => [x + (i & 1 ? 1 : -1) * dx / 2, y + (i & 2 ? 1 : -1) * dy / 2, z + (i & 4 ? 1 : -1) * dz / 2]);
    for (const face of [[0, 4, 6, 2], [1, 3, 7, 5], [2, 6, 7, 3], [0, 1, 5, 4], [0, 2, 3, 1], [4, 5, 7, 6]]) {
      const [a, b, c, d] = face.map((i) => pts[i]);
      tri(a, b, c, color, mat);
      tri(a, c, d, color, mat);
    }
  }
  function bowl(x, y, z) {
    const rings = [[0.044, 5e-3], [0.067, 0.04], [0.076, 0.068], [0.065, 0.067], [0.041, 0.029], [6e-3, 0.023]];
    for (let k = 0; k < rings.length - 1; k++) for (let s = 0; s < 18; s++) {
      const coord = (r, i) => [x + r[0] * Math.cos(i * Math.PI / 9), y + r[1], z + r[0] * Math.sin(i * Math.PI / 9)];
      const a = coord(rings[k], s), b = coord(rings[k + 1], s), c = coord(rings[k + 1], s + 1), d = coord(rings[k], s + 1);
      const pigment = k === 2 ? [0.87, 0.8, 0.62] : k >= 3 ? [0.46, 0.32, 0.13] : [0.64, 0.59, 0.46];
      tri(a, b, c, pigment, 5);
      tri(a, c, d, pigment, 5);
    }
  }
  const stations = mesh.stations || [], scene = state?.scene || [];
  for (const s of stations) {
    const items = scene.filter((item) => item.slotId === s.id || !item.slotId && stations[item.position]?.id === s.id);
    const dx = (s.wallX ?? s.x) - s.x, dz = (s.wallZ ?? s.z) - s.z;
    const len = Math.hypot(dx, dz) || 1, tx = -dz / len, tz = dx / len;
    for (let k = 0; k < items.length; k++) {
      const tableItem = (motif) => motif === "bowl" || motif === "radio";
      const onBench = tableItem(items[k].motif);
      const peers = items.filter((item) => tableItem(item.motif) === onBench);
      const spacing = (peers.indexOf(items[k]) - (peers.length - 1) / 2) * 0.188 - (onBench ? 0.075 : 0);
      const along = onBench ? len + 0.15 : Math.max(0.11, len - 0.14);
      const x = s.x + dx / len * along + spacing * tx, z = s.z + dz / len * along + spacing * tz, y = s.y + (onBench ? 0.193 : 0.012);
      switch (items[k].motif) {
        case "chair":
          box(x, y + 0.104, z, 0.162, 0.025, 0.145, walnut);
          for (const a of [-1, 1]) for (const b of [-1, 1]) box(x + a * 0.061, y + 0.054, z + b * 0.05, 0.014, 0.109, 0.014, metal, 5);
          for (const a of [-1, 1]) box(x + a * 0.061, y + 0.181, z - 0.056, 0.014, 0.143, 0.015, metal, 5);
          box(x, y + 0.218, z - 0.058, 0.151, 0.061, 0.017, cream);
          break;
        case "radio":
          box(x, y + 0.068, z, 0.177, 0.135, 0.078, [0.22, 0.26, 0.23], 5);
          box(x, y + 0.07, z + 0.041, 0.103, 0.072, 5e-3, [0.39, 0.39, 0.3], 5);
          for (let q = 0; q < 4; q++) box(x - 0.038 + q * 0.025, y + 0.07, z + 0.045, 6e-3, 0.064, 4e-3, metal, 5);
          box(x + 0.066, y + 0.181, z - 0.011, 6e-3, 0.1, 6e-3, cream, 5);
          break;
        case "banner":
          box(x - 0.083, y + 0.142, z, 0.012, 0.284, 0.012, walnut);
          box(x + 6e-3, y + 0.218, z, 0.172, 0.095, 8e-3, cloth, 5);
          box(x + 4e-3, y + 0.22, z + 6e-3, 0.098, 8e-3, 4e-3, cream, 5);
          break;
        default:
          bowl(x, y, z);
      }
    }
    if (s.id === selected) {
      box(s.x + 0.093, s.y + 0.082, s.z + 0.01, 8e-3, 0.16, 8e-3, metal, 5);
      box(s.x + 0.093, s.y + 0.163, s.z + 0.01, 0.021, 0.017, 0.021, [0.92, 0.48, 0.17], 4);
    }
  }
  addSlates(mesh, state, tri);
  return new Float32Array(output);
}

// field/web/relief-software.mjs
var clamp = (v, a, b) => Math.max(a, Math.min(v, b));
var SHADOW_SIZE = 256;
var TEX_SIZE = 512;
var TEX_MASK = TEX_SIZE - 1;
var SUN = [-0.531, 0.762, 0.37];
var SIDE = [0.572, 0, 0.82];
var UP = [0.625, 0.647, -0.436];
function indexed(mesh, interleaved = false) {
  const positions = interleaved ? mesh : mesh.positions, stride = interleaved ? 10 : 3;
  const index = new Uint32Array(positions.length / stride), points = [], table = /* @__PURE__ */ new Map();
  const count = index.length / 3;
  const colors = new Uint8Array(count * 3), plane = new Uint8Array(count), kind = new Uint8Array(count);
  const lights = new Uint8Array(count * 4);
  for (let i = 0; i < index.length; i++) {
    const j = i * stride, x = positions[j], y = positions[j + 1], z = positions[j + 2];
    const key = Math.round((x + 4) * 1e4) + 131072 * Math.round((y + 1) * 1e4) + 4294967296 * Math.round((z + 3) * 1e4);
    let v = table.get(key);
    if (v === void 0) {
      v = points.length / 3;
      points.push(x, y, z);
      table.set(key, v);
    }
    index[i] = v;
  }
  const pos = new Float32Array(points), n = points.length / 3;
  return { index, pos, kind, colors, lights, plane, count, sx: new Float32Array(n), sy: new Float32Array(n), iw: new Float32Array(n), nz: new Float32Array(n) };
}
function lightPoint(x, y, z) {
  return [
    (x * SIDE[0] + z * SIDE[2]) * (SHADOW_SIZE / 10.4) + 128,
    (x * UP[0] + y * UP[1] + z * UP[2]) * (SHADOW_SIZE / 9.2) + 128,
    x * SUN[0] + y * SUN[1] + z * SUN[2]
  ];
}
function shadowAtlas(model) {
  const atlas = new Float32Array(SHADOW_SIZE * SHADOW_SIZE).fill(-100);
  const mapped = new Float32Array(model.pos.length);
  for (let i = 0; i < mapped.length; i += 3) mapped.set(lightPoint(model.pos[i], model.pos[i + 1], model.pos[i + 2]), i);
  for (let i = 0; i < model.index.length; i += 3) {
    const a = model.index[i] * 3, b = model.index[i + 1] * 3, c = model.index[i + 2] * 3;
    const ax = mapped[a], ay = mapped[a + 1], bx = mapped[b], by = mapped[b + 1], cx = mapped[c], cy = mapped[c + 1];
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-3) continue;
    const minX = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), maxX = Math.min(255, Math.floor(Math.max(ax, bx, cx) - 0.5));
    const minY = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), maxY = Math.min(255, Math.floor(Math.max(ay, by, cy) - 0.5));
    for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
      const da = ((by - cy) * (x + 0.5 - cx) + (cx - bx) * (y + 0.5 - cy)) / den;
      const db = ((cy - ay) * (x + 0.5 - cx) + (ax - cx) * (y + 0.5 - cy)) / den;
      if (da < 0 || db < 0 || da + db > 1) continue;
      const z = da * mapped[a + 2] + db * mapped[b + 2] + (1 - da - db) * mapped[c + 2];
      const k = (y << 8) + x;
      if (z > atlas[k]) atlas[k] = z;
    }
  }
  return atlas;
}
function illuminate(model, mesh, atlas, lamps, interleaved = false) {
  const p = model.pos, o = model.index, normal = interleaved ? mesh : mesh.normals, c = interleaved ? mesh : mesh.colors;
  for (let t = 0; t < model.count; t++) {
    const a = o[t * 3] * 3, b = o[t * 3 + 1] * 3, d = o[t * 3 + 2] * 3;
    const x = (p[a] + p[b] + p[d]) / 3, y = (p[a + 1] + p[b + 1] + p[d + 1]) / 3, z = (p[a + 2] + p[b + 2] + p[d + 2]) / 3;
    const nk = interleaved ? t * 30 + 3 : t * 9, ck = interleaved ? t * 30 + 6 : t * 9;
    const nx = normal[nk], ny = normal[nk + 1], nz = normal[nk + 2];
    const k = model.kind[t] = interleaved ? mesh[t * 30 + 9] : mesh.materials[t * 3];
    model.plane[t] = Math.abs(ny) > 0.54 ? 0 : Math.abs(nx) > Math.abs(nz) ? 1 : 2;
    const point2 = lightPoint(x, y, z), px = Math.floor(point2[0]), py = Math.floor(point2[1]), depth = point2[2] + 0.068;
    let visibility = 0;
    for (const offset of [-257, -1, 0, 1, 257]) if ((atlas[(py << 8) + px + offset] ?? -100) <= depth) visibility += 0.2;
    const sun = Math.max(0, nx * SUN[0] + ny * SUN[1] + nz * SUN[2]) * visibility;
    const fill = 0.31 + 0.13 * ny + (1 - Math.abs(ny)) * 0.055;
    const angle = [fill + 1.03 * sun, fill + 0.92 * sun, fill + 0.79 * sun];
    for (let j = 0; j < 3; j++) model.colors[t * 3 + j] = k === 4 ? [255, 170, 65][j] : clamp(Math.round(c[ck + j] * Math.sqrt(Math.max(0.13, angle[j])) * 255), 0, 250);
    for (let j = 0; j < lamps.length; j++) {
      const l = lamps[j], dx = l.x - x, dy = l.y - y, dz = l.z - z, ds = dx * dx + dy * dy + dz * dz;
      const facing = Math.max(0.14, (nx * dx + ny * dy + nz * dz) / Math.sqrt(Math.max(5e-3, ds)));
      model.lights[t * 4 + j] = Math.round(64 * facing / (1 + 15 * ds + 32 * ds * ds));
    }
  }
}
function proceduralTexture() {
  const image = new Uint16Array(TEX_SIZE * TEX_SIZE);
  let state = 5316331;
  for (let i = 0; i < image.length; i++) {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    const x = (i & TEX_MASK) * 0.5, y = (i >> 9) * 0.5;
    image[i] = 244 + (state >>> 28) + 8 * Math.sin(x * 0.051 + Math.sin(y * 0.11)) + 4 * Math.cos(x * 0.183 + y * 0.077) + 3 * Math.sin((x + 1.3 * y) * 0.37);
  }
  return image;
}
function transform(model, m, width, height) {
  const p = model.pos;
  for (let i = 0, k = 0; i < p.length; i += 3, k++) {
    const x = p[i], y = p[i + 1], z = p[i + 2];
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    const inv = 1 / (Math.abs(w) < 1e-8 ? 1e-8 : w);
    model.iw[k] = inv;
    model.nz[k] = m[2] * x + m[6] * y + m[10] * z + m[14] + w;
    model.sx[k] = (1 + (m[0] * x + m[4] * y + m[8] * z + m[12]) * inv) * width * 0.5;
    model.sy[k] = (1 - (m[1] * x + m[5] * y + m[9] * z + m[13]) * inv) * height * 0.5;
  }
}
function raster(buf, x0, y0, w0, u0, v0, x1, y1, w1, u1, v1, x2, y2, w2, u2, v2, red, green, blue, tex) {
  const { width, height, pixel, depth } = buf;
  const art = tex?.pixels;
  const l = Math.max(0, Math.ceil(Math.min(x0, x1, x2) - 0.5)), r = Math.min(width - 1, Math.floor(Math.max(x0, x1, x2) - 0.5));
  const t = Math.max(0, Math.ceil(Math.min(y0, y1, y2) - 0.5)), b = Math.min(height - 1, Math.floor(Math.max(y0, y1, y2) - 0.5));
  if (l > r || t > b) return;
  const ax = y1 - y2, ay = x2 - x1, bx = y2 - y0, by = x0 - x2;
  const det = ax * (x0 - x2) + ay * (y0 - y2);
  if (Math.abs(det) < 1e-4) return;
  const axd = ax / det, ayd = ay / det, bxd = bx / det, byd = by / det;
  const aStart = axd * (l + 0.5 - x2) + ayd * (t + 0.5 - y2), bStart = bxd * (l + 0.5 - x2) + byd * (t + 0.5 - y2);
  const dw0 = w0 - w2, dw1 = w1 - w2, du0 = u0 - u2, du1 = u1 - u2, dv0 = v0 - v2, dv1 = v1 - v2;
  const dw = axd * dw0 + bxd * dw1, du = axd * du0 + bxd * du1, dv = axd * dv0 + bxd * dv1;
  const color = 255 << 24 | blue << 16 | green << 8 | red;
  let ar = aStart, br = bStart;
  for (let y = t; y <= b; y++, ar += ayd, br += byd) {
    let a = ar, beta = br, inv = w2 + a * dw0 + beta * dw1, u = u2 + a * du0 + beta * du1, v = v2 + a * dv0 + beta * dv1;
    let i = y * width + l;
    for (let x = l; x <= r; x++, i++, a += axd, beta += bxd, inv += dw, u += du, v += dv) {
      if (a < -1e-5 || beta < -1e-5 || a + beta > 1.00001 || inv <= depth[i]) continue;
      depth[i] = inv;
      if (art) {
        const fx = clamp(u / inv, 0, tex.width - 1), fy = clamp(v / inv, 0, tex.height - 1);
        const ix = fx | 0, iy = fy | 0, dx = fx - ix, dy = fy - iy;
        const a2 = (iy * tex.width + ix) * 4, b2 = (iy * tex.width + Math.min(ix + 1, tex.width - 1)) * 4;
        const stride = iy + 1 < tex.height ? tex.width * 4 : 0;
        const mix = (channel) => ((1 - dx) * art[a2 + channel] + dx * art[b2 + channel]) * (1 - dy) + ((1 - dx) * art[a2 + stride + channel] + dx * art[b2 + stride + channel]) * dy;
        const exposure = (0.89 + 0.085 * fx / Math.max(1, tex.width - 1) - 0.025 * fy / Math.max(1, tex.height - 1)) * buf.printLight;
        pixel[i] = 255 << 24 | (mix(2) * exposure * 0.8 | 0) << 16 | (mix(1) * exposure * 0.88 | 0) << 8 | (mix(0) * exposure * 0.94 | 0);
      } else if (tex) {
        const z = 1 / inv;
        const uu = u * z, vv = v * z, iu = uu | 0, iv = vv | 0;
        const row = (iv & TEX_MASK) << 9, col = iu & TEX_MASK;
        let shade = tex[row + col];
        if (buf.smoothGrain) {
          const next = col + 1 & TEX_MASK, row2 = (iv + 1 & TEX_MASK) << 9;
          const du2 = uu - iu, dv2 = vv - iv;
          shade = (shade + (tex[row + next] - shade) * du2) * (1 - dv2) + (tex[row2 + col] + (tex[row2 + next] - tex[row2 + col]) * du2) * dv2;
        }
        pixel[i] = 255 << 24 | Math.min(255, blue * shade >> 8) << 16 | Math.min(255, green * shade >> 8) << 8 | Math.min(255, red * shade >> 8);
      } else pixel[i] = color;
    }
  }
}
function drawModel(model, camera, buf, texture, weights) {
  const { pos: p, index, sx, sy, iw, nz, colors, lights } = model;
  transform(model, camera.viewProjection, buf.width, buf.height);
  for (let t = 0; t < model.count; t++) {
    const p0 = index[t * 3], p1 = index[t * 3 + 1], p2 = index[t * 3 + 2];
    if (nz[p0] < 0 && nz[p1] < 0 && nz[p2] < 0) continue;
    const whole = nz[p0] >= 0 && nz[p1] >= 0 && nz[p2] >= 0;
    if (whole && (sx[p0] < 0 && sx[p1] < 0 && sx[p2] < 0 || sy[p0] < 0 && sy[p1] < 0 && sy[p2] < 0 || sx[p0] >= buf.width && sx[p1] >= buf.width && sx[p2] >= buf.width || sy[p0] >= buf.height && sy[p1] >= buf.height && sy[p2] >= buf.height)) continue;
    const k = model.kind[t], q = t * 4, offset = t * 3;
    const glow = lights[q] * weights[0] + lights[q + 1] * weights[1] + lights[q + 2] * weights[2] + lights[q + 3] * weights[3];
    const red = Math.min(255, colors[offset] + glow) | 0, green = Math.min(255, colors[offset + 1] + glow * 0.47) | 0, blue = Math.min(255, colors[offset + 2] + glow * 0.13) | 0;
    const art = model.art;
    const tex = art || (k <= 2 ? texture : null);
    const plane = model.plane[t], uAxis = plane === 1 ? 2 : 0, vAxis = plane === 0 ? 2 : 1;
    const scale = k === 2 ? 578 : 280;
    const u0 = art ? model.uv[p0 * 2] : p[p0 * 3 + uAxis] * scale + 1024, v0 = art ? model.uv[p0 * 2 + 1] : p[p0 * 3 + vAxis] * scale + 1024;
    const u1 = art ? model.uv[p1 * 2] : p[p1 * 3 + uAxis] * scale + 1024, v1 = art ? model.uv[p1 * 2 + 1] : p[p1 * 3 + vAxis] * scale + 1024;
    const u2 = art ? model.uv[p2 * 2] : p[p2 * 3 + uAxis] * scale + 1024, v2 = art ? model.uv[p2 * 2 + 1] : p[p2 * 3 + vAxis] * scale + 1024;
    if (whole) {
      raster(
        buf,
        sx[p0],
        sy[p0],
        iw[p0],
        u0 * iw[p0],
        v0 * iw[p0],
        sx[p1],
        sy[p1],
        iw[p1],
        u1 * iw[p1],
        v1 * iw[p1],
        sx[p2],
        sy[p2],
        iw[p2],
        u2 * iw[p2],
        v2 * iw[p2],
        red,
        green,
        blue,
        tex
      );
    } else {
      const face = [p0, p1, p2], us = [u0, u1, u2], vs = [v0, v1, v2], poly = [];
      for (let j = 0; j < 3; j++) {
        const next = (j + 1) % 3, a = face[j], b = face[next];
        if (nz[a] >= 0) poly.push([sx[a], sy[a], iw[a], us[j] * iw[a], vs[j] * iw[a]]);
        if (nz[a] >= 0 === nz[b] >= 0) continue;
        const f = nz[a] / (nz[a] - nz[b]), wa = 1 / iw[a], wb = 1 / iw[b], w = wa + (wb - wa) * f, ip = 1 / w;
        poly.push([
          (sx[a] * wa * (1 - f) + sx[b] * wb * f) * ip,
          (sy[a] * wa * (1 - f) + sy[b] * wb * f) * ip,
          ip,
          (us[j] + (us[next] - us[j]) * f) * ip,
          (vs[j] + (vs[next] - vs[j]) * f) * ip
        ]);
      }
      for (let j = 1; j + 1 < poly.length; j++) raster(buf, ...poly[0], ...poly[j], ...poly[j + 1], red, green, blue, tex);
    }
  }
}
function studioFloor(buf, camera, shadow) {
  const m = camera.viewProjection, p = buf.pixel, w = buf.width, h = buf.height, fy = -0.944;
  const depthOffset = m[7] * fy + m[15], screenX = m[4] * fy + m[12], screenY = m[5] * fy + m[13];
  const eyeY = camera.eye[1];
  for (let j = 0; j < h; j++) {
    const sy = 1 - 2 * (j + 0.5) / h;
    const y0 = m[1] - sy * m[3], y1 = m[9] - sy * m[11], y2 = sy * depthOffset - screenY;
    for (let i = 0; i < w; i++) {
      const sx = 2 * (i + 0.5) / w - 1, x0 = m[0] - sx * m[3], x1 = m[8] - sx * m[11], x2 = sx * depthOffset - screenX;
      const det = x0 * y1 - y0 * x1;
      const x = (x2 * y1 - y2 * x1) / det, z = (x0 * y2 - y0 * x2) / det;
      const inFront = m[3] * x + m[11] * z + depthOffset > 0 && eyeY > fy;
      const floor = inFront && Math.abs(x) + Math.abs(z) < 32;
      let glow = floor ? 1 / (1 + 0.052 * ((x + 3.8) ** 2 + (z + 0.25) ** 2)) : 0;
      let shade = 1;
      if (floor && Math.abs(x) < 5 && Math.abs(z) < 4) {
        const px = (x * SIDE[0] + z * SIDE[2]) * (256 / 10.4) + 128 | 0, py = (x * UP[0] + fy * UP[1] + z * UP[2]) * (256 / 9.2) + 128 | 0;
        const q = (py << 8) + px, d = x * SUN[0] + fy * SUN[1] + z * SUN[2] + 0.07;
        let dark = 0;
        for (const o of [-513, -255, -2, 0, 2, 255, 513]) if (shadow[q + o] > d) dark++;
        shade = 1 - dark * 0.068;
      }
      const grain = ((Math.imul(i + 13, 1597) ^ Math.imul(j + 3, 811)) >>> 2 & 3) * 0.48;
      const vignette = 1 - 0.14 * (sx * sx + sy * sy), v = (18 + 43 * glow) * shade * vignette + grain;
      p[j * w + i] = 255 << 24 | (v * 0.8 | 0) << 16 | (v * 0.9 | 0) << 8 | (v | 0);
    }
  }
}
var galleryGrain;
function galleryPixels(mesh, camera) {
  const { width, height } = camera;
  const model = indexed(mesh), atlas = shadowAtlas(model);
  const buf = { width, height, pixel: new Uint32Array(width * height), depth: new Float32Array(width * height) };
  galleryGrain ??= proceduralTexture();
  illuminate(model, mesh, atlas, mesh.lamps);
  studioFloor(buf, camera, atlas);
  const weights = [1, 1, 1, 1];
  drawModel(model, camera, buf, galleryGrain, weights);
  const fittings = propsFor(mesh, null, null), props = indexed(fittings, true);
  illuminate(props, fittings, atlas, mesh.lamps, true);
  drawModel(props, camera, buf, galleryGrain, weights);
  return new Uint8ClampedArray(buf.pixel.buffer);
}

// field/web/sculpture.mjs
var HOME_YAW = -1.03;
var HOME_ELEVATION = 0.86;
var HOME_FOV = Math.PI / 5;
var dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
var unit2 = (v) => {
  const length = Math.hypot(...v) || 1;
  return v.map((n) => n / length);
};
var cross2 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
function orbitDirection(yaw, elevation) {
  const ring = Math.cos(elevation);
  return [ring * Math.sin(yaw), Math.sin(elevation), ring * Math.cos(yaw)];
}
function viewProjection(eye, target, fov, aspect, near, far) {
  const back = unit2(eye.map((n, i) => n - target[i]));
  const right = unit2(cross2([0, 1, 0], back));
  const up = cross2(back, right);
  const v = [
    right[0],
    up[0],
    back[0],
    0,
    right[1],
    up[1],
    back[1],
    0,
    right[2],
    up[2],
    back[2],
    0,
    -dot(right, eye),
    -dot(up, eye),
    -dot(back, eye),
    1
  ];
  const f = 1 / Math.tan(fov / 2);
  const depth = (far + near) / (near - far);
  const bias = 2 * far * near / (near - far);
  const m = new Float32Array(16);
  for (let i = 0; i < 16; i += 4) {
    m[i] = f / aspect * v[i];
    m[i + 1] = f * v[i + 1];
    m[i + 2] = depth * v[i + 2] + bias * v[i + 3];
    m[i + 3] = -v[i + 2];
  }
  return m;
}
var lastAspect = 0;
var lastFrameFit;
function galleryFit(aspect) {
  if (aspect === lastAspect) return lastFrameFit;
  const back = orbitDirection(HOME_YAW, HOME_ELEVATION);
  const right = unit2(cross2([0, 1, 0], back)), up = cross2(back, right);
  const corners = [];
  for (const x of [-3.21, 3.21]) for (const y of [-0.91, 0.95]) for (const z of [-2.31, 2.31]) {
    const p = [x, y, z];
    corners.push([dot(p, right), dot(p, up), dot(p, back)]);
  }
  const tangent = Math.tan(HOME_FOV / 2);
  let low = 4.5, high = 80, shiftY = 0;
  for (let i = 0; i < 20; i++) {
    const d = (low + high) / 2;
    let maxX = 0, minY = Infinity, maxY = -Infinity;
    for (const [x, y, z] of corners) {
      const scale = tangent * (d - z);
      maxX = Math.max(maxX, Math.abs(x) / (aspect * scale));
      minY = Math.min(minY, y / scale);
      maxY = Math.max(maxY, y / scale);
    }
    if (maxX > 0.92 || maxY - minY > 1.83) low = d;
    else {
      high = d;
      shiftY = -(minY + maxY) / 2;
    }
  }
  lastAspect = aspect;
  lastFrameFit = { distance: high, shiftY };
  return lastFrameFit;
}
function galleryCamera(width, height) {
  const fit = galleryFit(width / height);
  const eye = orbitDirection(HOME_YAW, HOME_ELEVATION).map((n) => n * fit.distance);
  const matrix = viewProjection(eye, [0, 0, 0], HOME_FOV, width / height, 0.045, 90);
  for (let i = 0; i < 16; i += 4) matrix[i + 1] += fit.shiftY * matrix[i + 3];
  return { eye, viewProjection: matrix, width, height, mode: "orbit" };
}

// storefront/scripts/relief-worker.mjs
self.onmessage = ({ data: { id, width, height } }) => {
  try {
    const pixels2 = galleryPixels(buildRelief(edition(id)), galleryCamera(width, height));
    self.postMessage({ pixels: pixels2, width, height }, [pixels2.buffer]);
  } catch {
    self.postMessage({ error: true });
  }
};
