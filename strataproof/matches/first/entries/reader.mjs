// SSP1 portable RGB8 reader. Input is one whole packet; no network is required.
const maxPixels = 1048576;
const maxSide = 4096;

async function inflateExact(body, expected) {
  const source = new ReadableStream({
    start(controller) { controller.enqueue(body); controller.close(); }
  });
  const reader = source.pipeThrough(new DecompressionStream('deflate')).getReader();
  const out = new Uint8Array(expected);
  let at = 0;
  try {
    for (;;) {
      const {done, value} = await reader.read();
      if (done) break;
      if (at + value.length > expected) {
        await reader.cancel();
        throw Error('SSP1 inflated length exceeds its dimensions');
      }
      out.set(value, at);
      at += value.length;
    }
  } finally { reader.releaseLock(); }
  if (at !== expected) throw Error('SSP1 residual length mismatch');
  return out;
}

function predict(kind, left, up, corner) {
  if (kind === 0) return 0;
  if (kind === 1) return left;
  if (kind === 2) return up;
  if (kind === 3) return (left + up) >>> 1;
  const estimate = left + up - corner;
  const dl = Math.abs(estimate - left);
  const du = Math.abs(estimate - up);
  const dc = Math.abs(estimate - corner);
  if (dl <= du && dl <= dc) return left;
  return du <= dc ? up : corner;
}

export async function decodeStill(packet) {
  if (!(packet instanceof Uint8Array) || packet.length < 16) throw Error('SSP1 packet required');
  const header = new DataView(packet.buffer, packet.byteOffset, 16);
  if (header.getUint32(0) !== 0x53535031) throw Error('Unknown still format');
  const width = header.getUint16(4), height = header.getUint16(6), pixels = width * height;
  if (!pixels || width > maxSide || height > maxSide || pixels > maxPixels) throw Error('Invalid SSP1 dimensions');
  const mode = packet[8], color = packet[9], filter = packet[10], layout = packet[11];
  const body = packet.subarray(16);
  if (body.length !== header.getUint32(12)) throw Error('SSP1 body length mismatch');
  if (mode === 0) {
    if (color || filter || layout || body.length !== pixels * 3) throw Error('Invalid raw SSP1');
    return {width, height, rgb: body.slice()};
  }
  if (mode !== 1 || color > 3 || filter > 5 || layout > 1) throw Error('Unsupported SSP1 profile');
  const channels = color === 3 ? 1 : 3;
  const tagBytes = filter === 5 ? height : 0;
  const samples = pixels * channels;
  if (body.length > samples + tagBytes + 65536) throw Error('Oversized SSP1 payload');
  const stream = await inflateExact(body, samples + tagBytes);
  const planes = new Uint8Array(samples), rgb = new Uint8Array(pixels * 3);
  for (let y = 0; y < height; y++) {
    const kind = tagBytes ? stream[y] : filter;
    if (kind > 4) throw Error('Unknown SSP1 row filter');
    for (let x = 0; x < width; x++) {
      const p = y * width + x, base = p * channels;
      for (let k = 0; k < channels; k++) {
        const i = base + k, stride = width * channels;
        const left = x ? planes[i - channels] : 0;
        const up = y ? planes[i - stride] : 0;
        const corner = x && y ? planes[i - stride - channels] : 0;
        const offset = layout ? k * pixels + p : i;
        planes[i] = stream[tagBytes + offset] + predict(kind, left, up, corner);
      }
      const a = planes[base], b = planes[base + 1], c = planes[base + 2];
      const j = 3 * p;
      if (color === 0) { rgb[j] = a; rgb[j + 1] = b; rgb[j + 2] = c; }
      if (color === 1) { rgb[j] = a + b; rgb[j + 1] = a; rgb[j + 2] = a + c; }
      if (color === 2) {
        const t = (a - (c >>> 1)) & 255;
        rgb[j + 1] = c + t;
        rgb[j + 2] = t - (b >>> 1);
        rgb[j] = b + rgb[j + 2];
      }
      if (color === 3) rgb[j] = rgb[j + 1] = rgb[j + 2] = a;
    }
  }
  return {width, height, rgb};
}
