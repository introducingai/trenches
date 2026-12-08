const ledger='/api/proof/pq03';
const form=document.querySelector('#pq03-entry');
const status=document.querySelector('#pq03-status');
const result=document.querySelector('#pq03-entry-result');
const button=form.querySelector('button[type="submit"]');
const sources=document.querySelector('#upstreams');
const repository=form.elements.namedItem('sourceRepository');
function syncSources() {
  repository.required=sources.children.length>0;
  document.querySelector('#add-upstream').disabled=sources.children.length>=12;
}
document.querySelector('#add-upstream').addEventListener('click',()=>{
  const group=document.querySelector('#upstream-template').content.cloneNode(true);
  group.querySelector('.remove-upstream').addEventListener('click',event=>{
    event.currentTarget.closest('fieldset').remove();
    syncSources();
  });
  sources.append(group);
  syncSources();
  sources.lastElementChild.querySelector('input').focus();
});
const standings=document.querySelector('#pq03-standings');
function showRoster(board) {
  const rows=[], ranks=new Map(board.standings.map(row=>[row.address,row]));
  const display=value=>Number.isFinite(value)?value.toLocaleString('en-US',{maximumFractionDigits:2}):'—';
  const entries=[...board.entries].sort((a,b)=>(ranks.get(a.address)?.rank??Infinity)-(ranks.get(b.address)?.rank??Infinity));
  for(const entry of entries) {
    if(!/^0x[0-9a-f]{40}$/i.test(entry.address))continue;
    const r=ranks.get(entry.address), row=document.createElement('tr');
    const name=document.createElement('a');name.href='https://explorer.testnet.chain.robinhood.com/address/'+entry.address;
    name.textContent=entry.name||entry.address.slice(0,10)+'…';
    const first=document.createElement('th');first.scope='row';first.append(name);row.append(first);
    const role=entry.role==='prior-art'?'Prior art by '+entry.author:entry.prizeEligible===false?'Studio comparator':'Entrant';
    for(const value of [entry.operator+' · '+role,display(r?.rank),display(r?.meanVerificationGas),display(r?.meanSetupGas),display(r?.adjustedGasPerVerification)]) {
      const cell=document.createElement('td');cell.textContent=value;row.append(cell);
    }
    rows.push(row);
  }
  standings.querySelector('tbody').replaceChildren(...rows);
  standings.hidden=rows.length===0;
}
async function refresh() {
  try {
    const reply=await fetch(ledger,{cache:'no-store'});
    if(!reply.ok)throw Error();
    const board=await reply.json();
    if(typeof board.state!=='string'||!Array.isArray(board.entries))throw Error();
    const phase={open:'Registration open',frozen:'Solvers frozen',drawn:'Held-out set drawn',scoring:'Scoring',complete:'Scoring complete'}[board.state];
    if(!phase)throw Error();
    const scope=board.rosterScope==='studio-only'?' · studio-only roster':'';
    status.textContent=phase+' · '+board.entries.length+(board.entries.length===1?' registered solver':' registered solvers')+scope+'.';
    const bar=document.querySelector('#pq03-bar');
    if(board.prizeBar?.state==='ready') {
      const names=board.prizeBar.comparators.filter(c=>board.prizeBar.leaders.includes(c.address)).map(c=>c.name);
      bar.textContent='Held-out benchmark to beat: '+board.prizeBar.adjustedGasPerVerification.toLocaleString('en-US',{maximumFractionDigits:3})+' gas ('+names.join(', ')+').';
    } else {
      bar.textContent=board.prizeBar?.state==='blocked'?'Held-out benchmark unavailable. A required comparator failed qualification.':'The held-out benchmark will appear after all three comparators qualify on the fresh keys.';
    }
    showRoster(board);
    form.hidden=board.state!=='open';
  } catch {
    standings.hidden=true;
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
  const entry={keyMode:fields.get('keyMode'),address:fields.get('address').trim(),runtimeSha256:fields.get('runtimeSha256').trim().toLowerCase(),sourceCommit:fields.get('sourceCommit').trim().toLowerCase()};
  const sourceRepository=fields.get('sourceRepository').trim();
  if(sourceRepository)entry.sourceRepository=sourceRepository;
  if(sources.children.length) {
    entry.upstreams=Array.from(sources.children,group=>{
      const value=name=>group.querySelector('[name="'+name+'"]').value.trim();
      const address=value('comparatorAddress');
      return {author:value('author'),sourceRepository:value('upstreamRepository'),sourceCommit:value('upstreamCommit').toLowerCase(),
        license:value('license'),changes:value('changes'),...(address?{comparatorAddress:address}:{})};
    });
  }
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
