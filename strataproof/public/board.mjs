const snapshotURL = new URL('./results.json', location.href);
const records = document.querySelector('#records');
const metrics = document.querySelector('#metrics');
const foot = document.querySelector('#snapshot-foot');
const origin = document.querySelector('#feed-origin');
const refresh = document.querySelector('#refresh');
const dateFormatter = new Intl.DateTimeFormat(undefined, {
  year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  timeZone: 'UTC', timeZoneName: 'short',
});
let hasRecord = false;
let lastPublication;
let publishedRecord;
let loading = false;

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text !== undefined) element.textContent = text;
  return element;
}

function dateLabel(value) {
  const date = typeof value === 'string' && new Date(value);
  return date && Number.isFinite(date.getTime()) ? dateFormatter.format(date) : null;
}

function link(text, url, className) {
  const anchor = make('a', className, text);
  anchor.href = url;
  return anchor;
}

function liveURL() {
  const value = document.querySelector('meta[name="strata-live-feed"]')?.content?.trim();
  if (!value) return null;
  try {
    const url = new URL(value, document.baseURI);
    if (url.username || url.password) return null;
    if (url.protocol === 'https:' || (url.origin === location.origin && url.protocol === 'http:')) return url;
  } catch { /* An invalid endpoint leaves the bundled snapshot available. */ }
  return null;
}

function assertRecord(record) {
  const states = new Set(['queued', 'running', 'sealed', 'failed']);
  if (record?.schema !== 'strata.proof.fleet/1' || !Array.isArray(record.rounds) ||
      !Number.isSafeInteger(record.targetRounds) || record.targetRounds < 1 ||
      !Array.isArray(record.jobs) || record.rounds.length > record.targetRounds) {
    throw new Error('Unrecognized fleet record');
  }
  const numbers = new Set();
  for (const round of record.rounds) {
    if (!Number.isSafeInteger(round.number) || round.number < 1 || numbers.has(round.number) ||
        !states.has(round.status) || !Array.isArray(round.jobs)) throw new Error('Unrecognized round');
    numbers.add(round.number);
    for (const job of round.jobs) {
      if (typeof job.title !== 'string' || !states.has(job.status)) throw new Error('Unrecognized job');
    }
  }
  return record;
}

async function readRecord(url) {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 6500);
  try {
    const response = await fetch(url, { signal: controller.signal, credentials: 'omit', cache: 'no-cache', referrerPolicy: 'no-referrer' });
    if (!response.ok) throw new Error('Unavailable record');
    return assertRecord(await response.json());
  } finally { window.clearTimeout(timer); }
}

function statusLabel(state) {
  const labels = { queued: 'Queued', sealed: 'Sealed', failed: 'Failed review', running: 'In progress' };
  const badge = make('span', 'state-label', labels[state]);
  badge.dataset.state = state;
  return badge;
}

function addJob(job, base, definitions) {
  const card = make('article', 'job');
  const title = make('div', 'job-title');
  title.append(make('h3', '', job.title), statusLabel(job.status));
  const info = make('div', 'job-info');
  const waiting = { queued: 'Waiting for work to begin.', running: 'The fleet is processing this job.', failed: 'This job did not seal.', sealed: 'The reviewer accepted this result.' };
  info.append(make('p', '', typeof job.summary === 'string' && job.summary ? job.summary : waiting[job.status]));
  const sources = definitions.get(job.id)?.dependsOn;
  if (Array.isArray(sources) && sources.length) {
    const names = sources.map(id => definitions.get(id)?.title || id);
    info.append(make('p', 'inputs', 'Uses ' + names.join(' and ') + '.'));
  }
  const participants = [];
  if (typeof job.proposer === 'string' && job.proposer) participants.push('Proposer · ' + job.proposer);
  if (typeof job.reviewer === 'string' && job.reviewer) participants.push('Reviewer · ' + job.reviewer);
  if (participants.length) info.append(make('p', 'identity', participants.join('  /  ')));
  card.append(title, info);
  const receipt = job.receipt;
  if (receipt && /^[0-9a-f]{64}$/.test(receipt.sha256) && receipt.path === 'receipts/' + receipt.sha256 + '.json') {
    const anchor = link('Receipt JSON', new URL(receipt.path, base), 'receipt-link');
    anchor.setAttribute('aria-label', job.title + ' receipt JSON');
    anchor.append(make('small', 'short-hash', receipt.sha256.slice(0, 10)));
    anchor.title = 'SHA-256 ' + receipt.sha256;
    card.append(anchor);
  }
  return card;
}

