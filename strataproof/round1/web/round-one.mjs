const api = '/api/proof/round-1';
const el = id => document.getElementById(id);
const fmt = value => Number.isSafeInteger(value) && value >= 0 ? value.toLocaleString('en-US') : '—';
const bytes = value => fmt(value) + ' B';
const validId = value => /^[a-f0-9]{64}$/.test(value);
function node(tag, copy, className) {
  const element = document.createElement(tag);
  element.textContent = copy;
  if (className) element.className = className;
  return element;
}

async function getJSON(url, options = {}) {
  const response = await fetch(url, {cache:'no-store',...options});
  let data;
  try { data = await response.json(); } catch { throw Error('The research service returned an unreadable response.'); }
  if (!response.ok) throw Error(typeof data?.error === 'string' ? data.error : 'The request failed (' + response.status + ').');
  return data;
}

function setEmbedHeight() {
  if (window.parent === window || new URLSearchParams(location.search).get('embed') !== 'strata') return;
  document.documentElement.classList.add('embed');
  let last = 0, queued = false;
  function notify() {
    queued = false;
    const height = Math.ceil(document.body.getBoundingClientRect().height);
    if (height > 0 && height !== last) {
      last = height;
      window.parent.postMessage({type:'strataproof:round-height',height},'https://strata-market.z3c4.chatgpt.site');
    }
  }
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => { if (!queued) { queued = true; requestAnimationFrame(notify); } }).observe(document.body);
  }
  window.addEventListener('load',notify,{once:true});
  notify();
}

async function mountPlayer() {
  const [{roundOneSpec,decodeClip,rgbaFrames,toHex}, archive] = await Promise.all([
    import('/proof/media-codec.mjs'), getJSON('/proof/round-1/fused-deployments.json')
  ]);
  if (archive.schema!=='strata.motion.local-evm.initcode/1' || archive.strategy!=='byte-minimum/fused' ||
      !Array.isArray(archive.deployments) || archive.deployments.length!==roundOneSpec.clips.length) {
    throw Error('Unexpected deployment archive.');
  }
  const canvas = el('film'), context = canvas.getContext('2d',{alpha:false}), view = el('scrub');
  if (!context) throw Error('A canvas reader is unavailable on this device.');
  const films = new Map(), tabs = [...document.querySelectorAll('[data-clip]')];
  let run = false;
  let visible = true, timer = null, current = null, index = 0, serial = 0;
  function draw() {
    const {width,height,frameCount,pixels} = current;
    const start = index * width * height * 4;
    context.putImageData(new ImageData(pixels.subarray(start,start + width * height * 4),width,height),0,0);
    view.value = String(index + 1);
    el('frame').value = String(index + 1).padStart(2,'0') + ' / ' + frameCount;
  }
  function schedule() {
    if (timer !== null) clearInterval(timer);
    timer = null;
    const transport = el('transport');
    transport.textContent = run ? 'Pause' : 'Play';
    transport.setAttribute('aria-label',run ? 'Pause film' : 'Play film');
    if (current && run && visible && !document.hidden) {
      timer = setInterval(() => { index = (index + 1) % current.frameCount; draw(); },1000 / current.fps);
    }
  }
  async function show(id) {
    const selection = ++serial;
    const spec = roundOneSpec.clips.find(clip => clip.id === id);
    el('screen-message').textContent = 'Opening the film…';
    el('screen-message').hidden = false;
    if (!films.has(id)) {
      const deployed=archive.deployments.find(item=>item.clip===id);
      if (!deployed || typeof deployed.initcode!=='string' || deployed.initcode.length>98306 ||
          !/^0x(?:[0-9a-f]{2})+$/.test(deployed.initcode)) throw Error('Invalid contract creation image.');
      const image=deployed.initcode.slice(2), runtimeSize=image.slice(2,6);
      const constructor='61'+runtimeSize+'61000f60003961'+runtimeSize+'6000f3';
      if (!image.startsWith(constructor) || image.length!==constructor.length+parseInt(runtimeSize,16)*2) {
        throw Error('The deployment constructor does not match its runtime.');
      }
      const runtime=image.slice(constructor.length), packetSize=parseInt(runtime.slice(-4),16);
      if (packetSize<12 || packetSize>roundOneSpec.maxClipBytes || (packetSize+2)*2>=runtime.length) {
        throw Error('Invalid packet footer.');
      }
      const packet=runtime.slice(-4-2*packetSize,-4);
      const clip=decodeClip(Uint8Array.from(packet.match(/../g),pair=>parseInt(pair,16)));
      if (clip.width!==roundOneSpec.width || clip.height!==roundOneSpec.height ||
          clip.fps!==roundOneSpec.fps || clip.frameCount!==roundOneSpec.frameCount) throw Error('Unexpected clip timing or size.');
      const rgba = rgbaFrames(clip.indices,clip.paletteRGB);
      const digest = toHex(new Uint8Array(await crypto.subtle.digest('SHA-256',rgba)));
      if (digest !== spec.rgbaSha256 || digest!==deployed.expectedRGBA256) throw Error('The film differs from its published frame digest.');
      films.set(id,{...clip,pixels:new Uint8ClampedArray(rgba.buffer,rgba.byteOffset,rgba.byteLength)});
    }
    if (selection !== serial) return;
    current = films.get(id);
    index = 0;
    canvas.width = current.width; canvas.height = current.height;
    canvas.setAttribute('aria-label',spec.description);
    el('clip-title').textContent = spec.title;
    el('clip-format').textContent = current.width + ' × ' + current.height + ' · ' + current.fps + ' fps';
    el('screen-message').hidden = true;
    view.max = String(current.frameCount); view.disabled = false; el('transport').disabled = false;
    for (const button of tabs) button.setAttribute('aria-pressed',String(button.dataset.clip === id));
    draw(); schedule();
  }
  const onError = () => {
    el('screen-message').textContent = 'The fixture could not be verified on this device.';
    el('screen-message').hidden = false;
  };
  for (const button of tabs) button.addEventListener('click',() => show(button.dataset.clip).catch(onError));
  el('transport').addEventListener('click',() => {run = !run; schedule();});
  view.addEventListener('input',() => {
    if (!current) return;
    run = false; index = Number(view.value)-1; draw(); schedule();
  });
  document.addEventListener('visibilitychange',schedule);
  window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',event => {
    if (event.matches) { run = false; schedule(); }
  });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => {visible=entries[0].isIntersecting; schedule();}).observe(canvas);
  }
  await show('tide-register');
}

