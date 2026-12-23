import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {setTimeout as delay} from 'node:timers/promises';
import {Interface,keccak256} from 'ethers';

const [mode,blockArg]=process.argv.slice(2);
if(!['local','robinhood'].includes(mode)||(blockArg&&!/^0x[0-9a-f]+$/i.test(blockArg))) throw Error('Usage: node qualify.mjs local|robinhood [hex-block-number]');
const address='0x0000000000000000000000000000000000000303';
const reference=JSON.parse(await readFile(new URL('./artifact.json',import.meta.url)));
assert.equal(keccak256(reference.runtime),reference.runtimeKeccak256);
const input=await readFile(new URL('../corpus/vectors.json',import.meta.url)), corpus=JSON.parse(input);
const iface=new Interface(reference.abi);
assert.equal(corpus.cases.filter(c=>c.source==='nist-acvp').length,15);
assert.equal(corpus.cases.filter(c=>c.source==='captionist').length,6);
let url='https://rpc.testnet.chain.robinhood.com',child;
let seq=0;
async function rpc(method,params){
    const id=++seq, response=await fetch(url,{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({jsonrpc:'2.0',id,method,params}),signal:AbortSignal.timeout(45000)});
    if(!response.ok)throw Error(method+' HTTP '+response.status);
    const data=await response.json();assert.equal(data.id,id);
    if(data.error)throw Error(method+' '+data.error.message);
    return data.result;
}
try{
    if(mode==='local'){
        const server=createServer().listen(0,'127.0.0.1');await once(server,'listening');
        const {port}=server.address(); await new Promise(resolve=>server.close(resolve));
        url='http://127.0.0.1:'+port;
        child=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),'--chain-id','46630','--hardfork','cancun','--gas-limit','60000000','--silent'],{stdio:'ignore'});
        let startError;child.on('error',error=>{startError=error;});
        let ready=false;
        for(let i=0;i<80;i++){if(startError)throw startError;try{await rpc('eth_chainId',[]);ready=true;break;}catch{await delay(50);}}
        assert(ready,'Anvil failed to start');
    }
    const chainId=Number(BigInt(await rpc('eth_chainId',[])));assert.equal(chainId,46630);
    const block=await rpc('eth_getBlockByNumber',[blockArg||'latest',false]);assert(block?.hash);
    assert.equal(await rpc('eth_getCode',[address,block.number]),'0x','Expected unused override address');
    const code={[address]:{code:reference.runtime}};
    const results=[];
    for(const v of corpus.cases){
        const raw=v.source==='nist-acvp',fn=raw?'verifyRaw':'verify';
        if(!raw)assert(v.message.length===64&&v.context==='');
        const args=(raw?[v.pk,v.message,v.context,v.signature]:[v.pk,v.message,v.signature]).map(x=>'0x'+x);
        const calldata=iface.encodeFunctionData(fn,args);
        const value=await rpc('eth_call',[{to:address,data:calldata,gas:'0x2faf080'},block.number,code]);
        const actual=value==='0x'+'0'.repeat(63)+'1';
        assert(actual||value==='0x'+'0'.repeat(64),'Noncanonical return '+v.id);
        assert.equal(actual,v.expected,v.id);
        results.push({id:v.id,method:fn,calldataKeccak256:keccak256(calldata),expected:v.expected,actual});
    }
    assert.equal((await rpc('eth_getBlockByNumber',[block.number,false])).hash,block.hash,'Block changed during verification');
    console.log(JSON.stringify({schema:'strata.pq03.reference-public-corpus/1',environment:mode,
        evidence:'read-only eth_call with runtime code override at an unused address',chainId,
        rpc:mode==='robinhood'?url:'local Anvil',blockNumber:Number(BigInt(block.number)),blockHash:block.hash,overrideAddress:address,
        corpusSha256:createHash('sha256').update(input).digest('hex'),runtimeKeccak256:reference.runtimeKeccak256,
        passed:results.length,cases:results},null,2));
}finally{child?.kill();}
