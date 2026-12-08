import {open} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {loadCorpus,sha256} from './corpus.mjs';
import {decodeStill} from './reader.mjs';

export async function verifyDirectory(directory) {
  const results=[];
  for (const clip of await loadCorpus()) {
    const file=await open(join(directory,clip.id+'.ssp'),'r');
    let bytes;
    try {
      const ceiling=16+clip.width*clip.height*3+clip.height+65536;
      if ((await file.stat()).size>ceiling) throw Error('Packet too large');
      bytes=await file.readFile();
      if (bytes.length>ceiling) throw Error('Packet too large');
    } finally { await file.close(); }
    if (bytes.length<16 || bytes.readUInt16BE(4)!==clip.width || bytes.readUInt16BE(6)!==clip.height) throw Error('Wrong dimensions: '+clip.id);
    const image=await decodeStill(bytes);
    if(sha256(image.rgb)!==clip.sha256) throw Error('Wrong RGB pixels: '+clip.id);
    results.push({id:clip.id,width:image.width,height:image.height,bytes:bytes.length,pixelSha256:clip.sha256,packetSha256:sha256(bytes)});
  }
  return {verified:true,totalPacketBytes:results.reduce((n,p)=>n+p.bytes,0),results};
}
if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  try {
    if (process.argv.length!==3) throw Error('Usage: node codec/verify.mjs CANDIDATE_DIRECTORY');
    console.log(JSON.stringify(await verifyDirectory(process.argv[2]),null,2));
  } catch(error) { console.error(error.message); process.exitCode=1; }
}
