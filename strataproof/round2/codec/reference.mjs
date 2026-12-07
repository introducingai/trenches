// Release builder. Rebuilds all winners from public RGB inputs and the full search grid.
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {codecDir,loadCorpus,sha256} from './corpus.mjs';
import {selectedProfiles,solveClip} from './search.mjs';
import {profiles} from './encode.mjs';

const photos=await loadCorpus(), clips=[];
const selected=selectedProfiles({start:0,i:0,n:1,trials:profiles.length});
const comparisons=JSON.parse(await readFile(join(codecDir,'conventional.json'),'utf8'));
const reader=await readFile(join(codecDir,'reader.mjs'));
await mkdir(join(codecDir,'packets'),{recursive:true});
for (const photo of photos) {
  const {baseline,best,winner,tried}=await solveClip(photo,selected);
  const entry=comparisons.clips.find(x=>x.id===photo.id);
  const baselinePacket='packets/'+photo.id+'.raw.ssp',bestPacket='packets/'+photo.id+'.best.ssp';
  await writeFile(join(codecDir,baselinePacket),baseline);
  await writeFile(join(codecDir,bestPacket),best);
  clips.push({id:photo.id,width:photo.width,height:photo.height,pixelSha256:photo.sha256,
    rawRgbBytes:photo.data.length,baselinePacketBytes:baseline.length,bestPacketBytes:best.length,
    pngBytes:entry.pngBytes,webpBytes:entry.webpBytes,baselinePacket,bestPacket,
    baselinePacketSha256:sha256(baseline),bestPacketSha256:sha256(best),profile:winner?.profile??null,
    candidateProfilesTried:tried});
}
const totals={};
for(const key of ['rawRgbBytes','baselinePacketBytes','bestPacketBytes','pngBytes','webpBytes']) {
  totals[key]=clips.reduce((n,c)=>n+c[key],0);
}
totals.readerBytes=reader.length;
totals.baselineWithSharedReaderBytes=totals.baselinePacketBytes+reader.length;
totals.bestWithSharedReaderBytes=totals.bestPacketBytes+reader.length;
const result={version:'strata.still.research/1',score:'Complete SSP1 packets for exact RGB8, including each 16-byte header. The separately reported reader is shared across the corpus; the platform supplies DEFLATE.',
  totals,readerSha256:sha256(reader),clips,search:{profiles:profiles.length,evaluated:clips.reduce((n,c)=>n+c.candidateProfilesTried,0),
  algorithm:'Exhaustive enumeration of a fixed reversible transform, layout, predictor and DEFLATE parameter grid. Number of trials counts parameter profiles, including byte-identical outputs.',
  compressor:'Node zlib '+process.versions.zlib,portableReader:'Web Streams and DecompressionStream(deflate); no remote dependencies',comparison:comparisons.implementation}};
await writeFile(join(codecDir,'results.json'),JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify(totals));
