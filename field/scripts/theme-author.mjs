// Inspect a new data-only record, pack, or the Workshop's exported component array.
// Output is machine-readable and independent of network access.
import {readFileSync,statSync,realpathSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {themeRegistry,proposalRegistry} from '../web/theme-catalogue.mjs';
import {fingerprint} from '../web/theme-registry.mjs';
import {verifyThemeRuntime} from './theme-runtime.mjs';

const nextStages={draft:['trial'],trial:['live','retired'],live:['retired'],retired:[]};
function readFile(path,maxBytes){
  if(statSync(path).size>maxBytes)throw Error('File exceeds byte limit: '+path);
  return readFileSync(path,'utf8');
}
export function stageRequest({current,next,curator,theme,subject=theme,registry,report,reportText,identity}){
  if(!nextStages[current]?.includes(next))throw Error('Invalid transition from '+current+' to '+next+'.');
  if(typeof curator!=='string'||!curator.trim()||curator.length>96)throw Error('Name the reviewing curator.');
  const pins=registry.bundle(theme.id,theme.version).pins,bundleSha256=fingerprint(pins);
  const subjectPin=registry.pin(subject);
  if(!pins.some(p=>p.sha256===subjectPin.sha256))throw Error('The tested bundle does not include this subject.');
  const request={...subjectPin,stage:next,bundleSha256,curator:curator.trim()};
  if(subject.kind!=='theme')request.context={kind:'theme',id:theme.id,version:theme.version};
  if(next==='live'){
    if(!report||report.schema!=='trenches/theme-audit/1'||report.eligibleForLive!==true||
      report.bundleSha256!==bundleSha256||fingerprint(report.pins)!==bundleSha256||
      report.holdout?.balanced?.passes!==true||report.holdout?.live?.passes!==true||
      !identity||report.runtimeSha256!==identity.runtimeSha256||report.auditSha256!==identity.auditorSha256)
      throw Error('A passing held-out technical report for this exact bundle is required.');
    if(!reportText||JSON.stringify(JSON.parse(reportText))!==JSON.stringify(report))throw Error('Mismatched audit evidence.');
    request.runtimeSha256=identity.runtimeSha256;request.auditorSha256=identity.auditorSha256;
    request.auditSha256=createHash('sha256').update(reportText).digest('hex');
  }
  return request;
}
export function authorCommand([action,input,...args]){
  if(!['check','archive','stage'].includes(action)||!input)throw Error('Usage: node scripts/theme-author.mjs check|archive|stage PACK_OR_ID [NEXT CURATOR AUDIT_JSON]');
  let registry,objects;
  if(/^[a-z][a-z0-9-]*(?:@[1-9][0-9]*)?$/.test(input)){
    const [id,version]=input.split('@');registry=themeRegistry;objects=[registry.get('theme',id,Number(version??1))];
  }else{
    const raw=JSON.parse(readFile(input,262144));objects=Array.isArray(raw)?raw:[raw];registry=proposalRegistry(...objects);
  }
  const themes=objects.filter(o=>o.kind==='theme');
  if(action==='check'){
    if(args.length)throw Error('Unexpected arguments.');
    return {schema:'trenches/proposal-check/1',objects:objects.map(o=>({...registry.pin(o),stage:registry.stage(o)})),
      themes:themes.map(t=>({id:t.id,version:t.version,bundleSha256:fingerprint(registry.bundle(t.id,t.version).pins)}))};
  }
  if(themes.length!==1)throw Error('Supply exactly one theme with its proposed components.');
  const theme=themes[0],bundle=registry.bundle(theme.id,theme.version);
  if(action==='archive'){
    if(args.length)throw Error('Unexpected arguments.');
    return {schema:'trenches/theme-archive/1',pins:bundle.pins,objects:registry.records(bundle.pins)};
  }
  let subject=theme;
  const selector=args.indexOf('--subject');
  if(selector!==-1){
    const [,ref]=args.splice(selector,2);
    const found=bundle.pins.find(p=>p.kind+'/'+p.id+'@'+p.version===ref);
    if(!found)throw Error('Select an exact kind/id@version in the tested theme.');
    subject=registry.resolve(found);
  }
  const [next,curator,audit,...extra]=args;
  if(extra.length||(next!=='live'&&audit))throw Error('Unexpected stage arguments.');
  const reportText=audit?readFile(audit,8388608):undefined;
  const identity=next==='live'?{runtimeSha256:fingerprint(verifyThemeRuntime()),
    auditorSha256:createHash('sha256').update(readFileSync(new URL('../../pilot/theme-audit.mjs',import.meta.url))).digest('hex')}:undefined;
  return stageRequest({current:registry.stage(subject),next,curator,theme,subject,registry,report:reportText&&JSON.parse(reportText),reportText,identity});
}
if(process.argv[1]&&existsSync(process.argv[1])&&import.meta.url===pathToFileURL(realpathSync(process.argv[1])).href){
  try{console.log(JSON.stringify(authorCommand(process.argv.slice(2)),null,2));}
  catch(e){console.error(e.message);process.exitCode=1;}
}
