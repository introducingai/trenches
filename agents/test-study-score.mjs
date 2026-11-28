import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
const scoring=fileURLToPath(new URL('./score-reader-study.mjs',import.meta.url));

test('the offline rubric requires two complete independent codes and resolves disagreements before scoring reader-level matches',async t=>{
  const dir=await mkdtemp(path.join(tmpdir(),'cue-coding-test-'));t.after(()=>rm(dir,{recursive:true,force:true}));
  const items=Array.from({length:15},(_,i)=>({
    item:'R'+(Math.floor(i/3)+1)+'-'+(i%3+1),reader:'R'+(Math.floor(i/3)+1),family:['a','b','c'][i%3],
    guessed:i===14,cue:i===14?'':'Test cue',plan:'/example-plan',print:'/example-print'
  }));
  const families=['a','b','c'].map(family=>({family,trials:5,rawMatches:5}));
  const data={closed:true,completed:5,report:{rubricVersion:'production-rooms-3',cueReview:items,
    choices:items.map(({item})=>({item,match:true})),families,makerMatches:0,makerTrials:20}};
  const save=(name,value)=>writeFile(path.join(dir,name),JSON.stringify(value));
  const run=(...files)=>spawnSync(process.execPath,[scoring,...files.map(f=>path.join(dir,f))],{encoding:'utf8'});
  await save('record',data);
  const sheet=JSON.parse(run('record').stdout);
  assert(!sheet.items.some(i=>'match' in i));
  const grader=i=>({...i,code:i.guessed?'guessed':i.reader==='R5'?'guide-only':'physical',reason:'Test reason.'});
  const a={...sheet,items:sheet.items.map(grader)};
  const b=structuredClone(a);
  b.items[1].code='unsupported';
  await save('a',a);await save('b',b);
  assert.match(run('record','a','b').stderr,/Resolve R1-2/);
  await save('resolution',{...sheet,items:[{...a.items[1],reason:'Test resolution.'}]});
  const scored=JSON.parse(run('record','a','b','resolution').stdout);
  assert.equal(scored.qualifiedReaders,4);assert.equal(scored.thresholdMet,true);
  assert.equal(scored.readers[4].supported,0);
  assert.equal(scored.rows[1].resolution,'Test resolution.');
  b.items.pop();await save('b',b);
  assert.match(run('record','a','b').stderr,/all 15 items/);
});
