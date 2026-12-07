import {createHash,createPublicKey,verify} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const base=new URL('../',import.meta.url);
export const purpose='strata.archive-file-witness.v1';
export const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const uint=n=>BigInt(n).toString(16).padStart(64,'0');
const addr=value=>{
  if (!/^0x[0-9a-f]{40}$/.test(value)) throw Error('Expected a lowercase EVM address');
  return value.slice(2).padStart(64,'0');
};
const readJSON=async url=>JSON.parse(await readFile(url,'utf8'));
export function jpegShape(b) {
  if (b.length<4||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217) throw Error('Incomplete JPEG');
  for(let i=2;i+4<=b.length;){
    if (b[i++]!==255) throw Error('Invalid JPEG marker');
    while(i<b.length && b[i]===255)i++;
    const marker=b[i++];
    if (marker===0xd9 || marker===0xda) break;
    if(marker===0x01 || (marker>=0xd0 && marker<=0xd7)) continue;
    const n=b.readUInt16BE(i);
    if(n<2 || i+n>b.length) throw Error('Invalid JPEG segment length');
    if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker)) {
      if(n<8) throw Error('Incomplete JPEG size');
      return {width:b.readUInt16BE(i+5),height:b.readUInt16BE(i+3)};
    }
    i+=n;
  }
  throw Error('No JPEG dimensions');
}
export async function claimFor(keyId) {
  const [bytes,manifest,evidence]=await Promise.all([
    readFile(new URL('brallier-formation.jpg',base)),readJSON(new URL('manifest.json',base)),readJSON(new URL('evidence.json',base)),
  ]);
  const {width,height}=jpegShape(bytes), fileSha256=sha(bytes);
  if(bytes.length!==manifest.bytes || fileSha256!==manifest.sha256 || width!==manifest.width || height!==manifest.height ||
     fileSha256!==evidence.image.sha256 || bytes.length!==evidence.image.bytes || evidence.image.mimeType!=='image/jpeg' ||
     width!==evidence.image.width || height!==evidence.image.height) throw Error('Full JPEG differs from published file record');
  let offset=0;
  for(const [index,page] of evidence.pages.entries()){
    const chunk=bytes.subarray(offset,offset+page.bytes);
    if(page.index!==index||!Number.isSafeInteger(page.bytes)||page.bytes<=0||page.bytes>24575||chunk.length!==page.bytes||sha(chunk)!==page.sha256)
      throw Error('Unexpected page or file coverage');
    offset+=page.bytes;
  }
  if(offset!==bytes.length||evidence.pageCount!==evidence.pages.length) throw Error('Incomplete page set');
  const pagesHash=sha(Buffer.from(evidence.pages.map(p=>addr(p.address)).join(''),'hex'));
  return {purpose,chainId:String(evidence.chain.id),collection:evidence.nft.address,tokenId:String(evidence.nft.tokenId),
    mimeType:'image/jpeg',width,height,fileBytes:bytes.length,fileSha256,pageCount:evidence.pageCount,pageAddressesSha256:pagesHash,keyId};
}
export function message(claim){
  return Buffer.from(sha(Buffer.from([
    sha(Buffer.from(purpose)),uint(claim.chainId),addr(claim.collection),uint(claim.tokenId),sha(Buffer.from(claim.mimeType)),
    uint(claim.width),uint(claim.height),uint(claim.fileBytes),claim.fileSha256,uint(claim.pageCount),claim.pageAddressesSha256,claim.keyId,
  ].join(''),'hex')),'hex');
}
export async function check(envelope,pin){
  if(envelope.algorithm!=='ML-DSA-65'||envelope.context!==''||envelope.claim?.purpose!==purpose)throw Error('Unexpected authorization profile');
  const exact=(s,n)=>{if(typeof s!=='string'||s.length!==4*Math.ceil(n/3))throw Error('Invalid base64');const b=Buffer.from(s,'base64');if(b.length!==n||b.toString('base64')!==s)throw Error('Invalid base64');return b;};
  const der=exact(envelope.publicKeySpkiBase64,1974);
  if(der.subarray(0,22).toString('hex')!=='308207b2300b0609608648016503040312038207a100')throw Error('Unexpected SPKI');
  const keyId=sha(der.subarray(22));
  if(keyId!==pin || keyId!==envelope.claim.keyId)throw Error('Witness key mismatch');
  const expected=await claimFor(keyId), supplied=envelope.claim;
  if(Object.keys(supplied).length!==Object.keys(expected).length || Object.keys(expected).some(k=>expected[k]!==supplied[k]))throw Error('Archive claim mismatch');
  const digest=message(expected);
  if(envelope.messageSha256!==digest.toString('hex') || !verify(null,digest,createPublicKey({key:der,type:'spki',format:'der'}),exact(envelope.signatureBase64,3309)))
    throw Error('Invalid ML-DSA-65 archive signature');
  return {verified:true,role:purpose,...expected,messageSha256:digest.toString('hex')};
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try {console.log(JSON.stringify(await check(await readJSON(new URL('endorsement.json',import.meta.url)),
    (await readFile(new URL('witness.sha256',import.meta.url),'utf8')).trim()),null,2));}
  catch(error){console.error(error.message);process.exitCode=1;}
}
