import path from 'node:path';
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {publishMatchAssets} from '../matches/build.mjs';
import {stageStudioRecords} from './server/stage.mjs';
import {referenceFiles} from './continuity/verify.mjs';
import {decodeStill} from './codec/reader.mjs';
import {verifyBook} from './continuity/protocol.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)), root=path.dirname(here);
const output=path.resolve(process.argv[2]||path.join(root,'dist'));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const file=name=>readFile(path.join(here,name));
const json=async name=>JSON.parse(await file(name));
const prefix='/proof/round-2';
execFileSync(process.execPath,['round1/build.mjs',output],{cwd:root,stdio:'inherit'});
execFileSync(process.execPath,['profile/verify.mjs'],{cwd:here,stdio:'inherit'});
execFileSync(process.execPath,['fullsize/auth/verify.mjs'],{cwd:here,stdio:'inherit'});

const media=await json('photos/manifest.json');
const scores=await json('codec/results.json');
const pins=await json('continuity/checkpoint.json');
const book=await json('continuity/fixture.json');
const reference=await referenceFiles();
const verified=verifyBook(book,pins,reference);
const renewal=book.records.at(-1).claim;
if(renewal.action!=='renew' || !verified.history.some(record=>record.action==='rotate')) throw Error('Incomplete research key succession');
const continuityReceipt={...verified,authority:'Independent research evidence only',suite:renewal.suite,
  priorSignedEvidenceSha384:renewal.evidenceSha384,
  files:{'channel-islands.rgb':{bytes:reference.rgb.length,sha384:renewal.rgbSha384},
    'channel-islands-reference.jpg':{bytes:reference.jpeg.length,sha384:renewal.jpegSha384}}};
const readerSource=(await file('codec/reader.mjs')).toString();
if (sha(readerSource)!==scores.readerSha256) throw Error('Released photo reader changed.');
const assets=media.clips.map(photo=>{
  const scored=scores.clips.find(c=>c.id===photo.id);
  if (!scored || photo.sha256!==scored.pixelSha256 || photo.width!==scored.width || photo.height!==scored.height) throw Error('Invalid fixture score for '+photo.id);
  return {id:photo.id,title:photo.title,width:photo.width,height:photo.height,pixelSha256:photo.sha256,referenceBytes:scored.bestPacketBytes,
    referencePacket:prefix+'/codec/'+scored.bestPacket,referencePacketSha256:scored.bestPacketSha256,rawPacketBytes:scored.baselinePacketBytes};
});
const studioRecords=await stageStudioRecords(assets,await json('challenger/result.json'),id=>file('challenger/packets/'+id+'.ssp'));
const rules={format:'strata/still-work/1',assets,readerSha256:scores.readerSha256,score:'Bytes in the complete SSP1 packet, with exact RGB8 dimensions and pixels. All submissions run the same released reader.'};
const work={...rules,releasedChallengers:assets.map(asset=>studioRecords[asset.id].receipt),rulesSha256:sha(JSON.stringify(rules)),maxPacketBytes:262144,privateCheck:'/api/proof/round-2/check?asset=ID',
  publicSubmit:'/api/proof/round-2/submit?asset=ID',records:'/api/proof/round-2/records',kit:'/downloads/strataproof-round-2.tar.gz',
  policy:'POST application/octet-stream. To publish a strictly smaller packet send x-strata-publish: yes and x-strata-contributor: NAME. Published studio challengers set the opening scores. A smaller verified packet becomes the current record for its photograph. A public result confers no signing authority or token payout.'};

const types={'.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.html':'text/html; charset=utf-8','.json':'application/json; charset=utf-8',
 '.md':'text/plain; charset=utf-8','.sol':'text/plain; charset=utf-8','.jpg':'image/jpeg','.jpeg':'image/jpeg','.png':'image/png','.rgb':'application/octet-stream','.ssp':'application/octet-stream'};