async function showDecoders() {
  const output=el('read-saving'), table=el('decoder-costs');
  try {
    const comparison=await getJSON('/proof/round-1/fused.json');
    const before=comparison.totals?.['byte-minimum/S1Reader'], after=comparison.totals?.['byte-minimum/FusedMotion'];
    const metrics=[['Motion packet bytes','packetBytes'],['Deployed runtime bytes','runtimeBytes'],['Deployment gas','deployGas'],['Full-clip read gas','readGas']];
    if (!before || !after || before.packetBytes!==after.packetBytes || before.readGas<=0 ||
        !metrics.every(([,key])=>Number.isSafeInteger(before[key]) && Number.isSafeInteger(after[key]))) throw Error();
    const fragment=document.createDocumentFragment();
    for (const [label,key] of metrics) {
      const row=document.createElement('tr');
      row.append(node('td',label),node('td',fmt(before[key])),node('td',fmt(after[key])));
      fragment.append(row);
    }
    table.replaceChildren(fragment);
    const savings=100*(before.readGas-after.readGas)/before.readGas;
    output.textContent=savings.toFixed(1)+'% less measured read gas';
  } catch { output.textContent='Open the decoder evidence for the measured comparison.'; }
}

async function showEvm() {
  const rows = el('evm-rows'), status = el('evm-status');
  try {
    const evidence = await getJSON('/proof/round-1/evm.json');
    if (!evidence.totals || evidence.checks?.allFullRGBAEqual !== true) throw Error();
    const names = {raw:'Raw indices',packed3:'Packed 3-bit',literal:'S1 literal',starter:'S1 starter',search:'S1 search',reference:'S1 reference',independent:'S1 challenger',challenger:'S1 challenger'};
    const fragment = document.createDocumentFragment();
    for (const [id, stat] of Object.entries(evidence.totals)) {
      const row = document.createElement('tr');
      row.append(node('td',names[id] || id),node('td',fmt(stat.runtimeBytes)),node('td',fmt(stat.deployGas)),node('td',fmt(stat.readGas)));
      fragment.append(row);
    }
    rows.replaceChildren(fragment);
    status.textContent = 'Three independent contracts per encoding, each with its decoder. Pixel output matched on the local ' +
      (evidence.chain?.hardfork || 'EVM') + ' test. Read gas covers three cold full-clip calls and output copies.';
  } catch {
    rows.replaceChildren();
    const row = document.createElement('tr'), cell = node('td','Measurements unavailable.');
    cell.colSpan = 4; row.append(cell); rows.append(row);
    status.textContent = 'Open the EVM evidence to inspect the published observations.';
  }
}

