const base = new URL('/proof/round-2/', location.origin);
const api = '/api/proof/round-2';
const element = id => document.getElementById(id);
const count = new Intl.NumberFormat('en-US');
const bytes = n => count.format(n) + ' B';
const validBytes = n => Number.isSafeInteger(n) && n >= 0;
const hashPattern = /^[0-9a-f]{64}$/;

function bundled(directory, path) {
  if (typeof path !== 'string' || !/^[a-z\d][a-z\d._/-]*$/i.test(path) || path.includes('..')) {
    throw Error('Invalid asset path.');
  }
  return new URL(directory + '/' + path, base);
}

async function get(url, options) {
  const response = await fetch(url, options);
  if (!response.ok) throw Error('The research resource could not be loaded.');
  return response;
}

async function sha256(data) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', data));
  return Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
}

function setEmbedHeight() {
  if (window.parent === window || new URLSearchParams(location.search).get('embed') !== 'strata') return;
  document.documentElement.classList.add('embed');
  let last = 0, pending = false;
  function measure() {
    pending = false;
    const height = Math.ceil(document.body.getBoundingClientRect().height);
    if (height <= 0 || height === last) return;
    last = height;
    window.parent.postMessage({type:'strataproof:round-height', height}, 'https://strata-market.z3c4.chatgpt.site');
  }
  function queue() {
    if (!pending) { pending = true; requestAnimationFrame(measure); }
  }
  if ('ResizeObserver' in window) new ResizeObserver(queue).observe(document.body);
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue, {once:true});
  measure();
}

function verifyMessage(message, verified = false) {
  const status = element('verification');
  status.dataset.verified = verified ? 'yes' : 'no';
  status.textContent = message;
}

