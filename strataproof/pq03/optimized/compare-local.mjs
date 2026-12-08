// Local qualification and public-corpus rehearsal. No key, network RPC or transaction.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {setTimeout as sleep} from 'node:timers/promises';
import {createMeter} from '../benchmark/meter.mjs';

const get=file=>readFile(new URL(file,import.meta.url));
const ref=JSON.parse(await get('../reference/artifact.json')), opt=JSON.parse(await get('artifact.json'));
const input=await get('../corpus/vectors.json'),{cases}=JSON.parse(input);
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const server=createServer().listen(0,'127.0.0.1'); await once(server,'listening');
const {port}=server.address(); await new Promise(resolve=>server.close(resolve));
const anvil=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),
    '--chain-id','46630','--hardfork','cancun','--gas-limit','60000000','--silent'],{stdio:'ignore'});
let startError;anvil.on('error',error=>{startError=error;});
const refAddress='0x0000000000000000000000000000000000000311', optAddress='0x0000000000000000000000000000000000000312';
let id=0;
async function rpc(method,params) {
    const requestId=++id;
    const res=await fetch('http://127.0.0.1:'+port,{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({method,params,jsonrpc:'2.0',id:requestId})});
    const result=await res.json();assert.equal(result.id,requestId);if(result.error)throw Error(result.error.message);
    return result.result;
}
try {
    let ready=false;
    for(let i=0;i<80;i++){if(startError)throw startError;try{await rpc('eth_chainId',[]);ready=true;break;}catch{await sleep(50);}}
    assert(ready,'Anvil failed to start');
    const block=await rpc('eth_getBlockByNumber',['latest',false]);
    const meter=createMeter({blockTag:block.number,rpc:async(method,[tx,tag,overrides])=>
        rpc(method,[tx,tag,{...overrides,[refAddress]:{code:ref.runtime},[optAddress]:{code:opt.runtime}}])});
    const results=[];
    for(const test of cases){
        const a=await meter.measure({address:refAddress,case:test});
        const b=await meter.measure({address:optAddress,case:test});
        assert.equal(a.valid,test.expected,test.id);assert.equal(b.valid,test.expected,test.id);
        results.push({id:test.id,expected:test.expected,referenceGas:a.gas,optimizedGas:b.gas});
    }
    const captionist=results.filter(x=>x.id.startsWith('captionist-'));
    const subtotal=field=>captionist.reduce((sum,x)=>sum+x[field],0);
    assert.equal(captionist.length,6);assert.equal(results.length,21);
    console.log(JSON.stringify({schema:'strata.pq03.optimized-local-check/1',method:'local Cancun fixed STATICCALL meter with temporary runtime overrides',
        corpusSha256:sha(input),runtimeSha256:opt.runtimeSha256,referenceRuntimeSha256:sha(Buffer.from(ref.runtime.slice(2),'hex')),
        passed:results.length,perKeySetupGas:{reference:0,optimized:0},publicCaptionist:{count:6,referenceGas:subtotal('referenceGas'),
            optimizedGas:subtotal('optimizedGas')},cases:results},null,2));
}finally{anvil.kill();}