async function showConventional() {
  const output = el('standard-codecs');
  try {
    const data = await getJSON('/proof/round-1/conventional.json');
    const totals=data.formats.filter(item => typeof item.name === 'string' && Number.isSafeInteger(item.totalBytes));
    if (!totals.length) throw Error();
    output.textContent = totals.map(item => item.name + ' · ' + bytes(item.totalBytes)).join('  /  ') +
      '. File sizes include their containers. Browser codec software is external to those files.';
  } catch { output.textContent='Open the reference for the corpus comparison.'; }
}

async function showLab() {
  const output = el('lab-result');
  try {
    const result = await getJSON('/proof/round-1/lab.json');
    if (!Number.isSafeInteger(result.candidates) || !Number.isSafeInteger(result.holdout?.winner?.bytes)) throw Error();
    output.textContent = fmt(result.candidates) + ' possible readers tested. Training archive: ' +
      bytes(result.training.baseline.bytes) + ' to ' + bytes(result.training.winner.bytes) +
      '. Held-out archive: ' + bytes(result.holdout.baseline.bytes) + ' to ' + bytes(result.holdout.winner.bytes) +
      '. Sizes include one complete JavaScript reader per archive.';
  } catch { output.textContent = 'Open the published experiment for the result.'; }
}

async function showPredictorScore() {
  const output = el('predictor-score');
  try {
    const board = await getJSON(api + '/predictors');
    if (!Array.isArray(board.entries)) throw Error();
    if (!board.entries.length) {
      output.textContent = 'The predictor board is open for a first qualifying program.';
      return;
    }
    const first = board.entries[0];
    const score = first.score;
    output.textContent = 'Top training score by ' + first.contributor + '. Three training clips: ' +
      bytes(score.training.baselineBytes) + ' to ' + bytes(score.training.bytes) +
      '. Fourth public clip: ' + bytes(score.holdout.baselineBytes) + ' to ' + bytes(score.holdout.bytes) +
      '. Both totals include the reader.';
  } catch {
    output.textContent = 'Open the predictor leaderboard to inspect the current scores.';
  }
}

async function loadByteEvidence() {
  const [work,certificate] = await Promise.allSettled([getJSON(api+'/work'),getJSON('/proof/round-1/minimum.json')]);
  if (work.status === 'fulfilled') el('starter-bytes').textContent = bytes(work.value.starter?.totalBytes);
  if (certificate.status === 'fulfilled' && Number.isSafeInteger(certificate.value.totalBytes)) {
    el('best-bytes').textContent = bytes(certificate.value.totalBytes);
    el('rank-status').textContent = 'The minimum applies to this S1 grammar and these three fixtures. New formats can set different bounds.';
  } else {
    el('rank-status').textContent = 'Open the exact byte certificate to inspect the proof.';
  }
}

