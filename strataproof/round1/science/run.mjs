import {mkdir,readFile,stat,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {makeEntry,roundOneSpec,verifyEntry,fixtureFrames,rgbaFrames} from './round-one.mjs';

async function main([command,arg,out,...extra]) {
  if(!extra.length && command==='encode' && ['literal','starter','search'].includes(arg)) {
    const candidate=makeEntry(arg);
    const serialized=JSON.stringify(candidate)+'\n';
    if(out) await writeFile(out,serialized);
    else process.stdout.write(serialized);
    return;
  }
  if(!extra.length && command==='verify' && arg && !out) {
    const info=await stat(arg);
    if(!info.isFile() || info.size>210000) throw Error('Candidate must be a JSON file of at most 210,000 bytes');
    const verified=await verifyEntry(JSON.parse(await readFile(arg,'utf8')));
    console.log(JSON.stringify(verified,null,2));return;
  }
  if(!extra.length && command==='fixtures' && arg && !out) {
    await mkdir(arg,{recursive:true});
    for(const clip of roundOneSpec.clips) {
      const raw=rgbaFrames(fixtureFrames(clip.id),Buffer.from(clip.colors.join(''),'hex'));
      await writeFile(join(arg,clip.id+'.rgba'),raw);
    }
    await writeFile(join(arg,'manifest.json'),JSON.stringify(roundOneSpec,null,2)+'\n');
    return;
  }
  if(command==='bench' && !arg) {
    for(const method of ['literal','starter','search']) {
      const receipt=await verifyEntry(makeEntry(method));console.log(JSON.stringify({method,...receipt}));
    }
    return;
  }
  throw Error('Usage: node run.mjs encode literal|starter|search [candidate.json] | verify candidate.json | fixtures OUTDIR | bench');
}
main(process.argv.slice(2)).catch(error=>{console.error(error.message);process.exitCode=1;});
