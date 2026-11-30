const endpoints = ['https://rpc.mainnet.chain.robinhood.com/', 'https://robinhood-rpc.publicnode.com/'];
const records = new Map([
  ['trench', '0x48da102f2be749e409f3666a2e2e2d0710b9d82c'],
  ['resident', '0xe8e7f47fc9e775e7bddff24f57b17aa951f16e95']
]);
export const canaryRecordPath = '/api/ecosystem/canary/';
const tokenOne = '1'.padStart(64,'0');
const jsonPrefix = 'data:application/json;base64,';

function tokenImage(encoded) {
  // The two known contracts return a single ABI-encoded string.
  if (typeof encoded !== 'string' || encoded.length > 4_000_000 ||
      !/^0x[0-9a-f]+$/i.test(encoded) || BigInt('0x'+encoded.slice(2,66)) !== 32n) throw new Error('Invalid ABI string');
  const length = Number(BigInt('0x'+encoded.slice(66,130)));
  if (!Number.isSafeInteger(length) || length < 1 || length*2 > encoded.length-130) throw new Error('Invalid ABI length');
  const hex = encoded.slice(130,130+length*2);
  const bytes = Uint8Array.from({length},(_,index)=>parseInt(hex.slice(index*2,index*2+2),16));
  const uri = new TextDecoder().decode(bytes);
  if (!uri.startsWith(jsonPrefix)) throw new Error('Unexpected token metadata');
  const metadata = JSON.parse(atob(uri.slice(jsonPrefix.length)));
  if (typeof metadata.image !== 'string' || !/^data:image\/svg\+xml;base64,[A-Za-z0-9+/]+=*$/.test(metadata.image)) throw new Error('Missing token image');
  return metadata.image;
}

export function createCanaryReader(fetcher = fetch, clock = Date.now, origins = endpoints) {
  const cached = new Map();
  async function rpc(origin, method, params, signal) {
    const response = await fetcher(origin, {method:'POST', redirect:'manual', headers:{'content-type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}),signal});
    if (!response.ok) throw new Error('HTTP '+response.status+' '+method);
    const message = await response.json();
    if (message.id !== 1 || message.error || typeof message.result !== 'string') throw new Error('invalid response '+method+' '+String(message?.error?.code || 'shape'));
    return message.result;
  }
  async function readAt(origin,kind) {
    const signal = AbortSignal.timeout(8000);
    const [chain,block] = await Promise.all([rpc(origin,'eth_chainId',[],signal),rpc(origin,'eth_blockNumber',[],signal)]);
    if (BigInt(chain) !== 4663n || !/^0x[0-9a-f]+$/i.test(block)) throw new Error('Wrong network');
    const contract = records.get(kind);
    const call = selector => rpc(origin,'eth_call',[{to:contract,data:selector+tokenOne},block],signal);
    const [owner,locked,uri] = await Promise.all([call('0x6352211e'),call('0xb45a3c0e'),call('0xc87b56dd')]);
    if (!/^0x0{24}[0-9a-f]{40}$/i.test(owner) || !/^0x0{63}[01]$/i.test(locked)) throw new Error('Malformed metadata call');
    return {kind,chainId:4663,contract,tokenId:'1',block:BigInt(block).toString(),owner:'0x'+owner.slice(-40).toLowerCase(),
      locked:BigInt(locked)===1n,image:tokenImage(uri)};
  }
  async function read(kind) {
    for (const origin of origins) {
      try { return await readAt(origin,kind); }
      catch (error) {
        // Log just the fixed provider and failed stage. Never return upstream bodies.
        console.warn('Canary read',new URL(origin).hostname,kind,String(error.message).slice(0,120));
      }
    }
    throw new Error('Read providers unavailable');
  }
  return async function handle(request) {
    const kind = new URL(request.url).pathname.slice(canaryRecordPath.length);
    const headers = {'access-control-allow-origin':'*','cache-control':'no-store'};
    if (!records.has(kind)) return Response.json({error:'Unknown record.'},{status:404,headers});
    if (request.method !== 'GET') return Response.json({error:'Read only.'},{status:405,headers:{...headers,allow:'GET'}});
    let entry = cached.get(kind);
    if (!entry || clock() >= entry.expires) {
      entry = {expires:clock()+60_000, promise:read(kind)};
      cached.set(kind,entry);
    }
    try {
      const result = await entry.promise;
      return Response.json(result,{headers:{...headers,'cache-control':'public, max-age=30'}});
    } catch {
      if (cached.get(kind)===entry) entry.expires=Math.min(entry.expires,clock()+5000);
      return Response.json({error:'The live chain read is temporarily unavailable.'},{status:503,headers:{...headers,'retry-after':'5'}});
    }
  };
}
export const canaryRecord = createCanaryReader();
