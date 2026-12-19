import {readFile,writeFile} from 'node:fs/promises';
import {encoder,profiles,rawPacket,grayOnly} from './encode.mjs';
const [width,height,rgbFile,packetFile,seedFile]=process.argv.slice(2);
const w=Number(width),h=Number(height),rgb=await readFile(rgbFile);
const make=encoder(w,h,rgb),gray=grayOnly(rgb);
let best=rawPacket(w,h,rgb), tried=0;
for(const profile of profiles){
  if(profile.color===3&&(!gray||profile.layout===1))continue;
  const packet=make(profile);
  tried++;
  if(packet.length<best.length)best=packet;
}
await writeFile(packetFile,best);
// The published studio search starts from a specific admissible SSP1 profile.
const seed=make({level:9,strategy:'default',color:1,layout:1,filter:5});
await writeFile(seedFile,seed);
console.log(JSON.stringify({evaluated:tried,technique:'published complete SSP1 profile grid',node:process.versions.node,zlib:process.versions.zlib}));
