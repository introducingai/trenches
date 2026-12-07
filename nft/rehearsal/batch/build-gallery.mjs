import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const site = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';
const explorer = 'https://explorer.testnet.chain.robinhood.com/tx/';
const reference = {
  total: 36225501, transfer: 57204, mint: 728582,
  mintHash: '0x1442c1ce5ff0ce297ef9b62469e2ff05da51e9ff3f736d6b017083e3e208b8cd',
  transferHash: '0x53687ba480b1273bd31829be1a5156b9d7bf7a5c418a3fb044f478b1ecd1b5b4'
};
const count = new Intl.NumberFormat('en-US', {maximumFractionDigits: 0});
const escape = value => String(value).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
})[c]);
const hash = bytes => '0x' + createHash('sha256').update(bytes).digest('hex');

function checkPlate(plate, canonicalRecord, proof) {
  const meta = canonicalRecord(plate);
  assert.equal(meta.properties.edition, proof.design);
  assert.equal(meta.name, proof.name);
  assert.equal(hash(JSON.stringify(meta)), proof.metadataHash, 'Cabinet metadata differs from the minted record');
  assert.equal(hash(plate.svg), proof.imageHash, 'Cabinet SVG differs from the minted artwork');
  assert.equal(meta.image, 'data:image/svg+xml;base64,' + Buffer.from(plate.svg).toString('base64'));
  return meta;
}

function artwork(meta, kind) {
  const traits = Object.fromEntries(meta.attributes.map(a => [a.trait_type, a.value]));
  const serial = String(meta.properties.edition).padStart(4, '0');
  const title = (kind === 'trench' ? 'Trench' : traits.Role) + ' #' + serial;
  const caption = (kind === 'trench' ? [traits['Plan family'], traits.Pigment] :
    [traits.Face, traits['Equipped school']]).filter(Boolean).join(' · ');
  return `<figure><div class="plate"><img decoding="async" src="${meta.image}" alt="${escape(title + ', ' + caption)}"></div>
    <figcaption><strong>${escape(title)}</strong><span>${escape(caption)}</span></figcaption></figure>`;
}

function definition(label, value) {
  return `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`;
}

function pairCard(pair, modules) {
  const {trenchPlate, anatomyPlate, record, pairHref} = modules;
  const trench = checkPlate(trenchPlate(pair.trench.design, 3), record, pair.trench);
  const resident = checkPlate(anatomyPlate(pair.resident.design, 'gen0-v2'), record, pair.resident);
  const href = pairHref({trench: pair.trench.design, resident: pair.resident.design, catalogue: 3, art: 'gen0-v2', view: 'plan', brief: 0});
  return `<article aria-labelledby="pair-${pair.tokenId}"><div class="pair-head"><h3 id="pair-${pair.tokenId}">Pair #${pair.tokenId}</h3>
    <a class="pair-link" href="${escape(new URL(href, site).href)}" aria-label="Open pair ${pair.tokenId} in Pair Press">Pair Press <span aria-hidden="true">↗</span></a></div>
    <div class="diptych">${artwork(trench,'trench')}${artwork(resident,'resident')}</div>
    <details><summary>Mint and artwork proof</summary><dl class="proof">
      ${definition('Paired mint', count.format(pair.mintGas) + ' gas')}${definition('Token-bound account', pair.desk)}
      ${definition('Trench metadata · SHA-256', pair.trench.metadataHash)}${definition('Trench SVG · SHA-256', pair.trench.imageHash)}
      ${definition('Resident metadata · SHA-256', pair.resident.metadataHash)}${definition('Resident SVG · SHA-256', pair.resident.imageHash)}
    </dl></details></article>`;
}