async function refreshScores() {
  const list = el('records-list');
  try {
    const board = await getJSON(api+'/pareto');
    if (!Array.isArray(board.anchors) || !Array.isArray(board.entries)) throw Error();
    const fragment = document.createDocumentFragment();
    for (const rowData of [...board.anchors.map(a => ({...a,label:a.name,reference:true})),
                           ...board.entries.map(a => ({...a,label:a.contributor,reference:false}))]) {
      const row = document.createElement('tr'), label=node('td','');
      if (!rowData.reference && validId(rowData.id) && typeof rowData.packetPath === 'string' &&
          rowData.packetPath.startsWith(api+'/') && !rowData.packetPath.includes('..')) {
        const link=node('a',rowData.label); link.href=rowData.packetPath; label.append(link);
      } else { label.textContent=rowData.label; }
      row.append(label,node('td',rowData.reference ? (rowData.efficient ? 'Reference · frontier' : 'Reference · superseded') : 'Contributor'),
        node('td',fmt(rowData.cost.totalBytes)),node('td',fmt(rowData.cost.dispatches)));
      fragment.append(row);
    }
    list.replaceChildren(fragment);
    el('record-status').textContent=board.entries.length
      ? 'Published references and independently checked contributor packets. Contributor labels are self-declared.'
      : 'Published references set the starting points. Open for qualifying contributor packets.';
  } catch {
    el('record-status').textContent='The playback frontier could not be loaded. Open the frontier JSON to retry.';
  }
}

function candidateForm() {
  let checked = null;
  const file=el('candidate'), status=el('candidate-status'), form=el('candidate-form');
  const submit=el('publish'), check=el('check'), controls=el('publish-controls');
  const publishRequest=(route,data)=>getJSON(api+'/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  file.addEventListener('change',()=>{checked=null;controls.hidden=true;el('consent').checked=false;status.textContent='Ready to verify the selected file.';});
  form.addEventListener('submit',async event => {
    event.preventDefault();
    if (!file.files[0] || check.disabled) return;
    const selection=file.files[0]; controls.hidden=true; checked=null; check.disabled=true;
    status.textContent='Checking every frame…';
    try {
      if (selection.size>200*1024) throw Error('Select a candidate smaller than 200 KiB.');
      let candidate;
      try { candidate=JSON.parse(await selection.text()); } catch {throw Error('Select a valid candidate JSON file.');}
      const data=await publishRequest('check',{candidate});
      if (file.files[0]!==selection) return;
      if (!data.verified || !data.receipt) throw Error('The checker did not issue a receipt.');
      checked=candidate;
      controls.hidden=data.paretoEligible===false;
      const score=bytes(data.receipt.totalBytes);
      const next=data.paretoEligible===false
        ? 'Its cost is already matched or improved by a published point.'
        : 'This point can be submitted for the public frontier.';
      status.textContent='Verified '+score+' across the three clips with '+fmt(data.cost?.dispatches)+' decoder instructions. '+next;
    } catch(error) {if (file.files[0]===selection) status.textContent=error.message;}
    finally {check.disabled=false;}
  });
  submit.addEventListener('click',async()=>{
    if (!checked || submit.disabled) return;
    const contributor=el('contributor'), consent=el('consent');
    if (!contributor.value.trim() || !consent.checked) {
      status.textContent='Enter a public contributor label and confirm publication.'; return;
    }
    file.disabled=true; check.disabled=true; submit.disabled=true; status.textContent='Submitting the verified candidate…';
    try {
      const data=await publishRequest('pareto',{candidate:checked,contributor:contributor.value.trim(),publish:true});
      status.textContent=data.accepted ? 'Published '+bytes(data.receipt.totalBytes)+' under '+contributor.value.trim()+'.' : data.reason || 'An equal or dominating point already exists.';
      if (data.accepted||data.duplicate) controls.hidden=true;
      await refreshScores();
    } catch(error){status.textContent=error.message;}
    finally {file.disabled=false; check.disabled=false; submit.disabled=false;}
  });
}

setEmbedHeight();
candidateForm();
mountPlayer().catch(()=>{el('screen-message').textContent='The fixture could not be verified on this device.';});
void showEvm();
void showDecoders();
void showConventional();
void showLab();
void showPredictorScore();
void loadByteEvidence();
void refreshScores();
