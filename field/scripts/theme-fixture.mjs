// Regenerate an explicitly local specimen, or replay an exported field receipt offline.
import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {verifyThemeReceipt} from '../archive/theme-v1/theme-replay-v1.mjs';
import {verifyThemeRuntime} from './theme-runtime.mjs';

const fixture=new URL('../fixtures/themes/',import.meta.url);
const title='ferry-strip', read=async path=>JSON.parse(await readFile(path,'utf8'));
const [operation='verify',location,bundlePath]=process.argv.slice(2);
verifyThemeRuntime();
if(operation==='write'){
  // Pull the active catalogue and HTTP handler into generation only. Verification
  // can run in a source export containing just the pinned runtime and the two JSON files.
  const {DatabaseSync}=await import('node:sqlite');
  const {localPress}=await import('../server/press.mjs');
  const {themeRequest}=await import('../server/theme-service.mjs');
  const db=new DatabaseSync(':memory:'),store=localPress(db);
  const dir=location?resolve(location):fileURLToPath(fixture),id='3f8d6b8a-05ac-46d5-8e98-9618068498ef';
  const entropy={randomUUID:()=>id,getRandomValues(array){array.set([12345,98765,174,776,212]);return array;}};
  async function api(path,data){
    const request=new Request('http://local.test/api/themes'+path,data?
      {method:'POST',headers:{Origin:'http://local.test'},body:JSON.stringify(data)}:{});
    const response=await themeRequest(request,store,undefined,()=>1700000000000,entropy);
    assert.ok(response.ok,path+' HTTP '+response.status);return response.json();
  }
  try{
    const options=(await api('')).themes.find(t=>t.id==='after-the-last-ferry');
    assert.ok(options);
    const open=await api('/start',{themeId:options.id,version:options.version,briefId:options.briefs[0].id,
      templateId:'strip',loadoutIds:['vandal','splicer','billposter','night-clerk'],requestKey:'b681afe2-5da2-4413-b518-8208b44ea364'});
    const auth={id:open.id,key:open.key};
    await api('/revise',{...auth,...(open.ruleOptions?{ruleId:open.ruleOptions[0].id}:{})});
    const result=await api('/vote',{...auth,picks:['B','C','A']});
    const snapshot=await api('/bundles/'+result.record.bundleSha256);
    assert.equal((await api('/replay/'+open.id)).verified,true);
    await mkdir(dir,{recursive:true});
    for(const [name,object] of [['receipt',result],['bundle',snapshot]])
      await writeFile(join(dir,title+'-'+name+'.json'),JSON.stringify(object,null,2)+'\n');
    console.log('Local rehearsal fixture '+result.receiptSha256+' · '+result.record.winners.join('/'));
  }finally{db.close();}
}else if(operation==='verify'){
  if(Boolean(location)!==Boolean(bundlePath))throw Error('Provide both receipt and component snapshot paths.');
  const result=await read(location??new URL(title+'-receipt.json',fixture));
  const snapshot=await read(bundlePath??new URL(title+'-bundle.json',fixture));
  await verifyThemeReceipt(result,snapshot);
  console.log('Verified '+result.record.id+' · '+result.receiptSha256+' · winner '+result.record.winners.join('/'));
}else throw Error('Use write [directory] or verify [receipt.json bundle.json]');
