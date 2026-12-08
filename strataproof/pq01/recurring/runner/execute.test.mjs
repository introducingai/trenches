import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {createServer} from 'node:net';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {setTimeout as sleep} from 'node:timers/promises';
import {Wallet} from 'ethers';
import {prepareRecurring,checkRecurringReceipts,verifier} from '../core.mjs';
import {executePlan,makeRPC,readJSON,saveOnce} from './execute.mjs';

test('concurrent publishers converge on one fully written transaction record',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'strata-recurring-journal-'));
  try{
    const file=join(dir,'intent.json');
    const entries=await Promise.all(Array.from({length:20},(_,i)=>saveOnce(file,{n:i})));
    assert(entries.every(entry=>entry.n===entries[0].n));
    assert.deepEqual(entries[0],await readJSON(file));
  }finally{await rm(dir,{recursive:true,force:true});}
});
test('interrupt after setup, resume, then replay without any new broadcasts',{skip:!process.env.ANVIL_BIN},async()=>{
  const tmp=await mkdtemp(join(tmpdir(),'strata-recurring-run-'));
  const server=createServer();await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const port=server.address().port;await new Promise(resolve=>server.close(resolve));
  const anvil=spawn(process.env.ANVIL_BIN,['--host','127.0.0.1','--port',String(port),'--chain-id','46630',
    '--gas-limit','60000000','--base-fee','10000000','--gas-price','10000000','--silent'],{stdio:'ignore'});
  const local=makeRPC('http://127.0.0.1:'+port),wallet=Wallet.createRandom();
  const rpc=(method,params)=>method==='eth_gasPrice'?Promise.resolve('0x989680'):local(method,params);
  try{
    for(let i=0;i<120;i++){try{if(await rpc('eth_chainId',[])==='0xb626')break;}catch{}await sleep(30);}
    const runtime=(await readFile(process.env.VERIFIER_HEX||new URL('../../ownership/marketplace/MLDSA65Verifier.runtime.hex',import.meta.url),'utf8')).trim();
    await rpc('anvil_setCode',[verifier,runtime.startsWith('0x')?runtime:'0x'+runtime]);
    await rpc('anvil_setBalance',[wallet.address,'0x' +(1000000000000000n).toString(16)]);
    const block=await rpc('eth_getBlockByNumber',['latest',false]);
    const artifact=JSON.parse(await readFile(new URL('../contracts/artifact.json',import.meta.url)));
    const plan=prepareRecurring({artifact,sender:wallet.address,nonce:0,timestamp:Number(BigInt(block.timestamp)),seed:randomBytes(32)});
    const input={rpc,wallet,dir:tmp,plan,expectedRuntime:artifact.runtimeCodeHash};
    await assert.rejects(executePlan({...input,onReceipt:()=>{throw Error('simulated restart');}}),/simulated restart/);
    assert.equal(BigInt(await rpc('eth_getTransactionCount',[wallet.address,'latest'])),1n);
    const {hashes}=await executePlan(input);
    assert.equal(hashes.length,10);
    const result=await checkRecurringReceipts({rpc,plan,hashes});
    assert.deepEqual(result.impressionIds,[1,2,3,4,5,6,7,8]);
    const replay=await executePlan(input);
    assert.deepEqual(replay.hashes,hashes);
    assert.equal(BigInt(await rpc('eth_getTransactionCount',[wallet.address,'latest'])),10n);
  }finally {anvil.kill();await rm(tmp,{recursive:true,force:true});}
});
