// Advance a finalized log cursor only after every settlement in the range verifies.
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {JsonRpcProvider,getAddress,id} from 'ethers';
import {supplyWitness} from './supply-witness.mjs';
import {localSponsors} from '../server/sponsor.mjs';

const topic=id('BriefSettled(uint256,address,uint8,uint256)');
export async function ingestPage(provider,db,pins){
  if(!Number.isSafeInteger(pins.deploymentBlock)||pins.deploymentBlock<1||
     !Number.isSafeInteger(pins.confirmations)||pins.confirmations<2||!/^0x[0-9a-f]{64}$/i.test(pins.codeHash))
    throw Error('Provide the deployment block, runtime hash and confirmation depth.');
  const contract=getAddress(pins.contract).toLowerCase();
  if((await provider.getNetwork()).chainId.toString()!==pins.chainId)throw Error('Unexpected chain');
  const source=[pins.chainId,contract,pins.codeHash.toLowerCase()].join('/');
  const queue=localSponsors(db);
  db.exec('CREATE TABLE IF NOT EXISTS supply_cursor (source TEXT PRIMARY KEY, height INTEGER NOT NULL, hash TEXT)');
  db.prepare('INSERT OR IGNORE INTO supply_cursor VALUES(?,?,NULL)').run(source,pins.deploymentBlock-1);
  const cursor=db.prepare('SELECT height,hash FROM supply_cursor WHERE source=?').get(source);
  const block=async n=>provider.send('eth_getBlockByNumber',['0x'+n.toString(16),false]);
  if(cursor.hash&&(await block(cursor.height))?.hash!==cursor.hash)throw Error('Recorded finalized block changed. Inspect the source before resuming.');
  const finalized=await provider.send('eth_getBlockByNumber',['finalized',false]);
  const head=Number(BigInt(await provider.send('eth_blockNumber',[])));
  const last=Math.min(Number(BigInt(finalized.number)),head-pins.confirmations+1);
  if(last<=cursor.height)return {caughtUp:true,block:cursor.height,settlements:0};
  const end=Math.min(cursor.height+512,last),boundary=await block(end);
  const logs=await provider.getLogs({address:contract,topics:[topic],fromBlock:cursor.height+1,toBlock:end});
  const verified=[];
  for(const log of logs.sort((a,b)=>a.blockNumber-b.blockNumber||a.index-b.index)){
    const witness=await supplyWitness(provider,pins,log.transactionHash);
    if(witness.blockHash!==log.blockHash.toLowerCase()||witness.logIndex!==log.index||
       witness.blockNumber<=cursor.height||witness.blockNumber>end)throw Error('Settlement does not match log cursor.');
    verified.push(witness);
  }
  if(!boundary?.hash||boundary.hash!==(await block(end))?.hash)throw Error('Range boundary changed.');
  db.exec('BEGIN IMMEDIATE');
  try{
    const changed=db.prepare('UPDATE supply_cursor SET height=?,hash=? WHERE source=? AND height=?').run(end,boundary.hash,source,cursor.height).changes;
    if(changed)for(const witness of verified)queue.enqueue(witness);
    db.exec('COMMIT');
    return {caughtUp:changed?end===last:false,block:changed?end:cursor.height,settlements:changed?verified.length:0};
  }catch(e){db.exec('ROLLBACK');throw e;}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const [file,mode]=process.argv.slice(2);
  if(!file||mode&&!['--once'].includes(mode))throw Error('Usage: node evm/watch-supply.mjs DEPLOYMENT.json [--once]');
  const {rpcUrl,fieldDatabase,...pins}=JSON.parse(await readFile(file,'utf8'));
  const db=new DatabaseSync(fieldDatabase),provider=new JsonRpcProvider(rpcUrl);
  db.exec('PRAGMA busy_timeout=5000');
  try{
    while(true){
      const progress=await ingestPage(provider,db,pins);
      if(progress.settlements)console.log(JSON.stringify(progress));
      if(mode==='--once'&&progress.caughtUp)break;
      if(progress.caughtUp)await new Promise(resolve=>setTimeout(resolve,15000));
    }
  }finally{db.close();provider.destroy();}
}
