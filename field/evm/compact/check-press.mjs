import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {buildAtlas,decodePages,resolveReference,hash} from './press-atlas.mjs';
import {pack,unpack,hexWord,trenchFields,residentFields} from './press-codec.mjs';
const web=process.argv[2];
if (!web) throw Error('Usage: node check-press.mjs PATH_TO_FIELD_WEB');
const mod=name=>import(pathToFileURL(resolve(web,name)).href);
const [original,plates,profile]=await Promise.all([mod('edition.mjs'),mod('resident-plates.mjs'),mod('pair-profile.mjs')]);
const pages=await buildAtlas(web), get=decodePages(pages);
const {trench,resident}=await resolveReference(pages);
const corpus=createHash('sha256');
const roles=['vandal','splicer','billposter','captionist'];
const golden=[
  [3,'000500000c9b60444b9d074001c00601','016d4c400701','6824ba87c47615e0db1532cf92b9c2e92108cb0809155cda736a90317a3d9db2','768c113d3877615eba6daac59f6a8655849bc7dd31e1e5f1f9fb8fff065a7041'],
  [3003,'000200000bde2cb3bf3ad925ddb77601','f734d77701','17ea75c3b6c04d82b06f7073bc7cd18a4f6549abff43a0ed01253f493882ce89','6bad1126496682579414723d950b7213063666f528aa12748775e6c02d48c2c7']
];
for(const [id,tr,re,svg,face] of golden) {
  const e=trench.edition(id),r=residentFields(id);
  assert.equal(pack(trenchFields(e)),BigInt('0x'+tr));assert.equal(pack(r),BigInt('0x'+re));
  assert.equal(hash(trench.planSvg(e)),svg);assert.equal(hash(resident.composePlate(roles[r.family],r.plateSeed).svg),face);
}
assert.throws(()=>unpack(pack(residentFields(3))|1n<<255n));
assert.throws(()=>pack({...residentFields(3),plateSeed:7}));
assert.throws(()=>pack({...trenchFields(trench.edition(3)),widthQ:4096}));
assert.throws(()=>decodePages([...pages].reverse()));
const changed=Buffer.from(pages[0]);changed[12]^=1;assert.throws(()=>decodePages([changed,...pages.slice(1)]));
const sample=trenchFields(trench.edition(3));const counts=[0,0,0,0],residentCounts=[0,0,0,0];let exceptions=0;
for(let id=1;id<=4000;id++){
  const e=trench.edition(id),r=residentFields(id);
  const word=pack(trenchFields(e)),residentWord=pack(r);
  assert.deepEqual(unpack(word),trenchFields(e));assert.deepEqual(unpack(residentWord),r);
  const reference=original.edition(id);assert.deepEqual(e,reference);
  const birth=profile.residentBirth(id);assert.equal(r.plateSeed,birth.seed);assert.equal(roles[r.family],birth.craft.name.toLowerCase());
  const plan=trench.planSvg(e);assert.equal(plan,original.planSvg(reference));
  const plate=resident.composePlate(roles[r.family],r.plateSeed);
  assert.deepEqual(plate,plates.composePlate(roles[r.family],r.plateSeed));
  counts[e.family]++;residentCounts[r.family]++;if(e.shapeSeed!==id)exceptions++;
  // Each row is four fixed 32-byte fields: trench word, resident word, and the two UTF-8 SVG hashes.
  for(const hex of [hexWord(word).slice(2),hexWord(residentWord).slice(2),hash(plan),hash(plate.svg)])corpus.update(Buffer.from(hex,'hex'));
}
assert.deepEqual(counts,[1000,1000,1000,1000]);assert.deepEqual(residentCounts,counts);assert.equal(exceptions,30);
assert.equal(get(5).length,120);
const pageRuntime=pages.reduce((sum,p)=>sum+p.length+1,0);
const manifestRuntime=1+4+2+pages.length*(20+32+2);
const remaining=100000-pageRuntime-manifestRuntime;
assert.ok(remaining>24576);
const corpusSha256=corpus.digest('hex');
assert.equal(corpusSha256,'1d67f02e6a0b3d71b778af76490f62bd74019e77e284cf721cffb325f05bf46d');
console.log(JSON.stringify({catalogue:{trenches:4000,residents:4000,families:counts,exceptions},sample,
  pages:pages.map(p=>({length:p.length,sha256:hash(p)})),pageRuntime,manifestRuntime,remainingForExecutableRuntime:remaining,
  corpusSha256},null,2));
