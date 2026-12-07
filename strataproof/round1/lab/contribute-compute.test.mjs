import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,writeFile,rm,access} from 'node:fs/promises';
import {tmpdir,hostname} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {programAt,parseOptions,runSearch} from './contribute-compute.mjs';

const terms=new Set(['firstFrame','zero','left','up','frame','corner','frameLeft','frameUp','frameCorner']);
const corpus = await (async()=>{
  for(const path of ['../science/round-one.mjs','../media-round-corpus/round-one.mjs']){
    const file=fileURLToPath(new URL(path,import.meta.url));
    try{await access(file);return file;}catch{}
  }
  throw Error('Benchmark source missing');
})();
test('global indices are deterministic across nodes, broad and stack-bounded',()=>{
  const seen=new Set();
  for(let i=0;i<3500;i++){
    const p=programAt('studio-1',i);
    assert.deepEqual(p,programAt('studio-1',i));assert.ok(p.length<=15);
    let depth=0;
    for(const t of p){const arity=t==='ifEq'?4:t==='median'?3:terms.has(t)?0:2;assert.ok(depth>=arity);depth+=1-arity;assert.ok(depth<=8);}
    assert.equal(depth,1);seen.add(p.join(' '));
  }
  assert.ok(seen.size>1000);
});
test('resume continues the exact shard; forked state and live ownership are rejected',async()=>{
  const dir=await mkdtemp(join(tmpdir(),'strata-work-'));
  const state=join(dir,'shard.json');
  const opts=parseOptions(['--state',state,'--seed','test','--seconds','15','--trials','12','--shard','1/3','--corpus',corpus]);
  try{
    const first=await runSearch(opts),second=await runSearch(opts);
    assert.equal(first.nextIndex,37); assert.equal(second.nextIndex,73); assert.equal(second.totalSampled,24);
    assert.ok(!Object.hasOwn(second,'publication'));
    const separate=await runSearch({...opts,state:join(dir,'whole.json'),trials:24});
    assert.deepEqual(second.best,separate.best);
    assert.equal(second.independentlyChecked,separate.independentlyChecked);
    await assert.rejects(runSearch({...opts,seed:'different'}),/different rules/);
    await writeFile(state+'.lock',JSON.stringify({host:hostname(),pid:process.pid,id:'current-owner'}));
    await assert.rejects(runSearch(opts),/Another process/);
    const stored=JSON.parse(await readFile(state,'utf8'));assert.equal(stored.sampled,24);
  }finally{await rm(dir,{recursive:true,force:true});}
});
test('limits and shard assignments reject impossible configurations',()=>{
  for(const args of [['--seconds','0'],['--trials','-2'],['--seed','x\n'],['--shard','4/4'],['--shard','0/0'],['--publish','<b>name</b>']])assert.throws(()=>parseOptions(args));
  assert.equal(parseOptions([]).publish,undefined);
});
