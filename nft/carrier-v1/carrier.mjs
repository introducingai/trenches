import {createHash} from 'node:crypto';
export const PROFILE='strata/0x-carrier/design/1';
export const sha=b=>createHash('sha256').update(b).digest('hex');
const keys=['chainId','collection','tokenId','kind','designId','pairedCollection','pairedTokenId','pairedDesignId','catalogueRevision','artworkVersion','state'];
export function identity(input){
 if(!input||Object.keys(input).some(k=>!keys.includes(k)))throw Error('Unknown identity field');
 const x=Object.fromEntries(keys.map(k=>[k,input[k]]));
 for(const k of ['chainId','tokenId','pairedTokenId','state'])if(typeof x[k]!=='string'||!/^(0|[1-9][0-9]*)$/.test(x[k])||BigInt(x[k])>=2n**256n)throw Error('Invalid '+k);
 if(x.chainId==='0')throw Error('Invalid chainId');
 for(const k of ['collection','pairedCollection'])if(typeof x[k]!=='string'||!/^0x[0-9a-f]{40}$/.test(x[k])||/^0x0{40}$/.test(x[k]))throw Error('Invalid '+k);
 for(const k of ['designId','pairedDesignId'])if(!Number.isInteger(x[k])||x[k]<1||x[k]>4000)throw Error('Invalid '+k);
 if(!['trench','resident'].includes(x.kind)||!/^([0-9a-f]{40})$/.test(x.catalogueRevision)||typeof x.artworkVersion!=='string'||!x.artworkVersion)throw Error('Invalid profile identity');
 return x;
}
// Arc-length sampling preserves authored geometry. No token-seeded decoration.
export function tracePCM(points){
 if(!Array.isArray(points)||points.length<2||points.length>10000)throw Error('Invalid route');
 for(const p of points)if(!Array.isArray(p)||p.length!==2||!p.every(Number.isFinite))throw Error('Invalid coordinate');
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
 const min=[Math.min(...xs),Math.min(...ys)],max=[Math.max(...xs),Math.max(...ys)];
 const span=Math.max(max[0]-min[0],max[1]-min[1]);if(!Number.isFinite(span)||span<=0)throw Error('Degenerate route');
 const closed=[...points,points[0]],segments=[];let total=0;
 for(let i=1;i<closed.length;i++){const a=closed[i-1],b=closed[i],length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length){segments.push({a,b,start:total,length});total+=length;}}
 const cycle=Buffer.alloc(2048);let cursor=0;
 for(let i=0;i<512;i++){const distance=total*i/512;while(cursor<segments.length-1&&distance>=segments[cursor].start+segments[cursor].length)cursor++;
 const {a,b,start,length}=segments[cursor],t=(distance-start)/length;
 for(let axis=0;axis<2;axis++){const value=a[axis]+(b[axis]-a[axis])*t;const q=Math.round((value-(min[axis]+max[axis])/2)/span*48000)*(axis? -1:1);if(!Number.isInteger(q)||Math.abs(q)>24000)throw Error('Trace overflow');cycle.writeInt16LE(q,i*4+axis*2);}}
 return Buffer.concat(Array(96).fill(cycle));
}
function chunk(name,bytes){const h=Buffer.alloc(8);h.write(name);h.writeUInt32LE(bytes.length,4);return Buffer.concat([h,bytes,Buffer.alloc(bytes.length%2)]);}
const fmt=Buffer.from('0100020080bb000000ee020004001000','hex');
export function encode({binding,svg,points,traceKind}){
 const id=identity(binding),art=Buffer.from(svg,'utf8');
 if(!art.length||art.length>8*1024*1024||!svg.startsWith('<svg')||!svg.endsWith('</svg>'))throw Error('Invalid SVG');
 if(!['trench-centerline','resident-composition-route'].includes(traceKind))throw Error('Invalid trace kind');
 const pcm=tracePCM(points);
 const descriptor={profile:PROFILE,identity:id,traceKind,artworkSha256:sha(art),pcmSha256:sha(pcm),artworkBytes:art.length,frames:49152,sampleRate:48000};
 const descriptorBytes=Buffer.from(JSON.stringify(descriptor));
 const body=Buffer.concat([Buffer.from('WAVE'),chunk('fmt ',fmt),chunk('s0id',descriptorBytes),chunk('s0ar',art),chunk('data',pcm)]);
 const head=Buffer.alloc(8);head.write('RIFF');head.writeUInt32LE(body.length,4);const wav=Buffer.concat([head,body]);
 return {wav,descriptor,manifest:{profile:PROFILE,identity:id,artworkSha256:sha(art),descriptorSha256:sha(descriptorBytes),wavSha256:sha(wav)}};
}
export function decode(wav,expected,profile=PROFILE){
 if(![PROFILE,'strata/0x-carrier/design/2'].includes(profile))throw Error('Unsupported carrier profile');
 if(!Buffer.isBuffer(wav)||wav.length<44||wav.length>9*1024*1024)throw Error('Invalid carrier size');
 if(wav.toString('ascii',0,4)!=='RIFF'||wav.readUInt32LE(4)!==wav.length-8||wav.toString('ascii',8,12)!=='WAVE')throw Error('Invalid RIFF');
 let offset=12;const chunks={};
 for(const key of ['fmt ','s0id','s0ar','data']){
  if(offset+8>wav.length||wav.toString('ascii',offset,offset+4)!==key)throw Error('Invalid chunk order');
  const len=wav.readUInt32LE(offset+4);offset+=8;if(offset+len+(len%2)>wav.length)throw Error('Truncated chunk');
  chunks[key]=wav.subarray(offset,offset+len);offset+=len;if(len%2&&wav[offset++]!==0)throw Error('Invalid padding');
 }
 if(offset!==wav.length||!chunks['fmt '].equals(fmt)||chunks.data.length!==196608)throw Error('Invalid PCM');
 const d=JSON.parse(chunks.s0id.toString('utf8'));const id=identity(d.identity);
 if(d.profile!==profile||d.frames!==49152||d.sampleRate!==48000||d.artworkBytes!==chunks.s0ar.length||d.artworkSha256!==sha(chunks.s0ar)||d.pcmSha256!==sha(chunks.data))throw Error('Invalid descriptor');
 if(!expected||expected.profile!==profile||JSON.stringify(id)!==JSON.stringify(identity(expected.identity))||expected.artworkSha256!==d.artworkSha256||expected.descriptorSha256!==sha(chunks.s0id)||expected.wavSha256!==sha(wav))throw Error('Trusted binding mismatch');
 return {descriptor:d,svg:chunks.s0ar.toString('utf8'),pcm:chunks.data};
}
export function metadata(record,manifest,audioURI){
 if(typeof audioURI!=='string'||!audioURI.startsWith('https://'))throw Error('Publish an HTTPS carrier URL');
 const svg=Buffer.from(record.image.split(',')[1],'base64');
 if(sha(svg)!==manifest.artworkSha256||record.properties.edition!==manifest.identity.designId||record.properties.kind!==manifest.identity.kind)throw Error('Metadata artwork mismatch');
 return {...record,animation_url:audioURI,properties:{...record.properties,strata0xCarrier:manifest}};
}
