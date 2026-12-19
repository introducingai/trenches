#!/usr/bin/env node
import {execFile} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {readFile,writeFile} from 'node:fs/promises';
import {isDeepStrictEqual} from 'node:util';
import {problem,stageIds,runProofStage,runRound} from './round-zero.mjs';

const filename = fileURLToPath(import.meta.url);
const [command, argument] = process.argv.slice(2);

async function separateWorker(stage,previousOutputs) {
  return new Promise((resolve,reject) => {
    const proc = execFile(process.execPath,[filename,'worker',stage],{timeout:10000,maxBuffer:128*1024},
      (err,stdout) => {
        if (err) return reject(err);
        try { resolve(JSON.parse(stdout)); } catch (parseError) { reject(parseError); }
      });
    proc.stdin.on('error', reject);
    proc.stdin.end(JSON.stringify(previousOutputs));
  });
}

if (command === 'worker' && stageIds.includes(argument)) {
  const chunks=[];
  let length=0;
  for await (const chunk of process.stdin) {
    length+=chunk.length;
    if (length>128*1024) throw Error('Worker input exceeds budget');
    chunks.push(chunk);
  }
  const previous = JSON.parse(Buffer.concat(chunks));
  console.log(JSON.stringify(await runProofStage(argument,previous)));
} else if (command === 'run' || command === 'verify') {
  const capture = await runRound({executeStage:separateWorker,onEvent:event=>{
    process.stderr.write(event.at+' '+event.worker+' · '+event.summary+'\n');
  }});
  if (command === 'verify') {
    if (!argument) throw Error('Supply a captured round JSON path');
    const prior = JSON.parse(await readFile(argument,'utf8'));
    if (prior.problemId !== problem.id || !isDeepStrictEqual(capture.result,prior.result)) {
      throw Error('Scientific result mismatch');
    }
    console.log('Reproduced '+capture.result.receiptSha256);
  } else {
    const data = JSON.stringify(capture,null,2)+'\n';
    if (argument) await writeFile(argument,data,{flag:'wx'});
    else process.stdout.write(data);
  }
} else if (command === 'problem') {
  console.log(JSON.stringify(problem,null,2));
} else {
  throw Error('Usage: node run.mjs problem | run [NEW_CAPTURE.json] | verify CAPTURE.json');
}
