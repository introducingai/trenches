const ledger='/api/proof/pq03';
const form=document.querySelector('#pq03-entry');
const status=document.querySelector('#pq03-status');
const result=document.querySelector('#pq03-entry-result');
const button=form.querySelector('button');
async function refresh() {
  try {
    const reply=await fetch(ledger,{cache:'no-store'});
    if(!reply.ok)throw Error();
    const board=await reply.json();
    if(typeof board.state!=='string'||!Array.isArray(board.entries))throw Error();
    const phase={open:'Registration open',frozen:'Solvers frozen',drawn:'Held-out set drawn',scoring:'Scoring',complete:'Scoring complete'}[board.state];
    if(!phase)throw Error();
    status.textContent=phase+' · '+board.entries.length+(board.entries.length===1?' registered solver':' registered solvers')+'.';
    form.hidden=board.state!=='open';
  } catch {
    status.textContent='Live status unavailable. Open the match ledger to check registration.';
    form.hidden=true;
  }
}
form.addEventListener('submit',async event=>{
  event.preventDefault();
  if(!form.reportValidity())return;
  button.disabled=true;
  result.textContent='Checking the submitted runtime…';
  const fields=new FormData(form);
  const entry={address:fields.get('address').trim(),runtimeSha256:fields.get('runtimeSha256').trim().toLowerCase(),sourceCommit:fields.get('sourceCommit').trim().toLowerCase()};
  const sourceRepository=fields.get('sourceRepository').trim();
  if(sourceRepository)entry.sourceRepository=sourceRepository;
  try {
    const response=await fetch(ledger+'/entries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(entry)});
    const record=await response.json();
    if(!response.ok)throw Error(record.error||'The ledger could not record this entry.');
    result.textContent='Registration confirmed for '+entry.address+'.';
    await refresh();
  } catch(error) {
    result.textContent=error.message+' Check the live ledger before retrying.';
  } finally {
    button.disabled=false;
  }
});
void refresh();