function paint(canvas, width, height, rgb) {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw Error('No canvas reader.');
  canvas.width = width;
  canvas.height = height;
  const image = ctx.createImageData(width, height);
  for (let source = 0, dest = 0; source < rgb.length; source += 3, dest += 4) {
    image.data[dest] = rgb[source];
    image.data[dest+1] = rgb[source+1];
    image.data[dest+2] = rgb[source+2];
    image.data[dest+3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

function credit(clip) {
  const url = new URL(clip.sourceUrl);
  if (url.protocol !== 'https:') throw Error('Invalid source link.');
  const link = document.createElement('a');
  link.href = url.href;
  link.textContent = 'Original photograph';
  element('photo-credit').replaceChildren(document.createTextNode(clip.credit + ' · '), link);
}

function makeOption(clip) {
  const option = document.createElement('option');
  option.value = clip.id;
  option.textContent = clip.title;
  return option;
}

function mountViewer(clips, results) {
  const select = element('photo-select'), preview = element('preview'), plate = element('plate');
  const sourceButton = element('show-source'), recoveredButton = element('show-recovered');
  let selection = 0, verified = false, clip = clips[0], preferred = 'source';
  function show(mode) {
    const recovered = mode === 'recovered' && verified;
    preview.hidden = recovered;
    plate.hidden = !recovered;
    sourceButton.setAttribute('aria-pressed', String(!recovered));
    recoveredButton.setAttribute('aria-pressed', String(recovered));
    element('dimensions').textContent = recovered ? clip.width + ' × ' + clip.height + ' RGB' : 'Source view';
  }
  sourceButton.addEventListener('click', () => { preferred = 'source'; show(preferred); });
  recoveredButton.addEventListener('click', () => { preferred = 'recovered'; show(preferred); });
  select.replaceChildren(...clips.map(makeOption));
  select.disabled = false;
  let reader;
  async function open(id) {
    const token = ++selection;
    clip = clips.find(photo => photo.id === id);
    const current = clip;
    const result = results.find(row => row.id === id);
    verified = false;
    recoveredButton.disabled = true;
    show('source');
    element('photo-title').textContent = current.title;
    preview.src = bundled('photos', current.referencePreview ?? current.preview);
    preview.alt = current.alt || current.title;
    credit(current);
    verifyMessage('Checking the packet against the RGB reference…');
    try {
      if (!result || !hashPattern.test(current.sha256) || result.pixelSha256 !== current.sha256) throw Error();
      reader ??= import('/proof/round-2/codec/reader.mjs');
      const [module, response] = await Promise.all([reader, get(bundled('codec', result.bestPacket))]);
      const packet = new Uint8Array(await response.arrayBuffer());
      if (packet.length !== result.bestPacketBytes || await sha256(packet) !== result.bestPacketSha256) throw Error();
      const {width, height, rgb} = await module.decodeStill(packet);
      if (width !== current.width || height !== current.height ||
          !(rgb instanceof Uint8Array) || rgb.length !== width * height * 3) throw Error();
      const digest = await sha256(rgb);
      if (digest !== current.sha256) throw Error();
      if (token !== selection) return;
      paint(plate, width, height, rgb);
      plate.setAttribute('aria-label', current.alt || current.title);
      verified = true;
      recoveredButton.disabled = false;
      show(preferred);
      verifyMessage('Verified ' + width + ' × ' + height + ' RGB pixels from the ' + bytes(packet.length) + ' packet.', true);
    } catch {
      if (token === selection) verifyMessage('The packet could not be verified in this browser. The source view and offline verifier are available.');
    }
  }
  select.addEventListener('change', () => { void open(select.value); });
  void open(clips[0].id);
}

function renderScores(clips, results) {
  const {totals, clips: scores} = results;
  if (![totals?.baselinePacketBytes,totals?.bestPacketBytes,totals?.readerBytes,totals?.pngBytes,totals?.webpBytes].every(validBytes)) {
    throw Error('The results do not contain complete size observations.');
  }
  const rows = clips.map(clip => {
    const score = scores.find(s => s.id === clip.id);
    if (!score || ![score.baselinePacketBytes,score.bestPacketBytes,score.pngBytes,score.webpBytes].every(validBytes)) throw Error('Incomplete photo results.');
    const row = document.createElement('tr');
    for (const [i, value] of [clip.title,bytes(score.baselinePacketBytes),bytes(score.bestPacketBytes),bytes(score.pngBytes),bytes(score.webpBytes)].entries()) {
      const cell = document.createElement(i ? 'td' : 'th');
      if (!i) cell.scope = 'row';
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  });
  element('score-rows').replaceChildren(...rows);
  element('raw-total').textContent = bytes(totals.baselinePacketBytes);
  element('best-total').textContent = bytes(totals.bestPacketBytes);
  element('reader-total').textContent = bytes(totals.readerBytes);
  element('cost-note').textContent = 'Complete packets across ' + clips.length + ' photographs. The browser supplies DEFLATE for the shared reader. Standard lossless PNG totals ' + bytes(totals.pngBytes) + ' and lossless WebP totals ' + bytes(totals.webpBytes) + '. Both use external decoders.';
}

async function showRecords(clips) {
  const status = element('records-status'), list = element('records-list');
  try {
    const response = await get(api + '/records', {cache:'no-store'});
    const {entries} = await response.json();
    if (!Array.isArray(entries)) throw Error();
    const items = entries.map(record => {
      const clip = clips.find(row => row.id === record.asset);
      if (!clip || !record.verified || clip.sha256 !== record.pixelSha256 || !hashPattern.test(record.packetSha256) ||
          !validBytes(record.packetBytes) || !validBytes(record.referenceBytes) ||
          record.referenceBytes - record.packetBytes !== record.improvementBytes || record.improvementBytes <= 0) throw Error();
      const item = document.createElement('li'), packet = document.createElement('a');
      packet.href = api + '/packet?asset=' + encodeURIComponent(clip.id) + '&sha256=' + record.packetSha256;
      packet.textContent = clip.title + ' · ' + bytes(record.packetBytes);
      item.append(packet, document.createTextNode(' · ' + bytes(record.improvementBytes) + ' saved by ' + record.contributor));
      return item;
    });
    list.replaceChildren(...items);
    status.textContent = items.length
      ? 'These packets beat the published search references. Adopting one for a token requires a separately signed revision.'
      : 'The desk is open for a packet that beats a published reference.';
  } catch {
    status.textContent = 'The live records could not be loaded. Open the public records to retry.';
  }
}

function mountCheck(clips) {
  const form = element('check-form'), select = element('check-photo'), file = element('check-file');
  const status = element('check-status'), button = element('check-button');
  const publishForm = element('publish-form'), publishButton = element('publish-button');
  const publicName = element('public-name'), consent = element('publish-consent'), publishStatus = element('publish-status');
  let checked = null, generation = 0, busy = false;
  select.replaceChildren(...clips.map(makeOption));
  function lock(value) {
    busy = select.disabled = file.disabled = button.disabled = value;
    publishButton.disabled = publicName.disabled = consent.disabled = value;
  }
  function clear() {
    generation++;
    checked = null;
    publishForm.hidden = true;
    publishForm.reset();
    publicName.setCustomValidity('');
    status.textContent = publishStatus.textContent = '';
  }
  function current(packet, clip, token) {
    return generation === token && select.value === clip.id && file.files[0] === packet;
  }
  async function request(route, packet, clip, extraHeaders = {}) {
    const response = await fetch(api + '/' + route + '?asset=' + encodeURIComponent(clip.id), {
      method:'POST', headers:{'Content-Type':'application/octet-stream',...extraHeaders}, body:packet
    });
    let data;
    try { data = await response.json(); } catch { throw Error('The verifier returned an unreadable response.'); }
    if (!response.ok || !data.verified) throw Error(typeof data.error === 'string' ? data.error.slice(0,240) : 'This packet did not pass the verifier.');
    if (data.asset !== clip.id || data.pixelSha256 !== clip.sha256 || data.packetSha256 !== await sha256(await packet.arrayBuffer()) ||
        !validBytes(data.referenceBytes) || data.packetBytes !== packet.size ||
        data.improvementBytes !== data.referenceBytes - data.packetBytes) {
      throw Error('The response did not match this photograph and packet.');
    }
    return data;
  }
  lock(false);
  file.addEventListener('change', clear);
  select.addEventListener('change', clear);
  publicName.addEventListener('input', () => publicName.setCustomValidity(''));
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy) return;
    clear();
    const packet = file.files[0];
    if (!packet) return;
    if (packet.size > 256 * 1024 || !packet.size) {
      status.textContent = 'Choose a nonempty packet no larger than 256 KiB.'; return;
    }
    const clip = clips.find(row => row.id === select.value);
    if (!clip) return;
    const token = generation;
    lock(true);
    status.textContent = 'Checking the uploaded packet…';
    try {
      const data = await request('check', packet, clip);
      if (!current(packet,clip,token)) return;
      const change = data.improvementBytes;
      const comparison = change > 0 ? bytes(change) + ' smaller than the reference.'
        : change < 0 ? bytes(-change) + ' larger than the reference.' : 'Same size as the reference.';
      status.textContent = 'Verified ' + clip.title + '. Packet ' + bytes(data.packetBytes) + '. ' + comparison;
      if (change > 0) {
        checked = {packet,clip,token};
        element('publish-info').textContent = clip.title + ' · ' + bytes(packet.size) + '. The public desk accepts a packet when it also beats the current record.';
        publishForm.hidden = false;
      }
    } catch (error) {
      if (generation === token) status.textContent = error instanceof Error ? error.message : 'The verifier could not complete this check.';
    } finally { lock(false); }
  });
  publishForm.addEventListener('submit', async event => {
    event.preventDefault();
    if (busy || !checked || publishForm.hidden) return;
    const {packet,clip,token} = checked;
    if (!current(packet,clip,token)) { clear(); return; }
    const name = publicName.value.trim();
    if (!/^[a-zA-Z0-9][a-zA-Z0-9 ._-]{0,39}$/.test(name)) {
      publicName.setCustomValidity('Enter a valid public contributor label.');
      publicName.reportValidity();
      return;
    }
    if (!consent.checked) { consent.reportValidity(); return; }
    lock(true);
    publishStatus.textContent = 'Submitting the verified packet…';
    try {
      const data = await request('submit', packet, clip, {'x-strata-publish':'yes','x-strata-contributor':name});
      if (!current(packet,clip,token)) return;
      if (data.accepted === true || data.duplicate === true) {
        if (data.entry?.packetSha256 !== data.packetSha256 || data.entry?.asset !== clip.id ||
            typeof data.entry?.contributor !== 'string') throw Error('The public record did not match this submission.');
        publishStatus.textContent = data.duplicate
          ? 'This packet is already public under ' + data.entry.contributor + '.'
          : 'Published ' + clip.title + ' under ' + data.entry.contributor + '.';
      } else if (data.accepted === false) {
        publishStatus.textContent = typeof data.reason === 'string' ? data.reason : 'Another packet holds the current record.';
      } else { throw Error('The desk did not return a publication decision.'); }
      checked = null;
      publishForm.hidden = true;
      await showRecords(clips);
    } catch (error) {
      if (generation === token) publishStatus.textContent = error instanceof Error ? error.message : 'The desk could not complete this submission.';
    } finally { lock(false); }
  });
}

async function checkContinuityMedia() {
  const button = element('continuity-check');
  const status = element('continuity-status');
  button.disabled = true;
  status.textContent = 'Reading the reference pixels and the JPEG preview…';
  try {
    const receipt = await (await get(bundled('continuity', 'release.json'))).json();
    const names = ['channel-islands.rgb', 'channel-islands-reference.jpg'];
    for (const name of names) {
      const expected = receipt.files[name];
      if (!expected || !/^[0-9a-f]{96}$/.test(expected.sha384)) throw Error('Invalid reference.');
      const data = await (await get(bundled('photos', name))).arrayBuffer();
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-384', data));
      const actual = Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
      if (actual !== expected.sha384 || data.byteLength !== expected.bytes) {
        status.textContent = 'The downloaded bytes differ from the receipt for ' + name + '.';
        return;
      }
    }
    status.textContent = 'Both SHA-384 digests match. This browser checked the RGB pixels and JPEG preview. Use either offline verifier to check signing authority.';
  } catch {
    status.textContent = 'The browser could not complete the check. Retry or use the offline verifier.';
  } finally {
    button.disabled = false;
  }
}
element('continuity-check').addEventListener('click', checkContinuityMedia);

async function start() {
  setEmbedHeight();
  const manifest = await (await get(bundled('photos','manifest.json'))).json();
  const clips = manifest.clips;
  if (!Array.isArray(clips) || clips.length === 0) throw Error();
  mountCheck(clips);
  void showRecords(clips);
  const results = await (await get(bundled('codec','results.json'))).json();
  renderScores(clips, results);
  mountViewer(clips, results.clips);
}
start().catch(() => {
  verifyMessage('The photographic research packet could not be opened. The research kit includes the offline reader.');
  element('cost-note').textContent = 'Measurements could not be loaded. Open the published measurements to retry.';
});
