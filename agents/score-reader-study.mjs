// Usage: node agents/score-reader-study.mjs responses.json [coder-a.json coder-b.json [resolution.json]]
import {readFile} from 'node:fs/promises';
const args=process.argv.slice(2);
const read=async file=>JSON.parse(await readFile(file,'utf8'));
const allowed=new Set(['physical','guide-only','unsupported','guessed']);
function fail(reason){throw Error(reason);}
async function main(){
  if(![1,3,4].includes(args.length))fail('Supply the closed response record, optionally two coder sheets and a disagreement resolution file.');
  const response=await read(args[0]),r=response.report;
  if(!response.closed||response.completed!==5||r?.rubricVersion!=='production-rooms-3'||r.cueReview.length!==15)fail('Expected the closed five-reader v3 response record.');
  if(args.length===1){
    // Send separate copies of this output to independent coders. It omits the answer key.
    const items=r.cueReview.map(x=>({...x,code:'',reason:''}));
    console.log(JSON.stringify({rubricVersion:r.rubricVersion,items},null,2));return;
  }
  const [a,b,resolution]=await Promise.all(args.slice(1).map(read));
  const ids=new Set(r.cueReview.map(x=>x.item));
  function coding(sheet,complete){
    if(!sheet||sheet.rubricVersion!==r.rubricVersion||!Array.isArray(sheet.items))fail('A coded sheet has the wrong rubric or format.');
    const result=new Map();
    for(const i of sheet.items){
      if(!ids.has(i.item)||result.has(i.item)||!allowed.has(i.code)||typeof i.reason!=='string'||!i.reason.trim())fail('Invalid or duplicate coded item '+i.item);
      result.set(i.item,i);
    }
    if(complete&&result.size!==ids.size)fail('Each independent coder must score all 15 items.');
    return result;
  }
  const left=coding(a,true),right=coding(b,true),decisions=resolution?coding(resolution,false):new Map();
  const rows=r.cueReview.map(x=>{
    const ca=left.get(x.item),cb=right.get(x.item),d=decisions.get(x.item);
    const disagree=ca.code!==cb.code;
    if(!disagree&&d)fail('A consensus item was overridden: '+x.item);
    if(disagree&&!d)fail('Resolve '+x.item+' ('+ca.code+' / '+cb.code+') before scoring.');
    const code=disagree?d.code:ca.code;
    if(x.guessed&&code!=='guessed')fail('An explicit guess cannot receive a cue code: '+x.item);
    const answer=r.choices.find(c=>c.item===x.item);
    if(!answer||typeof answer.match!=='boolean')fail('Missing answer key for '+x.item);
    return {reader:x.reader,item:x.item,family:x.family,match:answer.match,code,qualified:answer.match&&code==='physical',
      codes:[ca.code,cb.code],reasons:[ca.reason,cb.reason],...(d?{resolution:d.reason}:{})};
  });
  const readers=[...new Set(rows.map(r=>r.reader))].map(reader=>({reader,
    supported:rows.filter(r=>r.reader===reader&&r.qualified).length}));
  const families=r.families.map(f=>({...f,supported:rows.filter(r=>r.family===f.family&&r.qualified).length}));
  const qualifiedReaders=readers.filter(r=>r.supported>=2).length;
  console.log(JSON.stringify({rubricVersion:r.rubricVersion,qualifiedReaders,thresholdMet:qualifiedReaders>=4,
    readers,families,makerMatches:r.makerMatches,makerTrials:r.makerTrials,rows},null,2));
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
