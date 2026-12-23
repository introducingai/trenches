// Bind the released challenger report to immutable packets before packaging the board.
import {createHash} from 'node:crypto';
import {decodeStill} from '../codec/reader.mjs';
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');

export async function stageStudioRecords(assets, report, readPacket) {
  if(report.schema!=='strata.still.challenger/1'||!Array.isArray(report.clips)||report.clips.length!==assets.length) {
    throw Error('Incomplete photographic challenger report');
  }
  const measured=new Map(report.clips.map(c=>[c.id,c]));
  const records={};
  let total=0,referenceTotal=0;
  for(const asset of assets) {
    const row=measured.get(asset.id);
    if(!row || row.pixelSha256!==asset.pixelSha256 || row.referenceBytes!==asset.referenceBytes ||
        !Number.isSafeInteger(row.packetBytes)||row.packetBytes<=0||row.packetBytes>=asset.referenceBytes) {
      throw Error('Invalid photographic challenger score: '+asset.id);
    }
    const packet=await readPacket(asset.id);
    if(packet.length!==row.packetBytes || sha(packet)!==row.packetSha256) throw Error('Challenger packet digest or size mismatch: '+asset.id);
    const image=await decodeStill(packet);
    if(image.width!==asset.width||image.height!==asset.height||sha(image.rgb)!==asset.pixelSha256) {
      throw Error('Challenger pixels differ from the reference: '+asset.id);
    }
    const receipt={verified:true,asset:asset.id,pixelSha256:asset.pixelSha256,packetSha256:row.packetSha256,
      packetBytes:packet.length,referenceBytes:asset.referenceBytes,improvementBytes:asset.referenceBytes-packet.length,
      provenance:'published-research',contributor:'Strata Research',
      packetUrl:'/api/proof/round-2/packet?asset='+encodeURIComponent(asset.id)+'&sha256='+row.packetSha256};
    records[asset.id]={receipt,packet:Buffer.from(packet).toString('base64')};
    total+=packet.length; referenceTotal+=asset.referenceBytes;
  }
  if(total!==report.packetBytes||referenceTotal!==report.referenceBytes) throw Error('Photographic challenger totals do not match');
  return records;
}
