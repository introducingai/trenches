import {pathToFileURL} from 'node:url';

const origin = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const rpc = 'https://robinhood-sepolia-rpc.publicnode.com/';
const contract = '0x972b71b5a59053062c95e9219ed1e9da0b97efbc';
const hash = value => typeof value === 'string' && /^0x[0-9a-f]{64}$/i.test(value);
const quantity = value => typeof value === 'string' && /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(value);
export function verifyGenesisGate(checkpoint, chain, tip, block) {
  if (checkpoint?.state !== 'projected' || checkpoint.chainId !== 46630 || checkpoint.contract !== contract ||
      !/^[1-9]\d*$/.test(checkpoint.block) || !hash(checkpoint.blockHash)) throw Error('Missing or invalid Genesis checkpoint');
  if (!quantity(chain) || BigInt(chain) !== 46630n || !quantity(tip) || !quantity(block?.number) ||
      BigInt(block.number) !== BigInt(checkpoint.block) || !hash(block.hash) || block.hash.toLowerCase() !== checkpoint.blockHash.toLowerCase()) {
    throw Error('The independent RPC did not confirm this Genesis checkpoint');
  }
  const lag = BigInt(tip) - BigInt(checkpoint.block);
  if (lag < 0n) throw Error('The independent RPC tip is behind the checkpoint');
  return {chainId:46630, checkpoint:checkpoint.block, blockHash:checkpoint.blockHash, observedTip:BigInt(tip).toString(),
    lag:lag.toString(), requirement:'lag < 300', passed:lag < 300n, observedAt:new Date().toISOString()};
}

async function readJSON(url, options={}) {
  const response=await fetch(url,{...options,redirect:'manual',signal:AbortSignal.timeout(15000)});
  if (!response.ok) throw Error('Read failed at '+new URL(url).hostname+' (HTTP '+response.status+')');
  return response.json();
}

async function main() {
  const {checkpoint}=await readJSON(origin+'/api/ecosystem/ownership/refresh');
  if (!/^[1-9]\d*$/.test(checkpoint?.block)) throw Error('No checkpoint to verify');
  const body=[['eth_chainId',[]],['eth_blockNumber',[]],['eth_getBlockByNumber',['0x'+BigInt(checkpoint.block).toString(16),false]]]
    .map(([method,params],i)=>({jsonrpc:'2.0',id:i+1,method,params}));
  const answers=await readJSON(rpc,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});
  if (!Array.isArray(answers) || answers.length !== body.length) throw Error('Unexpected RPC response count');
  const map=new Map(answers.map(response=>[response?.id,response]));
  const values=body.map(({id})=>{
    const response=map.get(id);
    if (response?.jsonrpc !== '2.0' || response.error || response.result==null) throw Error('Independent RPC read failed');
    return response.result;
  });
  const result=verifyGenesisGate(checkpoint,...values);
  console.log(JSON.stringify(result,null,2));
  if (!result.passed) {
    console.error('Refresh Genesis index on main, then rerun this check immediately before rehearsal.');
    process.exitCode=1;
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error=>{console.error(error.message);process.exitCode=1;});
}
