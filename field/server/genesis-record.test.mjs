import {test} from 'node:test';
import assert from 'node:assert/strict';
import {genesisRecord} from './genesis-record.mjs';
import {createWorker} from './worker.mjs';

const address=n=>'0x'+String(n).repeat(40);
const word=n=>BigInt(n).toString(16).padStart(64,'0');
const addressWord=n=>address(n).slice(2).padStart(64,'0');
const config={STRATA_GENESIS_RPC_URL:'https://rpc.example.invalid',STRATA_GENESIS_TRENCH:address(1),STRATA_GENESIS_RESIDENT:address(2)};
const req=(query='')=>new Request('https://field.example.invalid/api/ecosystem/genesis'+query);
const hash='0x'+'a'.repeat(64), secondHash='0x'+'b'.repeat(64);

function provider({chain='0xb626',parent=1,holder=4,reorg=false,hashValue=hash,emptyCode=false}={}) {
  return async (_url, options) => {
    assert.equal(options.redirect,'manual');
    const calls=JSON.parse(options.body);
    assert(Array.isArray(calls));
    const answers=calls.map(({id,method,params})=>{
      let result;
      if(method==='eth_chainId') result=chain;
      else if(method==='eth_getBlockByNumber') {
        const changed=reorg&&params[0]!=='latest';
        result={number:'0x2a',hash:changed?secondHash:hashValue};
      } else {
        assert.deepEqual(params[1],{blockHash:hashValue,requireCanonical:true});
        if(method==='eth_getCode')result=emptyCode?'0x':'0x01';
        else{
          assert.equal(method,'eth_call');
          const {to,data}=params[0];
          const values={'0x6352211e':addressWord(to===address(1)?holder:3),'0x6e82e1bd':addressWord(2),
            '0xc12b293c':addressWord(3),'0x31fe680d':addressWord(parent),'0xb45a3c0e':word(1),
            '0xfc0c546a':word(46630)+addressWord(1)+word(1),'0x8da5cb5b':addressWord(holder)};
          result='0x'+values[data.slice(0,10)];
        }
      }
      return {jsonrpc:'2.0',id,result};
    });
    // An RPC may return batch answers in a different order.
    return Response.json(answers.reverse());
  };
}
test('configuration, method and fixed token identity are checked before network access',async()=>{
  const noFetch=()=>assert.fail('Unexpected RPC');
  assert.equal((await genesisRecord(req(),{},noFetch)).status,503);
  assert.equal((await genesisRecord(new Request(req(),{method:'POST'}),config,noFetch)).status,405);
  assert.equal((await genesisRecord(req('?tokenId=x'),config,noFetch)).status,400);
  assert.equal((await genesisRecord(req('?tokenId=1&tokenId=2'),config,noFetch)).status,400);
  const other=await genesisRecord(req('?tokenId=2'),config,noFetch);
  assert.equal(other.status,404);assert.equal((await other.json()).state,'unsupported-token');
});
test('three HTTP requests verify a whole pinned proof, including a change of holder',async()=>{
  for(const holder of [4,5]){
    const read=provider({holder}),batches=[];
    const r=await genesisRecord(req('?tokenId=1'),config,(u,o)=>{batches.push(JSON.parse(o.body));return read(u,o);});
    assert.equal(r.status,200);const p=await r.json();assert.equal(p.holder,address(holder));assert.equal(p.resident.owner,address(3));
    assert.equal(p.block,'42');assert.equal(p.blockHash,hash);assert.deepEqual(batches.map(b=>b.length),[2,8,4]);
  }
});
test('transport failure late in a proof restarts from a new anchor with a fresh provider deadline',async()=>{
  const primary=provider(),backup=provider({holder:5,hashValue:secondHash});const seen=new Map();
  const r=await genesisRecord(req(),config,async(u,o)=>{
    const calls=JSON.parse(o.body);
    if(!seen.has(u))seen.set(u,[]);
    seen.get(u).push(o.signal);
    if(u.startsWith('https://rpc.example.invalid')){
      if((Array.isArray(calls)?calls[0]:calls).method==='eth_call') return Response.json({message:'unavailable'},{status:429});
      return primary(u,o);
    }
    return backup(u,o);
  });
  assert.equal(r.status,200);assert.equal((await r.json()).blockHash,secondHash);
  const [p,b]=[...seen.values()];assert(p.length>=2);assert.equal(b.length,3);assert.notEqual(p[0],b[0]);
});
test('deduplicates endpoints and fails closed when no provider supplies a complete proof',async()=>{
  const urls=[];
  const r=await genesisRecord(req(),{...config,STRATA_GENESIS_RPC_URL:'https://rpc.testnet.chain.robinhood.com'},async(u)=>{
    urls.push(u);return Response.json([{jsonrpc:'2.0',id:2,result:{}}]);
  });
  assert.equal(r.status,503);assert.deepEqual([...new Set(urls)],['https://rpc.testnet.chain.robinhood.com/','https://robinhood-sepolia-rpc.publicnode.com/']);
  const failure=await r.json();assert.equal(failure.reason,'rpc-unavailable');assert.equal(failure.holder,undefined);
});
test('chain, custody, empty runtime and canonical hash mismatches fail without shopping for another verdict',async()=>{
  for(const opts of [{chain:'0x1'},{parent:6},{reorg:true},{emptyCode:true}]){
    const seen=new Set(),read=provider(opts);
    const r=await genesisRecord(req(),config,(u,o)=>{seen.add(u);return read(u,o);});
    assert.equal(r.status,503);assert.equal(seen.size,1);assert.equal((await r.json()).reason,'inconsistent-custody');
  }
});
test('a missing scheduled snapshot falls back to live evidence and never serves token 1 for another id',async(t)=>{
  const read=provider(),urls=[];
  t.mock.method(globalThis,'fetch',(...args)=>{urls.push(args[0]);return read(...args);});
  const worker=createWorker({});const env={...config,STRATA_INDEX_ENABLED:'true',DB:{withSession(){throw Error('D1 unavailable');}}};
  assert.equal((await worker.fetch(req('?tokenId=2'),env)).status,404);assert.equal(urls.length,0);
  const live=await worker.fetch(req(),env);assert.equal(live.status,200);assert.equal((await live.json()).blockHash,hash);assert.equal(urls.length,3);
});

test('an edge that rejects JSON-RPC arrays still verifies the complete proof with individual requests',async()=>{
  const read=provider(),singles=[];
  const result=await genesisRecord(req(),config,async(u,o)=>{
    const request=JSON.parse(o.body);
    if(Array.isArray(request))return Response.json({error:{code:-32600}});
    singles.push(request.method);
    const adapted=await read(u,{...o,body:JSON.stringify([request])});
    return Response.json((await adapted.json())[0]);
  });
  assert.equal(result.status,200);assert.equal((await result.json()).blockHash,hash);assert.equal(singles.length,14);
});

test('an upstream redirect is rejected without following it or exposing a holding',async()=>{
  const result=await genesisRecord(req(),config,async(_,options)=>{
    assert.equal(options.redirect,'manual');
    return new Response(null,{status:307,headers:{location:'https://unexpected.example.invalid'}});
  });
  assert.equal(result.status,503);const body=await result.json();
  assert(body.upstream.every(status=>status==='http-307'));assert.equal(body.holder,undefined);
});
