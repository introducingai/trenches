// SSP1 search encoder. The portable reader does not import this module.
import {deflateSync, constants} from 'node:zlib';

const strategies = {default:constants.Z_DEFAULT_STRATEGY, filtered:constants.Z_FILTERED, rle:constants.Z_RLE};
export const profiles = [];
for (const level of [9, 6, 1]) {
  for (const strategy of Object.keys(strategies)) {
    for (const color of [0, 1, 2, 3]) {
      for (const layout of [0, 1]) {
        for (const filter of [0, 1, 2, 3, 4, 5]) profiles.push({level, strategy, color, layout, filter});
      }
    }
  }
}
export function grayOnly(rgb) {
  for (let i = 0; i < rgb.length; i += 3) if (rgb[i] !== rgb[i + 1] || rgb[i] !== rgb[i + 2]) return false;
  return true;
}
function wrap(width, height, mode, color, filter, layout, body) {
  const header = Buffer.alloc(16);
  header.write('SSP1'); header.writeUInt16BE(width,4); header.writeUInt16BE(height,6);
  header[8] = mode; header[9] = color; header[10] = filter; header[11] = layout;
  header.writeUInt32BE(body.length,12);
  return Buffer.concat([header,body]);
}
export function rawPacket(width,height,rgb) {return wrap(width,height,0,0,0,0,rgb);}
function colorSamples(rgb, color) {
  const count = rgb.length / 3, channels = color === 3 ? 1 : 3;
  const data = new Uint8Array(count * channels);
  for (let p = 0; p < count; p++) {
    const j = p * 3, r = rgb[j], g = rgb[j + 1], b = rgb[j + 2];
    if (color === 0) { data[j] = r; data[j + 1] = g; data[j + 2] = b; }
    if (color === 1) { data[j] = g; data[j + 1] = r - g; data[j + 2] = b - g; }
    if (color === 2) {
      const co = (r - b) & 255, t = (b + (co >>> 1)) & 255, cg = (g - t) & 255;
      data[j] = t + (cg >>> 1); data[j + 1] = co; data[j + 2] = cg;
    }
    if (color === 3) {
      if (r !== g || g !== b) throw Error('Color loss in grayscale profile');
      data[p] = r;
    }
  }
  return {data,channels};
}
function prediction(kind, a, b, c) {
  switch (kind) {
    case 0: return 0;
    case 1: return a;
    case 2: return b;
    case 3: return Math.floor((a + b) / 2);
    case 4: {
      const da = Math.abs(b - c), db = Math.abs(a - c), dc = Math.abs(a + b - 2*c);
      if (da <= db && da <= dc) return a;
      return db <= dc ? b : c;
    }
  }
}
function residuals(width,height,rgb,{color,filter,layout}) {
  const {data,channels} = colorSamples(rgb,color), stride = width * channels;
  const tagBytes = filter === 5 ? height : 0, output = Buffer.alloc(tagBytes + data.length);
  const scratch = Array.from({length:5},()=>new Uint8Array(stride));
  for (let y = 0; y < height; y++) {
    const rowStart = y * stride;
    let minCost = Infinity, best = null;
    for (let f = tagBytes ? 0 : filter; f <= (tagBytes ? 4 : filter); f++) {
      let cost = 0;
      const row = scratch[f];
      for (let x = 0; x < stride; x++) {
        const i = rowStart + x;
        const a = x >= channels ? data[i - channels] : 0, b = y ? data[i - stride] : 0;
        const c = (x >= channels && y) ? data[i - stride - channels] : 0;
        const residual = (data[i] - prediction(f,a,b,c)) & 255;
        row[x] = residual;
        cost += Math.min(residual,256-residual);
      }
      if (cost < minCost) { minCost = cost; best = f; }
    }
    if (tagBytes) output[y] = best;
    if (layout === 0) output.set(scratch[best],tagBytes + rowStart);
    else {
      for (let x = 0; x < stride; x++) {
        const out = x % channels * width * height + y * width + Math.floor(x / channels);
        output[tagBytes + out] = scratch[best][x];
      }
    }
  }
  return output;
}
export function encoder(width,height,rgb) {
  const cache = new Map();
  return profile => {
    const {color, filter, layout, level, strategy} = profile;
    const key = [color,filter,layout].join('/');
    let input = cache.get(key);
    if (!input) {
      input = residuals(width,height,rgb,profile);
      // An optional million-pixel user input stays bounded in memory.
      if (cache.size >= 64 || cache.size * input.length > 24 * 1024 * 1024) cache.clear();
      cache.set(key,input);
    }
    const body = deflateSync(input,{level,strategy:strategies[strategy]});
    return wrap(width,height,1,color,filter,layout,body);
  };
}
