export const genesisPath = '/api/ecosystem/genesis';
const official = 'https://rpc.testnet.chain.robinhood.com/';
const publicNode = 'https://robinhood-sepolia-rpc.publicnode.com/';
const headers = {'access-control-allow-origin':'*', 'cache-control':'no-store'};
const reply = (body, status=200) => Response.json(body, {status,headers});
const address = v => typeof v==='string' && /^0x[0-9a-f]{40}$/i.test(v) && !/^0x0{40}$/i.test(v);
const same = (a,b) => address(a) && address(b) && a.toLowerCase()===b.toLowerCase();
const blockNumber = v => typeof v==='string' && /^0x(?:0|[1-9a-f][0-9a-f]*)$/i.test(v);
const hash = v => typeof v==='string' && /^0x[0-9a-f]{64}$/i.test(v);
const one = '1'.padStart(64,'0');
const addr = raw => {
  if (typeof raw!=='string' || !/^0x0{24}[0-9a-f]{40}$/i.test(raw) || !address('0x'+raw.slice(-40))) throw Error('address');
  return '0x'+raw.slice(-40).toLowerCase();
};

// The registered TrenchPair and BoundResident contracts only mint token 1.
export function genesisInputError(request) {
  if (request.method!=='GET') return reply({state:'invalid',error:'Read only'},405);
  const ids = new URL(request.url).searchParams.getAll('tokenId');
  if (ids.length>1 || (ids.length && !/^(0|[1-9]\d{0,77})$/.test(ids[0]))) return reply({state:'invalid',error:'Invalid tokenId'},400);
  if (ids.length && ids[0]!=='1') return reply({state:'unsupported-token',error:'This Genesis specimen contains only token 1'},404);
  return null;
}

class ProviderUnavailable extends Error {}

