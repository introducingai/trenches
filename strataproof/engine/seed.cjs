// Install the reviewed proof history once into a fresh Kyun state volume.
// The worker engine and the three-round seed are separately pinned.
const {createHash,randomUUID} = require('node:crypto');
const {spawnSync} = require('node:child_process');
const fs = require('node:fs/promises');
const path = require('node:path');
const digest = value => createHash('sha256').update(value).digest('hex');
const seedPin = 'b6071e219f6a6634729402a95d01e59c9faf27300fb296dc0c9c97d409add569';
function check(ok,message) { if (!ok) throw new Error(message); }
function options(args) {
  const options = {};
  for (let i=0;i<args.length;i+=2) {
    const key=args[i];
    check(['--source','--state','--public'].includes(key) && !options[key] && args[i+1], 'Invalid seed arguments');
    options[key]=args[i+1];
  }
  check(Object.keys(options).length===3,'Usage: seed.cjs --source DIR --state DIR --public DIR');
  return options;
}
async function readOptional(file) {
  try { return await fs.readFile(file); }
  catch(error) { if (error.code==='ENOENT') return null; throw error; }
}
async function put(file,bytes) {
  const dir=path.dirname(file);
  await fs.mkdir(dir,{recursive:true});
  const tmp=path.join(dir,'.seed-'+randomUUID()+'.tmp');
  const fd=await fs.open(tmp,'wx',0o640);
  try { await fd.writeFile(bytes); await fd.sync(); } finally { await fd.close(); }
  await fs.rename(tmp,file);
  const parent=await fs.open(dir,'r');
  try { await parent.sync(); } finally { await parent.close(); }
}
async function receipt(src,hash) {
  check(/^[a-f0-9]{64}$/.test(hash),'Invalid receipt in journal');
  const file=path.join(src,'receipts',hash+'.json');
  const bytes=await fs.readFile(file);
  check(digest(bytes)===hash,'Stored receipt hash mismatch: '+hash);
  return {file,bytes};
}
function overlaps(a,b) { return a===b || a.startsWith(b+path.sep) || b.startsWith(a+path.sep); }
async function main() {
  const opt=options(process.argv.slice(2));
  await fs.mkdir(opt['--state'],{recursive:true});
  await fs.mkdir(opt['--public'],{recursive:true});
  const [src,local,pub]=await Promise.all(['--source','--state','--public'].map(key=>fs.realpath(opt[key])));
  check(!overlaps(local,pub) && !overlaps(src,local) && !overlaps(src,pub),'Use separate source, state and public directories');
  const lock=await fs.open(path.join(local,'writer.lock'),'a',0o600);
  try {
    const result=spawnSync('flock',['-n','-E','75','3'],{stdio:['ignore','ignore','inherit',lock.fd]});
    check(result.status===0,'Could not obtain state lock; ensure util-linux flock is available and stop the other writer');
    const snapshot=await fs.readFile(path.join(src,'journal.json'));
    check(digest(snapshot)===seedPin,'Starter snapshot differs from the pinned three-round release');
    const seed=JSON.parse(snapshot);
    const journal=path.join(local,'journal.json');
    const prior=await readOptional(journal);
    if (prior) {
      const history=JSON.parse(prior);
      check(history.schema===seed.schema && history.engine===seed.engine && history.campaign===seed.campaign &&
        Array.isArray(history.rounds),'Existing state belongs to another engine');
      for (const [i,round] of history.rounds.entries()) {
        const common=seed.rounds[i];
        check(round.number===i+1 && Array.isArray(round.jobs) && (!common || round.seed===common.seed),
          'Existing round differs from release');
        for (const job of round.jobs) {
          if (job.receipt) {
            if (common) check(common.jobs.find(row=>row.id===job.id)?.receipt.sha256===job.receipt.sha256,
              'Existing job differs from release');
            await receipt(local,job.receipt.sha256);
          } else check(job.status!=='sealed','Missing sealed evidence');
        }
      }
      console.log('Existing campaign retained.'); return;
    }
    const entries=[];
    for (const round of seed.rounds) {
      for (const job of round.jobs) {
        const hash=job.receipt.sha256;
        const item=await receipt(src,hash);
        entries.push({hash,...item});
      }
    }
    // Verify every final-round receipt. The replay CLI also validates every
    // preceding round and required in-round dependency through its hash links.
    for (const job of seed.rounds.at(-1).jobs) {
      const file=path.join(src,'receipts',job.receipt.sha256+'.json');
      const result=spawnSync(process.execPath,[path.join(__dirname,'runner.mjs'),'replay',file],{
        encoding:'utf8',timeout:120000,maxBuffer:512*1024
      });
      check(!result.error && result.status===0,'Starter replay failed: '+(result.stderr || result.error?.message || result.status));
    }
    for (const item of entries) {
      const destination=path.join(local,'receipts',item.hash+'.json');
      const present=await readOptional(destination);
      if (present) check(present.equals(item.bytes),'Conflicting partial seed receipt in state volume');
      else await put(destination,item.bytes);
    }
    await put(journal,snapshot);
    console.log('Installed verified three-round seed. The runner will publish the feed and continue from round four.');
  } finally { await lock.close(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});
