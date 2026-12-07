// SXP1 encodes a data-only postfix predictor with independent replay in the fixed decoder.
const vocab=['zero','left','up','frame','corner','frameLeft','frameUp','frameCorner','min','max','xor','add','sub','avg','median','ifEq','firstFrame'];
const utf8=new TextEncoder();
export const predictorSchema={
  schema:'strata.predictors/1',submit:{program:['frame']},
  tokens:{firstFrame:'1 in the first frame, 0 in later frames',zero:'0',left:'left pixel',up:'pixel above',frame:'same pixel one frame earlier',corner:'upper-left pixel',
    frameLeft:'left neighbor in prior frame',frameUp:'upper neighbor in prior frame',frameCorner:'upper-left neighbor in prior frame',
    min:'a b → min(a,b)',max:'a b → max(a,b)',xor:'a b → a XOR b',add:'a b → (a+b) modulo palette bit range',
    sub:'a b → (a-b) modulo palette bit range',avg:'a b → floor((a+b)/2)',median:'a b c → median(a,b,c)',
    ifEq:'a b c d → if a equals b select c, otherwise d'},
  limits:{tokens:15,stack:8},baseline:{program:['frame']},
  rules:'Use postfix order; leave exactly one value. Unavailable neighbors are zero. The predicted palette index is XORed with the true value; a fixed zero-run packer encodes the residual. All programs use the same, fully charged standalone JS decoder.',
  acceptance:'Reproduce dimensions, timing, palettes and original frame indices exactly. Compare bytes of the complete encoded training and fourth public replay corpus separately with the previous-frame baseline. Replaying exact source indices + palettes implies byte-exact RGBA. A future independently hidden corpus is needed to generalize.',
  costs:'Each corpus includes the interpreter source once, one byte per opcode, dimensions, timing, IDs, palettes and payloads. Execution is local JavaScript or bounded hosted verification. EVM gas is unmeasured.'
};
function compile(candidate) {
  if(!candidate || typeof candidate!=='object' || Array.isArray(candidate) ||
    Object.keys(candidate).length!==1 || !Array.isArray(candidate.program) ||
    candidate.program.length<1 || candidate.program.length>15) throw Error('Use a program of 1–15 tokens.');
  let depth=0;
  const codes=candidate.program.map(token=>{
    const code=vocab.indexOf(token);
    if(code<0)throw Error('Unknown predictor token.');
    const arity=code<8||code===16?0:code<14?2:code===14?3:4;
    if(depth<arity)throw Error('Predictor stack underflow.');
    depth+=1-arity;
    if(depth>8)throw Error('Predictor stack exceeds eight values.');
    return code;
  });
  if(depth!==1)throw Error('Program must leave one predicted index.');
  return Uint8Array.from(codes);
}
// Build a finite expression tree from the validated order. Encoder reads original known neighbors;
// decoder independently applies a stack machine left-to-right on reconstructed pixels.
function expression(codes) {
  const stack=[];
  const binary=[(a,b)=>Math.min(a,b),(a,b)=>Math.max(a,b),(a,b)=>a^b,(a,b,m)=>(a+b)&m,(a,b,m)=>(a-b)&m,(a,b)=>Math.floor((a+b)/2)];
  for(const code of codes){
    if(code<8||code===16){const slot=code===16?8:code;stack.push((v)=>v[slot]);continue;}
    if(code===15){const d=stack.pop(),c=stack.pop(),b=stack.pop(),a=stack.pop();
      stack.push((v,m)=>a(v,m)===b(v,m)?c(v,m):d(v,m));continue;}
    if(code===14){const c=stack.pop(),b=stack.pop(),a=stack.pop();
      stack.push((v,m)=>{const x=a(v,m),y=b(v,m),z=c(v,m);return x+y+z-Math.min(x,y,z)-Math.max(x,y,z);});continue;}
    const b=stack.pop(),a=stack.pop(),fn=binary[code-8];
    stack.push((v,m)=>fn(a(v,m),b(v,m),m));
  }
  return stack[0];
}
function packed(c,codes) {
  const w=c.width,h=c.height,frame=w*h,pixels=c.indices,n=pixels.length,bits=Math.ceil(Math.log2(c.paletteRGB.length/3)),mask=(1<<bits)-1;
  const predict=expression(codes), residual=new Uint8Array(n),v=new Int32Array(9);
  for(let i=0;i<n;i++){
    const x=i%w,y=Math.floor(i/w)%h,last=i-frame;
    v[8]=last<0?1:0;v[1]=x?pixels[i-1]:0;v[2]=y?pixels[i-w]:0;v[3]=last>=0?pixels[last]:0;v[4]=x&&y?pixels[i-w-1]:0;
    v[5]=x&&last>=0?pixels[last-1]:0;v[6]=y&&last>=0?pixels[last-w]:0;v[7]=x&&y&&last>=0?pixels[last-w-1]:0;
    residual[i]=pixels[i]^predict(v,mask);
  }
  const result=[];
  let start=0;
  function literal(end) {
    if(start===end)return;
    result.push(end-start-1);
    let buffer=0,nb=0;
    for(let j=start;j<end;j++){
      buffer=(buffer<<bits)|residual[j];nb+=bits;
      while(nb>=8){nb-=8;result.push(buffer>>>nb&255);}
    }
    if(nb)result.push((buffer<<(8-nb))&255);
  }
  for(let i=0;i<n;){
    let run=0;
    while(run<128 && i+run<n && residual[i+run]===0)run++;
    if(run>=3){literal(i);result.push(127+run);i+=run;start=i;}
    else {i++;if(i-start===128){literal(i);start=i;}}
  }
  literal(n);return Uint8Array.from(result);
}
const uint32=v=>Uint8Array.of(v>>>24,v>>>16,v>>>8,v);
export function encodePredictorArchive(candidate,clips,readerSource){
  const codes=compile(candidate);
  const readerBytes=utf8.encode(readerSource);
  const parts=[utf8.encode('SXP1'),uint32(readerBytes.length),readerBytes,Uint8Array.of(codes.length),codes,Uint8Array.of(clips.length)];
  for(const c of clips){
    const id=utf8.encode(c.id),payload=packed(c,codes);
    parts.push(Uint8Array.of(id.length),id,Uint8Array.of(c.width,c.height,c.frames,c.fps,c.paletteRGB.length/3-1),c.paletteRGB,uint32(payload.length),payload);
  }
  const result=new Uint8Array(parts.reduce((sum,p)=>sum+p.length,0));let index=0;
  for(const part of parts){result.set(part,index);index+=part.length;}
  return result;
}
async function digest(bytes){
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('');
}
const sameBytes=(a,b)=>a.length===b.length && a.every((x,i)=>x===b[i]);
export function createPredictorContest({readerSource,training,holdout,decodeArchive}){
  if(typeof readerSource!=='string'||typeof decodeArchive!=='function')throw Error('Trusted decoder required.');
  for(const clips of [training,holdout]){
    if(!Array.isArray(clips)||!clips.length||clips.length>16)throw Error('Invalid fixed fixtures.');
    for(const c of clips){
      if(!/^[a-z0-9-]{1,64}$/.test(c.id)||![c.width,c.height,c.frames,c.fps].every(x=>Number.isInteger(x)&&x>0&&x<256)||
        !(c.indices instanceof Uint8Array)||c.indices.length!==c.width*c.height*c.frames||c.indices.length>32768||
        !(c.paletteRGB instanceof Uint8Array)||c.paletteRGB.length<6||c.paletteRGB.length>768||c.paletteRGB.length%3)throw Error('Invalid fixed geometry.');
    }
  }
  async function split(candidate,clips){
    const bytes=encodePredictorArchive(candidate,clips,readerSource);
    const recovered=decodeArchive(bytes);
    if(recovered.length!==clips.length||recovered.some((c,i)=>{const orig=clips[i];return c.id!==orig.id||c.width!==orig.width||c.height!==orig.height||
      c.frames!==orig.frames||c.fps!==orig.fps||!sameBytes(c.paletteRGB,orig.paletteRGB)||!sameBytes(c.indices,orig.indices);}))throw Error('Independent decoder failed.');
    return {bytes:bytes.length,bundleSha256:await digest(bytes),exactClips:clips.length};
  }
  // The first real request initializes a shared baseline. GET and invalid requests do no compute.
  let baselinePromise;
  return async candidate=>{
    compile(candidate);
    const canonical={program:[...candidate.program]};
    baselinePromise ||= Promise.all([split(predictorSchema.baseline,training),split(predictorSchema.baseline,holdout)]).catch(error=>{baselinePromise=null;throw error;});
    const [base,current,evaluation]=await Promise.all([baselinePromise,split(canonical,training),split(canonical,holdout)]);
    const report=(ref,out)=>({...out,baselineBytes:ref.bytes,savedBytes:ref.bytes-out.bytes});
    const trainingResult=report(base[0],current), holdoutResult=report(base[1],evaluation);
    return {schema:'strata.predictor-receipt/1',candidate:canonical,programSha256:await digest(utf8.encode(JSON.stringify(canonical))),
      readerSha256:await digest(utf8.encode(readerSource)),readerBytes:utf8.encode(readerSource).length,
      training:trainingResult,holdout:holdoutResult,beatsBaselineOnBoth:trainingResult.savedBytes>0&&holdoutResult.savedBytes>0,
      scope:'Exact playback under the SXP1 decoder. Fourth clip is public. Each archive charges the entire reader and program. EVM costs are unmeasured.'};
  };
}
