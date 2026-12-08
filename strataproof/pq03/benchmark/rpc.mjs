// Operator-side utilities. This client only permits the read-only methods used by PQ-03.
import {createHash} from 'node:crypto';

const methods = new Set(['eth_call','eth_simulateV1','eth_chainId','eth_getBlockByNumber','eth_getCode']);
export function readOnlyRPC(endpoint) {
  const url = new URL(endpoint);
  if (!['https:','http:'].includes(url.protocol)) throw Error('Expected an HTTP(S) RPC endpoint.');
  let id = 0;
  return async (method,params=[]) => {
    if (!methods.has(method)) throw Error('Unsupported PQ-03 RPC method.');
    const requestId = ++id;
    const response = await fetch(url,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({id:requestId,jsonrpc:'2.0',method,params}),signal:AbortSignal.timeout(45000)});
    if (!response.ok) throw Error(method+' HTTP '+response.status);
    const json = await response.json();
    if (json.id !== requestId || json.error || !Object.hasOwn(json,'result')) {
      throw Error(method+' failed: '+(json.error?.message ?? 'unexpected RPC response'));
    }
    return json.result;
  };
}

export const historical = {address:'0xB758993b30a4Ac00dDd45592551a6d35C33388d6',
  runtimeSha256:'9455212a2d05daf31d2179f0440724bd6be77c5d717cab6c8a1d6c54c766c3a4'};
export async function checkAnchor(rpc,anchor) {
  if (await rpc('eth_chainId',[]) !== '0xb626') throw Error('Expected Robinhood testnet chain 46630.');
  const block = await rpc('eth_getBlockByNumber',[anchor.blockTag,false]);
  if (!block || block.number !== anchor.blockTag || block.hash !== anchor.blockHash) throw Error('Block anchor is not canonical.');
}
export async function checkRuntime(rpc,address,sha,blockTag) {
  const code=await rpc('eth_getCode',[address,blockTag]);
  if (typeof code!=='string'||!/^0x(?:[a-f\d]{2})+$/i.test(code)||
      createHash('sha256').update(Buffer.from(code.slice(2),'hex')).digest('hex')!==sha) {
    throw Error('Deployed runtime differs from its frozen SHA-256.');
  }
}
