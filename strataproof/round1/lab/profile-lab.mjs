// Generalizes a small palette-animation decoder with finite, public production rules.
// All emitted reader fragments are constants or bounded integer parameters.
const utf8 = new TextEncoder();
const names = ['zero','left','up','frame','gradient','vote'];
const packNames = ['bits','runs','zero-runs','planes'];
const ops = ['xor','mod-delta'];
const requireValue = (condition,message) => { if (!condition) throw new Error(message); };
export const baselineProfile = Object.freeze({predictor:'zero',stride:1,algebra:'xor',packet:'bits'});
export function profiles() {
  const list=[];
  for (const predictor of names) for (const stride of (predictor==='zero' ? [1] : [1,2,4])) {
    for(const algebra of (predictor==='zero' ? ['xor'] : ops)) for(const packet of packNames) {
      list.push({predictor,stride,algebra,packet});
    }
  }
  return list;
}
function validateProfile(p) {
  requireValue(p && names.includes(p.predictor) && packNames.includes(p.packet) && ops.includes(p.algebra) &&
    [1,2,4].includes(p.stride) && (p.predictor!=='zero'||(p.stride===1 && p.algebra==='xor')), 'Unknown profile');
}
export function profileKey(p) { return [p.predictor,p.stride,p.algebra,p.packet].join('/'); }
function predict(p,a,i,w,h,mask) {
  const stride=p.stride, x=i%w, y=Math.floor(i/w)%h;
  const left=x>=stride?a[i-stride]:0;
  const above=y>=stride?a[i-stride*w]:0;
  const before=i>=stride*w*h?a[i-stride*w*h]:0;
  switch(p.predictor) {
    case 'zero': return 0;
    case 'left': return left;
    case 'up': return above;
    case 'frame': return before;
    case 'gradient': {
      const corner=x>=stride && y>=stride?a[i-stride*(w+1)]:0;
      return Math.max(0,Math.min(mask,left+above-corner));
    }
    case 'vote': return left===above?left:before;
  }
}
function validateClip(c) {
  requireValue(typeof c.id==='string' && /^[a-z0-9-]{1,64}$/.test(c.id) &&
    [c.width,c.height,c.frames,c.fps].every(x=>Number.isInteger(x) && x>0 && x<=255),'Malformed clip metadata');
  requireValue(c.paletteRGB instanceof Uint8Array && c.paletteRGB.length>=6 && c.paletteRGB.length<=768 && c.paletteRGB.length%3===0,'Malformed palette');
  requireValue(c.indices instanceof Uint8Array && c.indices.length===c.width*c.height*c.frames &&
    c.indices.length<=32768 && c.indices.every(x=>x<c.paletteRGB.length/3),'Malformed pixels');
}
function bits(values,width) {
  const out=[]; let chunk=0, used=0;
  for (const v of values) {
    chunk=(chunk<<width)|v; used+=width;
    while (used>=8) {used-=8;out.push((chunk>>>used)&255);}
  }
  if(used)out.push((chunk<<(8-used))&255);
  return out;
}
function repeatPackets(symbols,width,zeroOnly) {
  const out=[]; let literals=[];
  const flush=()=>{if(literals.length)out.push(literals.length-1,...bits(literals,width));literals=[];};
  for (let i=0;i<symbols.length;) {
    const value=symbols[i];
    let count=1;
    if(!zeroOnly||value===0) while(count<128 && i+count<symbols.length && symbols[i+count]===value)count++;
    if(count>=3) {
      flush();out.push(128+count-1);if(!zeroOnly)out.push(value);i+=count;
    } else {
      literals.push(value);i++;if(literals.length===128)flush();
    }
  }
  flush();return out;
}
function clipBody(c,p) {
  const n=c.indices.length, k=c.paletteRGB.length/3, width=Math.ceil(Math.log2(k)), mask=(1<<width)-1;
  const residuals=new Uint8Array(n);
  for(let i=0;i<n;i++){
    const prediction=predict(p,c.indices,i,c.width,c.height,mask);
    residuals[i]=p.algebra==='xor' ? c.indices[i]^prediction : (c.indices[i]-prediction)&mask;
  }
  if(p.packet==='bits')return bits(residuals,width);
  if(p.packet==='runs' || p.packet==='zero-runs')return repeatPackets(residuals,width,p.packet==='zero-runs');
  const planes=[];
  for(let bit=0;bit<width;bit++) for(let start=0;start<n;start+=8) {
    let byte=0;for(let j=0;j<8 && start+j<n;j++) byte|=((residuals[start+j]>>bit)&1)<<(7-j);
    planes.push(byte);
  }
  return repeatPackets(planes,8,false);
}
const literalReader = `  function unpack(count, bits) {
    const values = new Uint8Array(count);
    let rest = 0, buffer = 0;
    for (let i = 0; i < count; i++) {
      while (rest < bits) { buffer = (buffer << 8) | byte(); rest += 8; }
      rest -= bits;
      values[i] = (buffer >>> rest) & ((1 << bits) - 1);
    }
    return values;
  }
`;
function packetReader(p) {
  if(p.packet==='bits')return literalReader;
  return literalReader+`  function unpackPackets(count, bits) {
    const values = new Uint8Array(count);
    let cursor = 0;
    while (cursor < count) {
      const tag = byte(), length = 1 + (tag & 127);
      if (cursor + length > count) throw Error('Packet overflow');
      if (tag & 128) values.fill(${p.packet==='zero-runs'?'0':'byte()'}, cursor, cursor + length);
      else values.set(unpack(length, bits), cursor);
      cursor += length;
    }
    return values;
  }
`;
}
function predictCode(p) {
  const s=p.stride;
  const left=`(i % w >= ${s} ? pixels[i - ${s}] : 0)`;
  const above=`(Math.floor(i / w) % h >= ${s} ? pixels[i - ${s} * w] : 0)`;
  const before=`(i >= ${s} * w * h ? pixels[i - ${s} * w * h] : 0)`;
  if(p.predictor==='zero')return '0';
  if(p.predictor==='left')return left;
  if(p.predictor==='up')return above;
  if(p.predictor==='frame')return before;
  if(p.predictor==='vote')return `(${left} === ${above} ? ${left} : ${before})`;
  const corner=`(i % w >= ${s} && Math.floor(i / w) % h >= ${s} ? pixels[i - ${s} * (w + 1)] : 0)`;
  return `Math.min(mask, Math.max(0, ${left} + ${above} - ${corner}))`;
}
export function readerSource(p) {
  validateProfile(p);
  const read=p.packet==='bits'?'unpack(n, bits)':p.packet==='planes'? `new Uint8Array(n);
    const groups = Math.ceil(n / 8), planes = unpackPackets(groups * bits, 8);
    for (let b = 0; b < bits; b++) for (let j = 0; j < n; j++) {
      residuals[j] |= ((planes[b * groups + (j >> 3)] >> (7 - (j & 7))) & 1) << b;
    }` : 'unpackPackets(n, bits)';
  return `// Strata profile specimen. Input and returned pixels are unsigned bytes.
export function decode(bundle) {
  const dv = new DataView(bundle.buffer, bundle.byteOffset, bundle.length);
  function need(ok) { if (!ok) throw Error('Invalid SLB1 archive'); }
  need(bundle.length >= 13 && String.fromCharCode(...bundle.slice(0, 4)) === 'SLB1');
  let offset = 12 + dv.getUint32(8), end = bundle.length;
  function byte() { need(offset < end); return bundle[offset++]; }
${packetReader(p)}  const count = byte(), clips = [];
  need(count >= 1 && count <= 16);
  for (let clip = 0; clip < count; clip++) {
    const length = byte(); need(length > 0 && length <= 64);
    let id = ''; for (let i = 0; i < length; i++) id += String.fromCharCode(byte());
    const w = byte(), h = byte(), frames = byte(), fps = byte(), k = 1 + byte(), n = w * h * frames;
    need(w && h && frames && fps && k >= 2 && n <= 32768);
    const palette = new Uint8Array(3 * k);
    for (let i = 0; i < palette.length; i++) palette[i] = byte();
    const size = byte() * 16777216 + byte() * 65536 + byte() * 256 + byte();
    need(size <= end - offset); const fileEnd = end; end = offset + size;
    const bits = Math.ceil(Math.log2(k)), mask = (1 << bits) - 1;
    const residuals = ${read};
    need(offset === end); end = fileEnd;
    const pixels = new Uint8Array(n), rgba = new Uint8Array(4 * n);
    for (let i = 0; i < n; i++) {
      const prediction = ${predictCode(p)};
      const value = ${p.algebra==='xor'?'prediction ^ residuals[i]':'(prediction + residuals[i]) & mask'};
      need(value < k); pixels[i] = value;
      rgba.set(palette.subarray(3 * value, 3 * value + 3), 4 * i); rgba[4 * i + 3] = 255;
    }
    clips.push({id, width:w, height:h, frames, fps, rgba});
  }
  need(offset === end); return clips;
}
`;
}
function u32(value) {return [value>>>24,(value>>>16)&255,(value>>>8)&255,value&255];}
function descriptors(p) {return [names.indexOf(p.predictor),p.stride,ops.indexOf(p.algebra),packNames.indexOf(p.packet)];}
export function serializeProfile(p,clips) {
  validateProfile(p);
  requireValue(Array.isArray(clips)&&clips.length>=1&&clips.length<=16,'Unsupported corpus size');
  const reader=utf8.encode(readerSource(p));
  const parts=[Uint8Array.of(83,76,66,49,...descriptors(p),...u32(reader.length)),reader,Uint8Array.of(clips.length)];
  for(const c of clips) {
    validateClip(c);
    const id=utf8.encode(c.id), body=Uint8Array.from(clipBody(c,p));
    parts.push(Uint8Array.of(id.length),id,Uint8Array.of(c.width,c.height,c.frames,c.fps,c.paletteRGB.length/3-1),c.paletteRGB,
      Uint8Array.from(u32(body.length)),body);
  }
  const bytes=new Uint8Array(parts.reduce((sum,part)=>sum+part.length,0)); let pos=0;
  for(const part of parts){bytes.set(part,pos);pos+=part.length;}
  return {bytes,readerBytes:reader.length,payloadAndFramingBytes:bytes.length-reader.length};
}
export function discover(trainingClips) {
  const rows=[];
  for (const profile of profiles()) {
    const {bytes,readerBytes,payloadAndFramingBytes}=serializeProfile(profile,trainingClips);
    rows.push({profile,bytes:bytes.length,readerBytes,payloadAndFramingBytes});
  }
  rows.sort((a,b)=>a.bytes-b.bytes || a.readerBytes-b.readerBytes || (profileKey(a.profile)<profileKey(b.profile)?-1:1));
  return rows;
}
