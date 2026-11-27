// Local CLI. First argument is operator-controlled deployment configuration.
// Reading a settled record verifies its binding without consuming another slot.
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {verifySponsoredResult} from './sponsored-result.mjs';
import {JsonRpcProvider} from 'ethers';
import {supplyWitness} from './supply-witness.mjs';
import {localSponsors} from '../server/sponsor.mjs';

const [mode,configPath,target]=process.argv.slice(2);
if(!['queue','verify'].includes(mode)||!configPath||!target)
  throw Error('Usage: node evm/import-supply.mjs queue DEPLOYMENT.json SETTLEMENT_TX or verify DEPLOYMENT.json RESULT.json');
const {rpcUrl,fieldDatabase,...pins}=JSON.parse(await readFile(configPath,'utf8'));
const provider=new JsonRpcProvider(rpcUrl);
try {
  if(mode==='queue'){
    const witness=await supplyWitness(provider,pins,target);
    const db=new DatabaseSync(fieldDatabase);
    try {console.log(JSON.stringify(localSponsors(db).enqueue(witness),null,2));}
    finally{db.close();}
  }else{
    const result=JSON.parse(await readFile(target,'utf8'));
    const db=new DatabaseSync(fieldDatabase,{readOnly:true});
    try {
      await verifySponsoredResult(provider,pins,db,result);
      console.log('Verified the auction, stored field result, four prints and ballot for '+result.record.id);
    }finally{db.close();}
  }
}finally{provider.destroy();}