const css = `
:root{color-scheme:dark;--ink:#211f20;--panel:#282528;--bone:#f3ebdc;--muted:#c2bcb4;--rule:#504b4d;--highlight:#d5dbab}
*{box-sizing:border-box}html{background:var(--ink)}body{margin:0;color:var(--bone);font:16px/1.45 "Helvetica Rounded","Arial Rounded MT",ui-rounded,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif}
main,nav{max-width:1152px;margin:auto;padding-inline:clamp(16px,4vw,54px)}header{border-bottom:1px solid var(--rule)}nav{min-height:60px;display:flex;justify-content:space-between;align-items:center;gap:16px}a{color:var(--highlight);text-underline-offset:3px}a:focus-visible,summary:focus-visible{outline:2px solid var(--highlight);outline-offset:3px}nav a{text-decoration:none}nav a:hover,.pair-link:hover{text-decoration:underline}.wordmark{font-weight:750;color:var(--bone)}.wordmark span{font-weight:400;color:var(--muted)}.intro{margin:clamp(24px,4vw,48px) 0 24px}.environment{margin:0 0 6px;color:var(--highlight);font-size:.8rem;letter-spacing:.04em}.intro h1{margin:0 0 8px;font-size:clamp(36px,5.5vw,70px);line-height:1.02;letter-spacing:-.055em}.intro p:last-child{margin:0;max-width:66ch;color:var(--muted)}
h2{font-size:clamp(24px,3vw,36px);line-height:1.1;letter-spacing:-.04em;margin:0 0 .6em}h3{font-size:1.05rem;margin:0}a,summary{touch-action:manipulation}.cabinet{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:20px}.pair-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px}.pair-link{font-size:.86rem;text-decoration:none}.cabinet article{min-width:0;padding:clamp(12px,1.6vw,19px);border:1px solid var(--rule);border-radius:11px;background:var(--panel)}.diptych{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}figure{min-width:0;margin:0}.plate{aspect-ratio:1;background:#201e20;border:1px solid #443f42;border-radius:5px;display:grid;place-items:center;overflow:hidden}.plate img{width:100%;height:100%;display:block;object-fit:contain}figcaption{margin-top:7px}figcaption strong,figcaption span{display:block}figcaption strong{font-size:clamp(.86rem,1.35vw,1.05rem)}figcaption span{font-size:.79rem;color:var(--muted);line-height:1.35}details{margin-top:13px;border-top:1px solid var(--rule);padding-top:6px}summary{cursor:pointer;padding:5px 0;color:var(--highlight);font-size:.86rem}.proof{font-size:.78rem}.proof>div{margin:.6em 0}.proof dt{color:var(--muted)}.proof dd,.hash{font-family:ui-monospace,SFMono-Regular,monospace;overflow-wrap:anywhere;margin:0}
.analysis{margin:clamp(24px,4vw,44px) 0;padding-top:24px;border-top:1px solid var(--rule)}.metrics{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin:1rem 0}.metrics>div{border-left:2px solid var(--highlight);padding-left:12px}.metrics dd{font-size:clamp(21px,2.45vw,34px);font-variant-numeric:tabular-nums;letter-spacing:-.045em;line-height:1.25;margin:0}.metrics dt,.muted,caption{color:var(--muted)}.metrics dt{font-size:.84rem;margin-bottom:3px}.analysis p{max-width:78ch}.breakdown{border-collapse:collapse;font-size:.92rem;width:100%;max-width:660px;font-variant-numeric:tabular-nums}.breakdown th,.breakdown td{border-bottom:1px solid var(--rule);padding:.48rem 0}.breakdown th{font-weight:400;text-align:left}.breakdown td,.breakdown .numeric{text-align:right}.notes{margin:2rem 0 3rem}.notes p{max-width:72ch}.notes .proof{max-width:72ch}
@media(max-width:740px){nav{min-height:48px}.cabinet{grid-template-columns:1fr;gap:12px}.intro{margin:22px 0 18px}.metrics{grid-template-columns:1fr;gap:11px}.metrics>div{display:flex;align-items:baseline;justify-content:space-between;gap:8px}.metrics dt{margin:0}.metrics dd{font-size:21px}.analysis{padding-top:18px}}@media(max-width:365px){main,nav{padding-inline:10px}.cabinet article{padding:10px}.diptych{gap:7px}.intro h1{font-size:34px}}@media print{body{color:#191817;background:#fff}a,.wordmark,.environment,summary{color:#405521}.cabinet article{break-inside:avoid;background:#fff}.muted,.intro p:last-child,figcaption span,.metrics dt{color:#504a4a}.cabinet{gap:10px}.intro{margin:12px 0}.plate{max-height:180px}.analysis{break-before:auto}}
`;