async function readSnapshot(endpoint, trench, resident, fetcher, signal) {
  let individual = false;
  async function post(body) {
    let res;
    try {
      // The hosted Worker only supports manual/follow. Non-2xx responses are rejected below.
      res = await fetcher(endpoint,{method:'POST',redirect:'manual',signal,
        headers:{'content-type':'application/json','accept':'application/json'},body:JSON.stringify(body)});
    } catch { throw new ProviderUnavailable(signal.aborted?'deadline':'fetch'); }
    if (!res.ok) throw new ProviderUnavailable('http-'+res.status);
    try { return await res.json(); } catch { throw new ProviderUnavailable('response-format'); }
  }
  function value(answer, id) {
    if (answer?.jsonrpc!=='2.0' || answer.id!==id) throw new ProviderUnavailable('response-id');
    if (answer.error || answer.result==null) {
      const code = answer.error?.code;
      throw new ProviderUnavailable(Number.isSafeInteger(code)?'rpc-'+code:'rpc-error');
    }
    return answer.result;
  }
  async function batch(calls) {
    const body = calls.map(([method,params],index)=>({jsonrpc:'2.0',id:index+1,method,params}));
    if (!individual) {
      try {
        const answers = await post(body);
        if (!Array.isArray(answers) || answers.length!==body.length) throw new ProviderUnavailable('batch-format');
        const byId = new Map(answers.map(v=>[v?.id,v]));
        return body.map(({id})=>value(byId.get(id),id));
      } catch (error) {
        if (!(error instanceof ProviderUnavailable) || signal.aborted) throw error;
        individual = true;
      }
    }
    // Some public gateways reject arrays. Stay with this provider and anchor;
    // at most four individual HTTP calls are in flight at any one time.
    const results=[];
    for(let start=0;start<body.length;start+=4) {
      const jobs=body.slice(start,start+4).map(async(call)=>value(await post(call),call.id));
      results.push(...await Promise.all(jobs));
    }
    return results;
  }
  const [chain,snapshot] = await batch([['eth_chainId',[]],['eth_getBlockByNumber',['latest',false]]]);
  if (!blockNumber(chain) || BigInt(chain)!==46630n || !blockNumber(snapshot?.number) || !hash(snapshot.hash)) throw Error('snapshot');
  const pin = {blockHash:snapshot.hash,requireCanonical:true};
  const call = (to,data) => ['eth_call',[{to,data},pin]];
  const code = to => ['eth_getCode',[to,pin]];
  const [holderWord,partnerWord,deskWord,custodianWord,parentWord,locked,trenchCode,residentCode] = await batch([
    call(trench,'0x6352211e'+one),call(trench,'0x6e82e1bd'),call(trench,'0xc12b293c'),
    call(resident,'0x6352211e'+one),call(resident,'0x31fe680d'),call(resident,'0xb45a3c0e'+one),
    code(trench),code(resident)
  ]);
  const holder=addr(holderWord),desk=addr(deskWord),custodian=addr(custodianWord);
  if (!same(addr(partnerWord),resident) || !same(addr(parentWord),trench) || !same(custodian,desk) || locked!=='0x'+one) throw Error('custody');
  const [binding,controllerWord,deskCode,after] = await batch([
    call(desk,'0xfc0c546a'),call(desk,'0x8da5cb5b'),code(desk),['eth_getBlockByNumber',[snapshot.number,false]]
  ]);
  if (!same(addr(controllerWord),holder) || typeof binding!=='string' || !/^0x[0-9a-f]{192}$/i.test(binding) ||
      BigInt('0x'+binding.slice(2,66))!==46630n || !same(addr('0x'+binding.slice(66,130)),trench) ||
      binding.slice(130)!==one || [trenchCode,residentCode,deskCode].some(v=>typeof v!=='string'||!/^0x(?:[0-9a-f]{2})+$/i.test(v))) throw Error('binding');
  if (after?.number!==snapshot.number || after.hash!==snapshot.hash) throw Error('reorg');
  const block=BigInt(snapshot.number).toString();
  const record=(contract,owner,locked)=>({chainId:46630,contract,owner,locked,tokenId:'1',block});
  return {pairContract:trench,residentContract:resident,desk,holder,block,blockHash:snapshot.hash,
    trench:record(trench,holder,false),resident:record(resident,custodian,true)};
}

export async function genesisRecord(request,env,fetcher=fetch) {
  const invalid = genesisInputError(request);
  if (invalid) return invalid;
  const {STRATA_GENESIS_RPC_URL:rpcUrl,STRATA_GENESIS_TRENCH:trench,STRATA_GENESIS_RESIDENT:resident}=env;
  if (!rpcUrl || !trench || !resident) return reply({state:'not-configured'},503);
  let primary;
  try { primary=new URL(rpcUrl); } catch { /* Checked below. */ }
  if (primary?.protocol!=='https:' || !address(trench) || !address(resident) || same(trench,resident))
    return reply({state:'unavailable',reason:'invalid-configuration'},503);
  const endpoints=[...new Set([primary.href,official,publicNode])];
  const cutoff=Date.now()+27000;
  const failures=[];
  for (const [index,endpoint] of endpoints.entries()) {
    // Keep time for a complete second proof if an endpoint stalls. Never mix providers within a proof.
    const remaining=cutoff-Date.now();
    if (remaining<=0) break;
    const budget=index===endpoints.length-1 ? remaining : Math.min(10000,remaining);
    try { return reply(await readSnapshot(endpoint,trench,resident,fetcher,AbortSignal.timeout(budget))); }
    catch (error) {
      if (error instanceof ProviderUnavailable) failures.push(error.message);
      else return reply({state:'unavailable',reason:'inconsistent-custody',error:'Genesis chain evidence unavailable or inconsistent'},503);
    }
  }
  return reply({state:'unavailable',reason:'rpc-unavailable',upstream:failures,error:'Genesis chain evidence unavailable or inconsistent'},503);
}
