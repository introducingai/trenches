import {confirmReceipt,identifyIssue} from './core.mjs';

const hash=process.argv[2];
if(!/^0x[0-9a-fA-F]{64}$/.test(hash??'')) throw Error('Usage: node inspect.mjs 0xTRANSACTION_HASH');
const endpoint=process.env.RH_TESTNET_RPC||'https://robinhood-sepolia-rpc.publicnode.com';
async function rpc(method,params) {
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},
    body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal:AbortSignal.timeout(30000)});
  if(!response.ok) throw Error('RPC HTTP '+response.status);
  const result=await response.json();
  if(result.error) throw Error(result.error.message);
  return result.result;
}
if(Number(BigInt(await rpc('eth_chainId',[])))!==46630) throw Error('Expected Robinhood testnet');
const tx=await rpc('eth_getTransactionByHash',[hash]);
if(!tx) throw Error('Transaction not found on this node');
const expected=identifyIssue(tx);
console.log(JSON.stringify(await confirmReceipt(rpc,hash,expected),null,2));