export async function buildGallery(fieldDir, receipt, baseline) {
  assert.equal(receipt.schema, 'trenches/shared-atlas-rehearsal/1');
  assert.equal(Number(receipt.chainId), 31337);
  assert.equal(receipt.transfer.isolationVerified, true);
  const {pairs, gas, atlas} = receipt;
  assert.ok(pairs.length >= 2);
  for (const pair of pairs) {
    assert.ok(Number.isSafeInteger(pair.tokenId) && pair.tokenId > 0);
    assert.ok(Number.isSafeInteger(pair.mintGas) && pair.mintGas > 0);
  }
  assert.ok(pairs.some(pair => pair.tokenId === receipt.transfer.tokenId));
  for (const group of [pairs.map(p => p.tokenId), pairs.map(p => p.trench.design), pairs.map(p => p.resident.design)]) {
    assert.equal(new Set(group).size, pairs.length, 'Duplicate token or design in draw');
  }
  const groups = ['setup','reservations','reveal','totalMint','transfer'];
  for (const key of [...groups, 'total']) assert.ok(Number.isSafeInteger(gas[key]) && gas[key] > 0, key);
  assert.equal(groups.reduce((sum, key) => sum + gas[key], 0), gas.total);
  const totals = Object.fromEntries(groups.map(key => [key, 0]));
  for (const tx of receipt.transactions) {
    assert.ok(Object.hasOwn(totals, tx.group) && Number.isSafeInteger(tx.gasUsed) && tx.gasUsed > 0);
    totals[tx.group] += tx.gasUsed;
  }
  for (const key of groups) assert.equal(totals[key], gas[key], key + ' receipt subtotal mismatch');
  assert.equal(new Set(receipt.transactions.map(tx => tx.hash)).size, receipt.transactions.length);
  assert.equal(gas.publicCanary, reference.total);
  assert.equal(gas.publicCanaryMint, reference.mint);
  assert.equal(pairs.reduce((sum, pair) => sum + pair.mintGas, 0), gas.totalMint);
  const load = name => import(pathToFileURL(resolve(fieldDir,name)).href);
  const [{trenchPlate, record}, {anatomyPlate}, {pairHref}] = await Promise.all([
    load('pair-profile.mjs'), load('resident-anatomy.mjs'), load('pair-link.mjs')
  ]);
  const modules = {trenchPlate, record, anatomyPlate, pairHref};
  assert.equal(baseline.schema, 'trenches/matched-full-media-baseline/1');
  assert.equal(baseline.chainId, receipt.chainId);
  assert.equal(baseline.batch, gas.total);
  assert.equal(baseline.pairs.length, pairs.length);
  const fullArt = {setup: 0, mint: 0, transfer: 0};
  for (const pair of pairs) {
    const old = baseline.pairs.find(item => item.id === pair.tokenId);
    assert.equal(old?.trench, pair.trench.design);
    assert.equal(old.resident, pair.resident.design);
    for (const stage of ['deployment','uploads','mint','transfer']) {
      assert.ok(Number.isSafeInteger(old[stage]) && old[stage] >= 0, 'Invalid matched receipt for ' + stage);
    }
    fullArt.setup += old.deployment + old.uploads;
    fullArt.mint += old.mint;
    fullArt.transfer += old.transfer;
  }
  assert.equal(fullArt.setup + fullArt.mint + fullArt.transfer, baseline.gas);
  assert.equal(baseline.transactions.reduce((sum, tx) => sum + tx.gasUsed, 0), baseline.gas);
  const referenceIssue = fullArt.setup + fullArt.mint;
  const averageIssue = (gas.total - gas.transfer) / pairs.length;
  const averageFullArt = referenceIssue / pairs.length;
  const change = averageIssue - averageFullArt;
  const percent = (Math.abs(change) / averageFullArt * 100).toFixed(1);
  const baselineDownload = Buffer.from(JSON.stringify(baseline, null, 2) + '\n').toString('base64');
  const receiptDownload = Buffer.from(JSON.stringify(receipt, null, 2) + '\n').toString('base64');
  const metric = (label,value) => `<div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`;
  const line = (label,shared,full) => `<tr><th scope="row">${escape(label)}</th><td>${count.format(shared)}</td><td>${full === null ? '—' : count.format(full)}</td></tr>`;
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#211f20"><title>Gen 0 batch cabinet · The Trenches</title><style>${css}</style></head>
<body><header><nav aria-label="Project"><a class="wordmark" href="${site}/">The Trenches <span>by Mr G</span></a><a href="${site}/pairs">Pair Press <span aria-hidden="true">↗</span></a></nav></header>
<main><div class="intro"><p class="environment">Local EVM rehearsal · Chain 31337</p><h1>Gen 0 batch cabinet</h1>
<p>A draw assigned ${pairs.length} Trenches and ${pairs.length} Residents from the study pools. Each image below matches the artwork recovered from its NFT after minting.</p></div>
<section class="cabinet" aria-label="Minted pairs">${pairs.map(pair => pairCard(pair, modules)).join('\n')}</section>
<section class="analysis" aria-labelledby="gas"><h2 id="gas">What each pair cost</h2>
<dl class="metrics">${metric('Setup for this '+pairs.length+'-pair pool',count.format(gas.setup)+' gas')}${metric('Average reservation + mint',count.format((gas.reservations + gas.totalMint) / pairs.length)+' gas')}${metric('Average through mint, including setup',count.format(averageIssue)+' gas')}</dl>
<p>Through mint, the shared atlas used <strong>${count.format(Math.abs(change))} gas ${change <= 0 ? 'less' : 'more'} per pair (${percent}%)</strong> than uploading full artwork separately for the same ${pairs.length} pairs. Both runs minted on a local EVM. The average includes each run’s complete setup and ends before transfer.</p>
<p>With the artwork stored, the paired mint transaction alone averaged <strong>${count.format(gas.totalMint / pairs.length)} gas</strong>, against ${count.format(fullArt.mint / pairs.length)} gas for the same pairs in the full-art run.</p>
<details><summary>Gas by stage</summary><table class="breakdown"><thead><tr><th scope="col">Stage</th><th scope="col" class="numeric">Shared atlas</th><th scope="col" class="numeric">Full artwork</th></tr></thead><tbody>${[['Setup and artwork storage', gas.setup, fullArt.setup],['Reservations',gas.reservations,null],['Reveal',gas.reveal,null],['All paired mints',gas.totalMint,fullArt.mint],['Issuance through mint',gas.total-gas.transfer,referenceIssue],['One transfer',gas.transfer,fullArt.transfer],['Full rehearsal',gas.total,baseline.gas]].map(([k,a,b])=>line(k,a,b)).join('')}</tbody></table></details></section>
<section class="notes" aria-labelledby="evidence"><h2 id="evidence">Artwork and custody</h2>
<p>The contracts reconstructed the cabinet’s ground plans and Gen 0 craft portraits from shared artwork fragments. After the transfer of pair #${receipt.transfer.tokenId}, its Resident stayed locked in the Trench’s account and the recipient gained control. Custody of the other pairs was checked separately.</p>
<details><summary>Draw and atlas records</summary><dl class="proof">${definition('Catalogue commitment',receipt.catalogue.hash)}${definition('Reveal block',count.format(receipt.draw.targetBlock))}${definition('Reveal block hash',receipt.draw.targetBlockHash)}${definition('Draw seed',receipt.draw.seed)}${definition('Unique artwork fragments',count.format(atlas.uniqueFragments))}${definition('Stored fragment bytes',count.format(atlas.storedBytes))}${definition('Fragment bytes referenced by all recipes',count.format(atlas.referencedBytes))}</dl></details>
<p><a data-receipt-url="/gen0-batch.json" download="trenches-gen0-batch-receipt.json" href="data:application/json;base64,${receiptDownload}">Download batch receipt</a> · <a data-receipt-url="/gen0-batch-baseline.json" download="trenches-gen0-full-art-baseline.json" href="data:application/json;base64,${baselineDownload}">Download comparison receipt</a></p>
<p class="muted">The fixed reference pair was Trench #3132 and Captionist #0744 on Robinhood testnet. Its full rehearsal used ${count.format(reference.total)} gas. <a href="${explorer}${reference.mintHash}">Mint receipt</a> · <a href="${explorer}${reference.transferHash}">Transfer receipt</a></p></section></main>
<script>
if (location.origin === '${site}' && location.pathname === '/gen0-batch.html') {
  for (const link of document.querySelectorAll('a[data-receipt-url]')) {
    link.href = link.dataset.receiptUrl;
  }
}
</script></body></html>\n`;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [fieldDir, receiptPath, baselinePath, outputPath] = process.argv.slice(2);
  if (!fieldDir || !receiptPath || !baselinePath || !outputPath) {
    throw Error('Usage: node build-gallery.mjs FIELD_WEB_DIR RECEIPT_JSON BASELINE_JSON OUTPUT_HTML');
  }
  const [receipt, baseline] = await Promise.all([receiptPath, baselinePath].map(async path =>
    JSON.parse(await readFile(path,'utf8'))));
  await writeFile(outputPath, await buildGallery(fieldDir, receipt, baseline));
}
