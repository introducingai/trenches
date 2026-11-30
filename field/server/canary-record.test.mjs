import test from 'node:test';
import assert from 'node:assert/strict';
import {createCanaryReader,canaryRecordPath} from './canary-record.mjs';

const uri = 'data:application/json;base64,'+btoa(JSON.stringify({image:'data:image/svg+xml;base64,'+btoa('<svg/>')}));
const word = n => n.toString(16).padStart(64,'0');
const encoded = '0x'+word(32)+word(uri.length)+Buffer.from(uri).toString('hex').padEnd(Math.ceil(uri.length/32)*64,'0');
const origin = 'https://field.example'+canaryRecordPath;
const req = (kind='trench',method='GET') => new Request(origin+kind,{method});
function mock(override={}) {
  const calls=[];
  const fetch = async (url,options) => {
    assert.equal(url,'https://rpc.mainnet.chain.robinhood.com/');
    assert.equal(options.redirect,'manual');
    const {method,params}=JSON.parse(options.body);
    calls.push([method,params]);
    const responses={eth_chainId:'0x1237',eth_blockNumber:'0x65','0x6352211e':'0x'+word(123),
      '0xb45a3c0e':'0x'+word(0),'0xc87b56dd':encoded,...override};
    return Response.json({jsonrpc:'2.0',id:1,result:responses[method==='eth_call'?params[0].data.slice(0,10):method]});
  };
  return {calls,fetch};
}

test('the storefront reads current ERC-721 metadata and ownership at one pinned block, reusing concurrent reads',async()=>{
  const {calls,fetch}=mock();
  let now=1000;
  const read=createCanaryReader(fetch,()=>now);
  const [a,b]=await Promise.all([read(req()),read(req())]);
  const result=await a.json();
  assert.deepEqual(await b.json(),result);
  assert.equal(a.headers.get('access-control-allow-origin'),'*');
  assert.equal(result.locked,false);assert.equal(result.block,'101');
  assert.equal(result.owner,'0x'+'7b'.padStart(40,'0'));
  assert.equal(result.image,'data:image/svg+xml;base64,'+btoa('<svg/>'));
  assert.equal(calls.length,5);
  for(const [,params] of calls.filter(([method])=>method==='eth_call')) assert.equal(params[1],'0x65');
  now+=61_000;
  await read(req());assert.equal(calls.length,10);
});

test('fixed contract allowlist, strict reads and explicit unavailable state',async()=>{
  const invalid=mock({eth_chainId:'0x1'});
  const read=createCanaryReader(invalid.fetch,Date.now,['https://rpc.mainnet.chain.robinhood.com/']);
  assert.equal((await read(req('x'))).status,404);
  assert.equal((await read(req('trench','POST'))).status,405);
  assert.equal(invalid.calls.length,0);
  assert.equal((await read(req('resident'))).status,503);
  assert.equal(invalid.calls.length,2);
  const broken=mock({'0xc87b56dd':'0xdeadbeef'});
  assert.equal((await createCanaryReader(broken.fetch)(req())).status,503);
  const locked=mock({'0xb45a3c0e':'0x'+word(1)});
  const actual=await (await createCanaryReader(locked.fetch)(req('resident'))).json();
  assert.equal(actual.locked,true);assert.equal(actual.contract,'0xe8e7f47fc9e775e7bddff24f57b17aa951f16e95');
});

test('uses a second verified chain provider after a transport failure',async()=>{
  const {fetch}=mock();let second=0;
  const switched=async(url,options)=>{
    if(url.includes('rpc.mainnet.chain'))return new Response(null,{status:503});
    assert.equal(url,'https://robinhood-rpc.publicnode.com/');second++;
    return fetch('https://rpc.mainnet.chain.robinhood.com/',options);
  };
  const result=await createCanaryReader(switched)(req());
  assert.equal(result.status,200);assert.equal(second,5);
});
