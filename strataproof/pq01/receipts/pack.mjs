import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {receiptPolicy} from './policy.mjs';
import {withReceiptArchive} from './runtime.mjs';
export async function buildReceiptArchive(root,assets,add) {
  const read=file=>readFile(path.join(root,file),'utf8');
  const issuer=JSON.parse(await read('pq01/receipts/issuer.json'));
  const pins=JSON.parse(await read('pq01/kyun-archive.json'));
  const newEvidence=[...['benchmark','projections','conformance/local','conformance/robinhood'].map(name=>'/proof/pq-01/adoption/'+name+'.json'),...['rules','rules-v2','rules-v3','prior-art-benchmark','prior-art-deployments','original-block-replay','corpus','reference-check','evm-qualification','baseline-observation','studio-deployments','studio-preflight','zknox-65-replay'].map(name=>'/proof/pq-03/'+name+'.json'),'/proof/pq-01/recurring/robinhood-comparison.json','/proof/pq-01/press/creation-split.json','/proof/pq-01/recurring/captionist-five.json','/proof/pq-01/press/public-estimate.json','/proof/pq-01/press/local-rehearsal.json','/proof/pq-02/conformance.json',...['robinhood-receipt','batch-cap','local-cap-control','historical-cap','kyun-run'].map(id=>'/proof/pq-01/press/'+id+'.json')];
  for(const source of newEvidence)if(assets[source]){
    const obj=assets[source];
    const sha256=createHash('sha256').update(obj.body,obj.binary?'base64':'utf8').digest('hex');
    const existing=pins.find(pin=>pin.path===source);
    if(existing&&existing.sha256!==sha256)throw Error('Published evidence pin changed: '+source);
    if(!existing)pins.push({path:source,sha256});
  }
  const rules=receiptPolicy(pins);
  if(pins.some(p=>!rules.family(p.path)))throw Error('Unregistered receipt type');
  for(const name of ['policy.mjs','verify.mjs','issuer.json'])add('/proof/receipts/'+name,name.endsWith('.mjs')?'text/javascript':'application/json',await read('pq01/receipts/'+name));
  add('/proof/receipts/pins.json','application/json',JSON.stringify(pins,null,2)+'\n');
  const vendor=await read('pq01/host/crypto/vendor.mjs');
  if(createHash('sha256').update(vendor).digest('hex')!=='6ffae0b3393558bdf235602320385a490b0a543b537f99dd19bbef6b9ae98fb3')throw Error('Unexpected ML-DSA implementation');
  return '(base=>{'+vendor.replace('export {\n  pqCrypto\n};','')+'\nreturn ('+withReceiptArchive.toString()+')(base,pqCrypto,'+JSON.stringify(issuer)+','+JSON.stringify(pins)+','+receiptPolicy.toString()+')})';
}
