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
