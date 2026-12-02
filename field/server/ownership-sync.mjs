import {projectOwnership} from './ownership-index.mjs';
const topic='0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const hash=v=>typeof v==='string'&&/^0x[0-9a-f]{64}$/i.test(v);
const quantity=v=>{if(typeof v!=='string'||!/^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(v))throw Error('Invalid RPC quantity');return BigInt(v);};
const hex=v=>'0x'+v.toString(16);
const account=v=>{if(!hash(v)||!/^0x0{24}/i.test(v))throw Error('Invalid address topic');return '0x'+v.slice(-40).toLowerCase();};
export async function syncOwnership(registration,rpc,{confirmations=12,chunkSize=1000,maxBlocks=20000,maxLogs=50000,previous=null}={}){
 for(const n of [confirmations,chunkSize,maxBlocks,maxLogs])if(!Number.isSafeInteger(n)||n<1)throw Error('Invalid sync bounds');
 if(!/^0x[0-9a-f]{40}$/i.test(registration.address)||!Number.isSafeInteger(registration.chainId)||!/^\d+$/.test(String(registration.deploymentBlock)))throw Error('Invalid registration');
 if(quantity(await rpc('eth_chainId',[]))!==BigInt(registration.chainId))throw Error('Wrong chain');
 const tip=quantity(await rpc('eth_blockNumber',[])),deployment=BigInt(registration.deploymentBlock),target=tip-BigInt(confirmations);
 const start=previous?BigInt(previous.block)+1n:deployment;
 if(previous&&(previous.state!=='projected'||previous.chainId!==registration.chainId||previous.contract!==registration.address.toLowerCase()||BigInt(previous.block)<deployment||!hash(previous.blockHash)))throw Error('Invalid checkpoint');
 const end=target-start+1n>BigInt(maxBlocks)?start+BigInt(maxBlocks)-1n:target;
 if(target<deployment||target<start-1n)throw Error('Snapshot outside bounded scan');
 async function blockAt(n){const b=await rpc('eth_getBlockByNumber',[hex(n),false]);if(!b||quantity(b.number)!==n||!hash(b.hash))throw Error('Invalid block');return b.hash.toLowerCase();}
 if(previous&&await blockAt(start-1n)!==previous.blockHash.toLowerCase())throw Object.assign(Error('Checkpoint reorganized; rebuild required'),{code:'CHECKPOINT_REORG'});
 if(previous&&target===start-1n)return previous;
 const blockHash=await blockAt(end),events=[],blocks=new Map();
 for(let from=start;from<=end;from+=BigInt(chunkSize)){
  const to=from+BigInt(chunkSize)-1n<end?from+BigInt(chunkSize)-1n:end;
  const logs=await rpc('eth_getLogs',[{address:registration.address,fromBlock:hex(from),toBlock:hex(to),topics:[topic]}]);
  if(!Array.isArray(logs)||events.length+logs.length>maxLogs)throw Error('Log budget exceeded');
  for(const l of logs){
   const height=quantity(l.blockNumber);
   if(height<from||height>to||l.removed!==false||l.address?.toLowerCase()!==registration.address.toLowerCase()||l.data!=='0x'||l.topics?.length!==4||l.topics[0].toLowerCase()!==topic||!hash(l.topics[3])||!hash(l.blockHash)||!hash(l.transactionHash))throw Error('Invalid transfer log');
   if(!blocks.has(height))blocks.set(height,await blockAt(height));
   if(blocks.get(height)!==l.blockHash.toLowerCase())throw Error('Noncanonical log');
   events.push({chainId:registration.chainId,contract:l.address,block:height.toString(),logIndex:quantity(l.logIndex).toString(),tokenId:BigInt(l.topics[3]).toString(),from:account(l.topics[1]),to:account(l.topics[2]),removed:false,blockHash:l.blockHash,transactionHash:l.transactionHash});
  }
 }
 if(previous&&await blockAt(start-1n)!==previous.blockHash.toLowerCase())throw Object.assign(Error('Checkpoint reorganized; rebuild required'),{code:'CHECKPOINT_REORG'});
 if(await blockAt(end)!==blockHash)throw Error('Snapshot reorganized');
 return projectOwnership(registration,{chainId:registration.chainId,block:end.toString(),blockHash,complete:true},events,previous);
}