function addRound(round, base, opened, definitions) {
  const details = make('details', 'round');
  details.dataset.round = String(round.number);
  details.id = 'round-' + round.number;
  details.open = opened.has(details.id);
  const count = round.jobs.filter(j => j.status === 'sealed').length;
  const summary = make('summary');
  const indicator = make('span', 'disclosure');
  indicator.setAttribute('aria-hidden', 'true');
  summary.append(make('span', 'round-number', 'Round ' + String(round.number).padStart(2, '0')),
    make('span', 'round-jobs', count + ' of ' + round.jobs.length + ' jobs sealed'), statusLabel(round.status), indicator);
  const section = make('div', 'round-content');
  for (const job of round.jobs) section.append(addJob(job, base, definitions));
  if (!round.jobs.length) section.append(make('p', 'notice', 'No jobs recorded for this round yet.'));
  details.append(summary, section);
  return details;
}

function stat(label, value) {
  const item = make('dl', 'stat');
  item.append(make('dt', '', label), make('dd', '', String(value)));
  return item;
}

function render(record, base, sourceText) {
  const publication = base.href + JSON.stringify(record);
  origin.textContent = sourceText;
  if (publication === lastPublication) return;
  const definitions = new Map(record.jobs.map(job => [job.id, job]));
  const ordered = [...record.rounds].sort((a, b) => b.number - a.number);
  const open = new Set([...records.querySelectorAll('details[open]')].map(item => item.id));
  if (!hasRecord && ordered.length) {
    const hashTarget = ordered.find(round => '#round-' + round.number === location.hash);
    open.add('round-' + (hashTarget ?? ordered[0]).number);
  }
  const sealed = record.rounds.filter(round => round.status === 'sealed').length;
  const receipts = record.rounds.reduce((sum, round) => sum + round.jobs.filter(job => job.status === 'sealed').length, 0);
  const workers = new Set(record.jobs.flatMap(job => [job.proposer, job.reviewer]).filter(value => typeof value === 'string' && value));
  metrics.replaceChildren(stat('Rounds sealed', sealed + ' / ' + record.targetRounds),
    stat('Jobs sealed', receipts), stat('Worker roles', workers.size));
  metrics.hidden = false;
  records.replaceChildren(...ordered.map(round => addRound(round, base, open, definitions)));
  if (!ordered.length) records.append(make('p', 'notice', 'The campaign is scheduled. Its first round has yet to start.'));
  const updated = dateLabel(record.updatedAt);
  foot.replaceChildren(make('span', '', updated ? 'Record updated ' + updated : 'Deterministic worker campaign'), link('Full record (JSON)', base));
  foot.hidden = false;
  lastPublication = publication;
  hasRecord = true;
}

async function refreshRecord(forceSnapshot = false) {
  if (loading) return;
  loading = true;
  refresh.disabled = true;
  records.setAttribute('aria-busy', 'true');
  const live = liveURL();
  try {
    if (live) {
      try {
        const record = await readRecord(live);
        render(record, live, 'Runner feed');
        return;
      } catch { /* A captured record is used when the runner is unavailable. */ }
    }
    if (!publishedRecord || forceSnapshot) publishedRecord = await readRecord(snapshotURL);
    render(publishedRecord, snapshotURL, 'Published snapshot');
  } catch {
    origin.textContent = hasRecord ? 'Refresh unavailable · Last loaded record shown' : 'Record unavailable';
    if (!hasRecord) {
      const note = make('p', 'notice', 'The round record could not be loaded. Try refreshing, or ');
      note.append(link('open the JSON record', snapshotURL), '.');
      records.replaceChildren(note);
    }
  } finally {
    loading = false;
    refresh.disabled = false;
    records.setAttribute('aria-busy', 'false');
  }
}