const files={};
files[prefix+'/continuity/release.json']={type:types['.json'],data:JSON.stringify(continuityReceipt,null,2)+'\n'};
async function asset(url,name) {
  const ext=path.extname(name),data=await file(name),binary=['.rgb','.ssp','.jpg','.jpeg','.png'].includes(ext);
  if (!types[ext]) throw Error('Unknown asset type: '+name);
  files[url]={type:types[ext],data:data.toString(binary?'base64':'utf8'),binary};
}
for (const name of ['web/index.html','web/photos.css','web/photos.mjs','codec/reader.mjs','codec/README.md','photos/README.md','photos/manifest.json','codec/results.json','profile/revisions.json','profile/policy.json','profile/README.md','evm/README.md','fullsize/evidence.json','fullsize/README.md','README.md']) await asset(prefix+'/'+name,name);
for(const directory of ['evm','fullsize','fullsize/auth','challenger','continuity']){
  for(const name of await readdir(path.join(here,directory))){
    if(name==='package-lock.json'||name==='package.json')continue;
    if(/\.(json|sol|jpeg|jpg|md)$/.test(name)) await asset(prefix+'/'+directory+'/'+name,directory+'/'+name);
  }
}
const candidates=await json('continuity/compute/result.json');
if(candidates.schema!=='strata.photo-compute-replay/1' || candidates.status!=='unsigned-candidates' ||
   candidates.assets.length!==assets.length) throw Error('Incomplete compute receipt');
for(const reference of media.clips){
  const record=candidates.assets.find(row=>row.asset===reference.id);
  const original=studioRecords[reference.id].receipt;
  const name='continuity/compute/'+reference.id+'.ssp';
  const packet=await file(name);
  const decoded=await decodeStill(packet);
  if(!record || record.baselinePacketSha256!==original.packetSha256 || record.baselineBytes!==original.packetBytes ||
     record.packetBytes!==packet.length || record.packetSha256!==sha(packet) || record.pixelSha256!==reference.sha256 ||
     record.savedBytes!==original.packetBytes-packet.length || record.savedBytes<=0 ||
     decoded.width!==reference.width || decoded.height!==reference.height ||
     !Buffer.from(decoded.rgb).equals(await file('photos/'+reference.rgb))) throw Error('Compute replay mismatch: '+reference.id);
  await asset(prefix+'/'+name,name);
}
await asset(prefix+'/continuity/compute/result.json','continuity/compute/result.json');
for (const photo of media.clips) {
  for (const name of [photo.rgb,photo.preview,photo.referencePreview].filter(Boolean)) await asset(prefix+'/photos/'+name,'photos/'+name);
}
for (const clip of scores.clips) {
  for (const name of [clip.baselinePacket,clip.bestPacket]) await asset(prefix+'/codec/'+name,'codec/'+name);
}
files[prefix+'/work.json']={type:types['.json'],data:JSON.stringify(work)+'\n'};
const downloads=path.join(output,'downloads');
await mkdir(downloads,{recursive:true});
const archive=path.join(downloads,'strataproof-round-2.tar.gz');
const included=['README.md','photos','codec','profile','evm','fullsize','challenger','server','continuity'];
execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=__pycache__','--exclude=node_modules','--exclude=.*',
 '--transform=s,^,strataproof-round-2/,','-czf',archive,'-C',here,...included]);
const kit=await readFile(archive);
files[work.kit]={type:'application/gzip',data:kit.toString('base64'),binary:true,name:path.basename(archive)};
files[prefix+'/kit.sha256']={type:'text/plain; charset=utf-8',data:sha(kit)+'  '+path.basename(archive)+'\n'};
const worker=path.join(output,'server/index.js');
const old=await readFile(worker,'utf8');
const token='export default motionRoutes.withMotionResearch(';
if(old.split(token).length!==2) throw Error('Missing previous-round application.');
const scoped=(source,name)=>'(()=>{\n'+source.replace(/^export /gm,'')+'\nreturn '+name+';\n})()';
const application=old.replace(token,'const motionApp=motionRoutes.withMotionResearch(')+'\n'+
  'const stillReader='+scoped(readerSource,'decodeStill')+';\n'+
  'const photoDesk='+scoped((await file('server/desk.mjs')).toString(),'createPhotoDesk')+'({work:'+JSON.stringify(work)+',studioRecords:'+JSON.stringify(studioRecords)+',decodeStill:stillReader});\n'+
  'export default '+scoped((await file('router.mjs')).toString(),'withPhotography')+'({base:motionApp,desk:photoDesk,files:'+JSON.stringify(files)+'});\n';
await writeFile(worker,application);
console.log('Round 2 release',sha(kit),'kit bytes',kit.length,'worker bytes',Buffer.byteLength(application));

await publishMatchAssets(output);
