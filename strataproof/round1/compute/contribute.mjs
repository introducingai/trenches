import {readFile,writeFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {makeEntry,verifyEntry} from '../science/round-one.mjs';

const {values,positionals} = parseArgs({allowPositionals:true, options:{
  input:{type:'string'},output:{type:'string'},name:{type:'string'},strategy:{type:'string',default:'search'}
}});
const [action] = positionals;
const base = 'https://strataproof.z3c4.chatgpt.site/api/proof/round-1';
function ensure(ok,message) { if (!ok) throw Error(message); }

async function remote(path,body) {
  const options = body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {};
  const response = await fetch(base+path,{...options,signal:AbortSignal.timeout(30000)});
  const result = await response.json();
  ensure(response.ok,result.error || 'HTTP '+response.status);
  return result;
}
if (action === 'work') {
  console.log(JSON.stringify(await remote('/work'),null,2));
} else if (action === 'solve') {
  ensure(values.output,'Pass --output PATH for your local candidate.');
  ensure(['literal','starter','search'].includes(values.strategy),'Choose literal, starter or search.');
  const candidate = await makeEntry(values.strategy);
  const receipt = await verifyEntry(candidate);
  await writeFile(values.output,JSON.stringify(candidate)+'\n');
  console.log(JSON.stringify(receipt,null,2));
} else if (['verify','check','submit','pareto'].includes(action)) {
  ensure(values.input,'Pass --input PATH for your own candidate JSON.');
  const candidate=JSON.parse(await readFile(values.input,'utf8'));
  const local=await verifyEntry(candidate);
  if(action==='verify') console.log(JSON.stringify(local,null,2));
  else {
    const publish = action==='submit'||action==='pareto';
    ensure(!publish||values.name,'Provide a public contributor name with --name.');
    const result=await remote('/'+action,publish?
      {candidate,contributor:values.name,publish:true}:{candidate});
    ensure(result.receipt?.entrySha256===local.entrySha256,'The remote and local verification differ.');
    console.log(JSON.stringify(result,null,2));
  }
} else {
  process.stderr.write('Usage: node compute/contribute.mjs work | solve --output entry.json | verify --input entry.json | check --input entry.json | pareto --input entry.json --name NAME | submit --input entry.json --name NAME\n');
  process.exitCode=2;
}
