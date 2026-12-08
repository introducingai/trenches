// SXP1 standalone reader. It executes bounded predictor opcodes and zero-run packets.
export function decodeArchive(bytes) {
  const fail = condition => { if (!condition) throw Error('Malformed SXP1 archive'); };
  fail(bytes instanceof Uint8Array && bytes.length <= 800000);
  let p = 0, end = bytes.length;
  function get() { fail(p < end); return bytes[p++]; }
  const u32 = () => get()*16777216 + get()*65536 + get()*256 + get();
  fail(String.fromCharCode(get(),get(),get(),get()) === 'SXP1');
  const readerLength = u32(); fail(readerLength < end-p); p += readerLength;
  const length = get(); fail(length >= 1 && length <= 15);
  const ops = [];
  let depth = 0;
  for (let i = 0; i < length; i++) {
    const code = get(); fail(code <= 16);
    const arity = code < 8 || code === 16 ? 0 : code < 14 ? 2 : code === 14 ? 3 : 4;
    fail(depth >= arity); depth += 1 - arity; fail(depth <= 8); ops.push(code);
  }
  fail(depth === 1);
  const count = get(); fail(count >= 1 && count <= 16);
  const clips = [];
  for (let c = 0; c < count; c++) {
    let id = ''; const idlen = get(); fail(idlen > 0 && idlen <= 64);
    for (let j=0;j<idlen;j++) id += String.fromCharCode(get());
    const width=get(), height=get(), frames=get(), fps=get(), colors=get()+1;
    const perFrame=width*height, n=perFrame*frames;
    fail(width && height && frames && fps && colors >= 2 && n <= 32768);
    const paletteRGB=new Uint8Array(3*colors);
    for (let i=0;i<paletteRGB.length;i++) paletteRGB[i]=get();
    const len=u32(), archiveEnd=end; fail(len<=end-p); end=p+len;
    const bits=Math.ceil(Math.log2(colors)), mask=(1<<bits)-1;
    const residuals=new Uint8Array(n);
    for(let i=0;i<n;) {
      const tag=get(), size=(tag&127)+1; fail(size<=n-i);
      if(tag<128) {
        let buffer=0, rest=0;
        for(let j=0;j<size;j++) {
          while(rest<bits){buffer=(buffer<<8)|get();rest+=8;}
          rest-=bits; residuals[i+j]=(buffer>>>rest)&mask;
        }
        fail((buffer&((1<<rest)-1))===0);
      }
      i+=size;
    }
    fail(p===end); end=archiveEnd;
    const indices=new Uint8Array(n), stack=new Int32Array(8);
    for(let i=0;i<n;i++) {
      const x=i%width, y=Math.floor(i/width)%height;
      let top=0;
      for(const code of ops) {
        if(code<8 || code===16) {
          let v=0;
          if(code===1 && x) v=indices[i-1];
          else if(code===2 && y) v=indices[i-width];
          else if(code===3 && i>=perFrame) v=indices[i-perFrame];
          else if(code===4 && x && y) v=indices[i-width-1];
          else if(code===5 && i>=perFrame && x) v=indices[i-perFrame-1];
          else if(code===6 && i>=perFrame && y) v=indices[i-perFrame-width];
          else if(code===7 && i>=perFrame && x && y) v=indices[i-perFrame-width-1];
          else if(code===16) v=i<perFrame?1:0;
          stack[top++]=v;
        } else if(code===15) {
          const d=stack[--top],c=stack[--top],b=stack[--top],a=stack[--top];
          stack[top++]=a===b?c:d;
        } else if(code===14) {
          const c=stack[--top],b=stack[--top],a=stack[--top];
          stack[top++]=Math.max(Math.min(a,b),Math.min(c,Math.max(a,b)));
        } else {
          const b=stack[--top],a=stack[--top];
          const v=code===8?Math.min(a,b):code===9?Math.max(a,b):code===10?a^b:
            code===11?(a+b)&mask:code===12?(a-b)&mask:Math.floor((a+b)/2);
          stack[top++]=v;
        }
      }
      const color=stack[0]^residuals[i]; fail(color<colors); indices[i]=color;
    }
    clips.push({id,width,height,frames,fps,paletteRGB,indices});
  }
  fail(p===end);
  return clips;
}
