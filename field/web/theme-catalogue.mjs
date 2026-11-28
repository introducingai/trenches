// Curated releases include all earlier revisions; keep these immutable files
// available when a proposal supersedes one or closes to new commissions.
import core from './theme-core.json' with {type:'json'};
import founding from './theme-founding.json' with {type:'json'};
import ferry from './theme-ferry.json' with {type:'json'};
import runtime from './theme-runtime-v1.json' with {type:'json'};
import catalogue from './theme-releases.json' with {type:'json'};
import {fingerprint,makeThemeRegistry} from './theme-registry.mjs';

// New records can be appended to theme-releases.json without editing modules.
const shipped=[...core,founding,ferry,...catalogue.objects];
const key=o=>o.kind+'/'+o.id+'@'+o.version;
const releases=new Map(catalogue.releases.map(r=>[key(r),r]));
if(releases.size!==catalogue.releases.length)throw Error('Duplicate catalogue release.');
const releaseStages=Object.fromEntries(shipped.map(o=>[key(o),releases.get(key(o))?.stage??(core.includes(o)?'trial':'draft')]));
export const themeRegistry=makeThemeRegistry({objects:shipped,states:releaseStages});
for(const r of releases.values()){
  const subject=themeRegistry.resolve({kind:r.kind,id:r.id,version:r.version,sha256:r.sha256});
  const context=r.kind==='theme'?r:r.context;
  if(!context||context.kind!=='theme')throw Error('Component release needs a theme context.');
  const bundle=themeRegistry.bundle(context.id,context.version);
  if(!bundle.pins.some(p=>p.sha256===r.sha256)||fingerprint(bundle.pins)!==r.bundleSha256)
    throw Error('Release dependency lock differs for '+subject.id+'.');
  if(r.stage==='live'&&(!r.curator?.trim()||!/^[a-f0-9]{64}$/.test(r.auditSha256)||
    !/^[a-f0-9]{64}$/.test(r.auditorSha256)||r.runtimeSha256!==fingerprint(runtime)))
    throw Error('Live release lacks a matching admission record.');
}
export function resolveThemeBundle(id='founding-season',version=1){return themeRegistry.bundle(id,version);}

export function proposalRegistry(...records){
  if(records.length===1&&Array.isArray(records[0]))records=records[0];
  if(!records.length||records.length>64)throw Error('Supply one to 64 proposal records.');
  const additions=[],keys=new Set(),known=new Map(shipped.map(o=>[key(o),o]));
  for(const record of records){
    if(!record||typeof record!=='object'||Array.isArray(record))throw Error('Expected an add-on record.');
    const k=key(record);
    if(keys.has(k))throw Error('Duplicate proposed revision '+k+'.');
    keys.add(k);
    if(known.has(k)){
      if(fingerprint(record)!==themeRegistry.pin(known.get(k)).sha256)
        throw Error('Published revision '+k+' already exists. Choose a new ID or increment version.');
    }else additions.push(record);
  }
  return makeThemeRegistry({objects:[...shipped,...additions],states:releaseStages});
}