refresh.addEventListener('click', () => refreshRecord(true));
refreshRecord();
if (liveURL()) window.setInterval(() => { if (!document.hidden) refreshRecord(); }, 60000);

async function loadWorkPacket() {
  const command = document.querySelector('#work-command');
  const instructions = document.querySelector('#work-instructions');
  try {
    const url = new URL('/api/work',location.origin);
    const response = await fetch(url, {credentials:'omit',referrerPolicy:'no-referrer'});
    if (!response.ok) throw new Error();
    const {problem, schema} = await response.json();
    if (schema !== 'strata.proof.work/1' || !Number.isSafeInteger(problem?.round) ||
        !/^[0-9a-f]{64}$/.test(problem.seed)) throw new Error();
    const coordinate = problem.round + ' ' + problem.seed;
    instructions.textContent = 'This packet has ' + problem.editionCap + ' impressions. From the extracted kit, create a candidate and check it against the public endpoint.';
    command.textContent = 'node engine/batch-contest.mjs solve ' + coordinate + ' > entry.json\n' +
      'curl -sS -H "Content-Type: application/json" --data-binary @entry.json ' +
      new URL('/api/check',url).href + '\n' +
      'node engine/batch-contest.mjs verify ' + coordinate + ' entry.json';
  } catch {
    instructions.textContent = 'The current work packet is unavailable. The fleet kit still contains the offline scheduler and checker.';
  }
}

const entryForm = document.querySelector('#check-form');
const fileInput = document.querySelector('#entry-file');
const entryStatus = document.querySelector('#entry-status');
const downloadReceipt = document.querySelector('#receipt-download');
let receiptURL;
function clearEntry() {
  downloadReceipt.hidden = true;
  downloadReceipt.removeAttribute('href');
  if (receiptURL) { URL.revokeObjectURL(receiptURL); receiptURL = undefined; }
  entryStatus.textContent = '';
}
fileInput.addEventListener('change', clearEntry);
entryForm.addEventListener('submit', async event => {
  event.preventDefault();
  clearEntry();
  const file = fileInput.files[0];
  if (!file) { entryStatus.textContent = 'Choose a JSON file to check.'; return; }
  if (file.size > 32768) { entryStatus.textContent = 'Choose a JSON file no larger than 32 KiB.'; return; }
  const submitButton = entryForm.querySelector('button');
  fileInput.disabled = submitButton.disabled = true;
  entryStatus.textContent = 'Checking the schedule…';
  try {
    const response = await fetch('/api/check', {method:'POST',headers:{'Content-Type':'application/json'},
      body:file,credentials:'omit',referrerPolicy:'no-referrer'});
    const result = await response.json();
    if (!response.ok) {
      entryStatus.textContent = typeof result.error === 'string' ? result.error : 'The checker could not accept this entry.';
      return;
    }
    const verdict = result.receipt?.verdict;
    if (!['optimal','feasible'].includes(verdict?.qualification) || !Array.isArray(verdict.entries) ||
        !verdict.entries.length || !Number.isSafeInteger(verdict.minimumCalls) || !/^[0-9a-f]{64}$/.test(result.sha256)) throw new Error();
    const best = Math.min(...verdict.entries.map(entry => entry.calls));
    entryStatus.textContent = verdict.qualification === 'optimal' ?
      'Optimal schedule verified. The fewest calls for this edition is ' + verdict.minimumCalls + '.' :
      'Feasible schedule. Your best entry uses ' + best + ' calls. The verified minimum is ' + verdict.minimumCalls + '.';
    receiptURL = URL.createObjectURL(new Blob([JSON.stringify(result,null,2) + '\n'],{type:'application/json'}));
    downloadReceipt.href = receiptURL;
    downloadReceipt.download = 'strataproof-preflight-' + result.sha256.slice(0,12) + '.json';
    downloadReceipt.hidden = false;
  } catch {
    entryStatus.textContent = 'The checker is unavailable. Keep your entry and retry.';
  } finally { fileInput.disabled = submitButton.disabled = false; }
});
loadWorkPacket();
