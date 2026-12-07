const status = document.querySelector('#fleet-status');
const runs = document.querySelector('#runs');
const refresh = document.querySelector('#refresh');
const integer = value => Number.isSafeInteger(value) && value >= 0;
const localTime = value => new Intl.DateTimeFormat('en', {dateStyle:'medium',timeStyle:'short',timeZone:'America/Sao_Paulo'}).format(new Date(value));

async function updateLedger() {
  refresh.disabled = true;
  try {
    const response = await fetch('/api/proof/fleet', {cache:'no-store'});
    if (!response.ok) throw Error();
    const feed = await response.json();
    if (!integer(feed.completed) || feed.limit !== 7 || !Array.isArray(feed.runs) || feed.runs.length !== feed.completed) throw Error();
    const items = feed.runs.map(run => {
      if (!integer(run.ordinal) || !integer(run.optimum) || !/^\/api\/proof\/fleet\/receipts\/[a-f0-9]{64}\.json$/.test(run.receiptUrl)) throw Error();
      const item = document.createElement('li'), link = document.createElement('a');
      link.href = run.receiptUrl;
      link.textContent = 'Commission ' + run.ordinal + ' · ' + run.optimum + ' calls optimal';
      item.append(link,' · '+localTime(run.recordedAt)+' São Paulo');
      return item;
    });
    runs.replaceChildren(...items);
    status.textContent = feed.completed + ' of ' + feed.limit + ' commissions recorded.' +
      (feed.completed < feed.limit && feed.nextEligibleAt ? ' Next eligible run: '+localTime(feed.nextEligibleAt)+' São Paulo.' : '');
  } catch {
    runs.replaceChildren();
    status.textContent = 'Live commission records could not be read. Refresh the ledger to retry.';
  } finally { refresh.disabled = false; }
}
refresh.addEventListener('click',updateLedger);
void updateLedger();
if (new URLSearchParams(location.search).get('embed') === 'strata' && window.parent !== window) {
  document.documentElement.classList.add('embed');
  let height = 0;
  function resize() {
    const next = Math.ceil(document.body.getBoundingClientRect().height);
    if (next > 0 && next !== height) {height = next; window.parent.postMessage({type:'strataproof:round-height',height},'https://strata-market.z3c4.chatgpt.site');}
  }
  new ResizeObserver(resize).observe(document.body);
  window.addEventListener('load',resize); resize();
}

async function showAuthorizationMatch() {
  const label = document.querySelector('#pq-status');
  try {
    const response = await fetch('/api/proof/pq01',{cache:'no-store'});
    if (!response.ok) throw Error('Ledger unavailable');
    const ledger = await response.json();
    if (ledger.state !== 'complete') {
      const descriptions = {unfrozen:'Awaiting the solver freeze.',frozen:'Solvers frozen. Awaiting the scoring seed.',drawn:'The hosted scoring seed has been drawn.',running:'The hosted solvers are running.',checking:'The judge is checking the completed entries.'};
      if (!(ledger.state in descriptions)) throw Error('Unknown phase');
      label.textContent = descriptions[ledger.state];
      return;
    }
    const {actionCount,measured,receiptUrl} = ledger.latest;
    const baseline = measured.find(record => record.strategy === 'per-action');
    const batch = measured.find(record => record.strategy === 'merkle');
    if (!integer(actionCount) || !integer(baseline?.mldsaVerifications) || !integer(batch?.mldsaVerifications) ||
        !/^\/api\/proof\/pq01\/receipts\/[0-9a-f]{64}\.json$/.test(receiptUrl)) throw Error('Incomplete receipt');
    label.textContent = 'Hosted draw: '+actionCount+' actions. '+baseline.mldsaVerifications+' individual checks, '+batch.mldsaVerifications+' batched checks.';
    const link = document.querySelector('#pq-receipt');
    link.href = receiptUrl;
    link.textContent = 'Inspect the hosted receipt';
  } catch {
    label.textContent = 'The live PQ-01 status is unavailable.';
  }
}
void showAuthorizationMatch();
