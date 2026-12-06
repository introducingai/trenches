import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';

export const hash = data => createHash('sha256').update(data).digest('hex');
const u16=n=>{if(!Number.isInteger(n)||n<0||n>65535)throw Error('u16');const b=Buffer.alloc(2);b.writeUInt16BE(n);return b;};
const makeRecord=(tag,key,body)=>({tag,key,body:Buffer.from(body)});
const LIMIT=24000, HEAD=8, ROW=8;
const ORDER=['C1','C2','C3','C4','D4','D5','F1','F2','F4','F7','F8','F10'];

// Page payload offsets start at the T in TPA1; a data-contract read adds 1 for STOP.
export function encodePages(records) {
  const ordered=[...records].sort((a,b)=>a.tag-b.tag||a.key-b.key);
  const pages=[];let batch=[], size=HEAD;
  function finish() {
    const header=Buffer.concat([Buffer.from('TPA1'),u16(pages.length),u16(batch.length)]);
    let offset=HEAD+ROW*batch.length;
    const rows=batch.map(r=>{const row=Buffer.concat([u16(r.tag),u16(r.key),u16(offset),u16(r.body.length)]);offset+=r.body.length;return row;});
    pages.push(Buffer.concat([header,...rows,...batch.map(r=>r.body)]));batch=[];size=HEAD;
  }
  for(let i=0;i<ordered.length;i++) {
    const r=ordered[i], prior=ordered[i-1];
    if(!r.body.length||HEAD+ROW+r.body.length>LIMIT)throw RangeError('record size');
    if(prior && prior.tag===r.tag&&prior.key===r.key)throw Error('duplicate record');
    if(size+ROW+r.body.length>LIMIT)finish();
    batch.push(r);size+=ROW+r.body.length;
  }
  if(batch.length)finish();
  return pages;
}
export function decodePages(pages) {
  const data=new Map();let last=-1;
  for(const [index,page] of pages.entries()) {
    if(page.length<HEAD||page.length>LIMIT||page.toString('ascii',0,4)!=='TPA1'||page.readUInt16BE(4)!==index)throw Error('page header');
    const count=page.readUInt16BE(6);let offset=HEAD+count*ROW;
    if(!count||offset>page.length)throw Error('directory');
    for(let i=0;i<count;i++){
      const row=HEAD+i*ROW,tag=page.readUInt16BE(row),key=page.readUInt16BE(row+2),length=page.readUInt16BE(row+6);
      const id=65536*tag+key;
      if(id<=last||page.readUInt16BE(row+4)!==offset||!length||offset+length>page.length)throw Error('record bounds/order');
      data.set(id,page.subarray(offset,offset+length));offset+=length;last=id;
    }
    if(offset!==page.length)throw Error('trailing data');
  }
  return (tag,key=0)=>{const b=data.get(65536*tag+key);if(!b)throw Error('missing record');return b;};
}
const srcUrl=(path,name)=>pathToFileURL(resolve(path,name)).href;
export async function buildAtlas(web) {
  const source=await import(srcUrl(web,'source.mjs')), kent=await import(srcUrl(web,'kenan-study.mjs'));
  const {studies}=await import(srcUrl(web,'characters-studies.mjs'));
  const moduleText=name=>readFile(resolve(web,name),'utf8');
  const src=source.sourceTrace, {points,...traceMeta}=src;
  const body=Buffer.concat(points.flatMap(([x,y])=>[u16(Math.round(x*src.crop.width)),u16(Math.round(y*src.crop.height))]));
  const unitBytes=Buffer.concat(ORDER.map(name=>{
    const u=kent.kenanUnits[name];
    return Buffer.concat([u16(Math.round(500*u.x)),u16(Math.round(500*u.z)),Buffer.from(u.sizeM)]);
  }));
  const records=[makeRecord(1,0,body),makeRecord(1,1,JSON.stringify(traceMeta)),
    makeRecord(2,0,unitBytes),makeRecord(2,1,JSON.stringify({labels:ORDER,source:kent.kenanSource,groups:kent.kenanGroups.map(g=>({id:g.id,label:g.label}))})),
    makeRecord(2,2,Buffer.concat(kent.kenanGroups.map(g=>Buffer.from([g.units.length,...g.units.map(id=>ORDER.indexOf(id))]))))];
  // Materialize just the outline and marks actually consumed by the two fitted plates.
  // Other source studies, photographs and exhibition traces do not enter this expression.
  for (const [familyIndex,id] of [[0,'V1'],[3,'C2']]) {
    const s=studies.find(s=>s.id===id);
    const marks=s.record.sourceGeometry.paths.slice(1);
    const summary={id:s.id,fit:s.fit,hash:s.record.birthRecipeSha256,roles:marks.map(m=>m.role)};
    records.push(makeRecord(3,familyIndex,JSON.stringify(summary)),makeRecord(4,familyIndex*32,s.record.rig.outline));
    marks.forEach((mark,i)=>records.push(makeRecord(4,familyIndex*32+i+1,mark.d)));
  }
  let edition=await moduleText('edition.mjs');
  for(const [key,name] of ['alternateShapeSeeds','foundingShapeSeeds'].entries()){
    const declaration=new RegExp('const '+name+'=new Map\\((\\[[\\s\\S]*?\\])\\);');
    const match=edition.match(declaration);
    if(!match)throw Error('Missing catalogue seed table '+name);
    const overrides=JSON.parse(match[1]);
    records.push(makeRecord(5,key,Buffer.concat(overrides.flatMap(([id,seed])=>[u16(id),u16(seed)]))));
    edition=edition.replace(declaration,"import {"+name+"} from './overrides.mjs';");
  }
  // Executable offchain expression references are inside the measured envelope.
  records.push(makeRecord(6,0,edition),makeRecord(6,1,await moduleText('resident-plates.mjs')),
    makeRecord(6,2,await readFile(new URL('./press-codec.mjs',import.meta.url))),
    makeRecord(6,3,await readFile(new URL('./press-atlas.mjs',import.meta.url))));
  if (edition.includes("'./edition-pigments.mjs'")) records.push(makeRecord(6,4,await moduleText('edition-pigments.mjs')));
  return encodePages(records);
}
const moduleURL=text=>'data:text/javascript;base64,'+Buffer.from(text).toString('base64');
export async function resolveReference(pages) {
  const get=decodePages(pages);
  const src=JSON.parse(get(1,1)),points=get(1,0);
  src.points=Array.from({length:points.length/4},(_,i)=>[points.readUInt16BE(4*i)/src.crop.width,points.readUInt16BE(4*i+2)/src.crop.height]);
  const meta=JSON.parse(get(2,1)),units={},data=get(2,0),groups=get(2,2);let position=0;
  meta.labels.forEach((key,i)=>{const p=6*i;units[key]={x:data.readUInt16BE(p)/500,z:data.readUInt16BE(p+2)/500,sizeM:[data[p+4],data[p+5]]};});
  const kenanGroups=meta.groups.map(g=>{const count=groups[position++];const keys=Array.from(groups.subarray(position,position+count),n=>meta.labels[n]);position+=count;return {...g,units:keys};});
  const editionSource=get(6,0).toString();
  function overrides(key){
    const data=get(5,key),pairs=[];
    for(let i=0;i<data.length;i+=4)pairs.push([data.readUInt16BE(i),data.readUInt16BE(i+2)]);
    return JSON.stringify(pairs);
  }
  const studies=[0,3].map(i=>{
    const m=JSON.parse(get(3,i));
    return {id:m.id,fit:m.fit,record:{birthRecipeSha256:m.hash,rig:{outline:get(4,i*32).toString()},
      sourceGeometry:{paths:[{},...m.roles.map((role,j)=>({role,d:get(4,i*32+j+1).toString()}))]}}};
  });
  const moduleSources={
    ...(editionSource.includes("'./edition-pigments.mjs'") ? {'edition-pigments.mjs':get(6,4).toString()} : {}),
    'source.mjs':'export const sourceTrace='+JSON.stringify(src),
    'overrides.mjs':'export const alternateShapeSeeds=new Map('+overrides(0)+')'+
      (editionSource.includes('{foundingShapeSeeds}')?',foundingShapeSeeds=new Map('+overrides(1)+')':''),
    'kenan-study.mjs':'export const kenanSource='+JSON.stringify(meta.source)+',kenanGroups='+JSON.stringify(kenanGroups)+',kenanUnits='+JSON.stringify(units),
    'characters-studies.mjs':'export const studies='+JSON.stringify(studies)
  };
  function bind(code) {
    return code.replace(/'\.\/([\w-]+\.mjs)'/g,(_,name)=>{
      if(!(name in moduleSources))throw Error('unresolved import '+name);return "'"+moduleURL(moduleSources[name])+"'";
    });
  }
  // Only run source records built from the trusted repository. Verify immutable
  // package hashes against the birth before executing a user-supplied carrier.
  const [trench,resident]=await Promise.all([import(moduleURL(bind(editionSource))),import(moduleURL(bind(get(6,1).toString())))]);
  return {trench,resident};
}
