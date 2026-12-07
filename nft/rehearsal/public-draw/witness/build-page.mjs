import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {compileFunction} from 'node:vm';
import {crc32, deflateSync} from 'node:zlib';
import {previewDraw} from './observe.mjs';
import {trenchPlate, record} from '../../catalogue/pair-profile.mjs';
import {anatomyPlate} from '../../catalogue/resident-anatomy.mjs';
import {pairHref} from '../../catalogue/pair-link.mjs';

const precommit = 'https://github.com/introducingai/trenches/blob/3a8ed4cf917a9790c2a90022d4a1b7c1586fd369/nft/rehearsal/public-draw/witness/commitment.json';
const pinnedCommitment = '0x855e71c2f0326c454fda4c770ba6fee7925b96d3810e84b73f2043f0cc771421';
const hash = value => '0x' + createHash('sha256').update(value).digest('hex');
const escape = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const four = id => String(id).padStart(4,'0');

function validate(commitment, rawCommitment, receipt, batch) {
  assert.equal(hash(rawCommitment), pinnedCommitment, 'Published commitment has changed');
  assert.equal(receipt.schema, 'trenches/public-beacon-observation/1');
  assert.equal(receipt.commitmentSha256, pinnedCommitment);
  for (const key of ['chainId','networkHash','round']) assert.equal(receipt[key], commitment[key]);
  assert.deepEqual(commitment.trenchIds, batch.catalogue.trenchIds);
  assert.deepEqual(commitment.residentIds, batch.catalogue.residentIds);
  assert.equal(commitment.catalogueRoot, batch.catalogue.hash);
  assert.match(receipt.signature, /^0x[0-9a-f]{128}$/i);
  assert.equal(hash(Buffer.from(receipt.signature.slice(2),'hex')), receipt.randomness);
  const replay = previewDraw(commitment,receipt.randomness);
  assert.equal(receipt.seed, replay.seed);
  assert.deepEqual(receipt.pairs, replay.pairs);
  assert.equal(receipt.verification.method, 'eth_call');
  assert.equal(receipt.verification.rpc, 'https://rpc.testnet.chain.robinhood.com');
  assert.ok(Number.isSafeInteger(receipt.verification.block) && receipt.verification.block > 0);
  assert.ok(Date.parse(receipt.verification.timestampUTC) >= Date.parse(commitment.scheduledUTC));
  assert.match(receipt.verification.blockHash, /^0x[0-9a-f]{64}$/i);
  assert.match(receipt.verification.callDataKeccak256, /^0x[0-9a-f]{64}$/i);
}

function pngChunk(type,payload) {
  const chunk = Buffer.alloc(12 + payload.length);
  chunk.writeUInt32BE(payload.length);
  chunk.write(type,4,'ascii');
  payload.copy(chunk,8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4,-4)),chunk.length-4);
  return chunk;
}

function rgbaPng({pixels,width,height}) {
  const rgba = Buffer.from(pixels.buffer,pixels.byteOffset,pixels.byteLength);
  assert.equal(rgba.length,width*height*4);
  const row = width*4;
  const scan = Buffer.alloc((row+1)*height);
  for (let y=0; y<height; y++) rgba.copy(scan,y*(row+1)+1,y*row,(y+1)*row);
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(height,4);
  header[8]=8;
  header[9]=6;
  return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),pngChunk('IHDR',header),
    pngChunk('IDAT',deflateSync(scan,{level:9})),pngChunk('IEND',Buffer.alloc(0))]);
}

// The Field distributes the Pair Press renderer as a self-contained worker. Bind
// its message interface directly so cabinet previews use the same mesh and camera.
function reliefRenderer(workerCode) {
  assert.equal(hash(workerCode),'0xb47d40c96af4318e2379f71c058088c88900a90073294808ce98022550776564',
    'Supply the pinned Field release pair-relief-v1.mjs');
  let frame;
  const worker = {postMessage(result){frame=result;}};
  compileFunction(workerCode,['self'],{filename:'pair-relief-v1.mjs'})(worker);
  return id => {
    frame = undefined;
    worker.onmessage({data:{id,width:408,height:300}});
    assert.ok(frame?.pixels,'Could not render textured relief for Trench '+id);
    return 'data:image/png;base64,'+rgbaPng(frame).toString('base64');
  };
}

function checkPlate(plate, record, expected) {
  const metadata = record(plate);
  assert.equal(metadata.name,expected.name);
  assert.equal(metadata.properties.edition,expected.design);
  assert.equal(hash(JSON.stringify(metadata)),expected.metadataHash,'Canonical metadata hash differs');
  assert.equal(hash(plate.svg),expected.imageHash,'Canonical artwork hash differs');
  assert.equal(metadata.image,'data:image/svg+xml;base64,'+Buffer.from(plate.svg).toString('base64'));
  return {...expected,metadata,traits:Object.fromEntries(metadata.attributes.map(a=>[a.trait_type,a.value]))};
}

function definition(label,value) {
  return '<div><dt>'+escape(label)+'</dt><dd>'+escape(value)+'</dd></div>';
}

function figure(kind,label,subtitle,image) {
  return '<figure class="'+kind+'"><div class="frame"><img src="'+image+'" alt="'+escape(label+' · '+subtitle)+'"></div><figcaption><strong>'+
    escape(label)+'</strong><span>'+escape(subtitle)+'</span></figcaption></figure>';
}

function pairCard(pair,field,proofs) {
  const trench = checkPlate(field.trenchPlate(pair.trench,3),field.record,proofs.trench.get(pair.trench));
  const resident = checkPlate(field.anatomyPlate(pair.resident,'gen0-v2'),field.record,proofs.resident.get(pair.resident));
  const href = field.pairHref({trench:pair.trench,resident:pair.resident,catalogue:3,art:'gen0-v2',view:'relief-v1',brief:0});
  const pairLabel='Pair #'+pair.seat;
  return `<article aria-labelledby="seat-${pair.seat}"><div class="head"><h2 id="seat-${pair.seat}">${pairLabel}</h2>
    <a href="${escape(href)}" aria-label="Open ${pairLabel} in Pair Press">Pair Press ↗</a></div><div class="diptych">
    ${figure('trench','Trench #'+four(pair.trench),[trench.traits['Plan family'],trench.traits.Pigment].join(' · '),field.relief(pair.trench))}
    ${figure('resident',resident.traits.Role+' #'+four(pair.resident),[resident.traits.Face,resident.traits['Equipped school']].join(' · '),resident.metadata.image)}
    </div><details><summary>Traits and artwork hashes</summary><dl>
    ${definition('Trench study',trench.traits['Source study'])}${definition('Stone',trench.traits.Stone)}
    ${definition('Resident anatomy',resident.traits.Anatomy)}${definition('Instrument',resident.traits.Instrument)}
    ${definition('Trench metadata SHA-256',trench.metadataHash)}${definition('Trench ground plan SHA-256',trench.imageHash)}
    ${definition('Resident metadata SHA-256',resident.metadataHash)}${definition('Resident portrait SHA-256',resident.imageHash)}
    </dl><a href="${trench.metadata.image}" download="trench-${four(pair.trench)}-plan.svg">Download canonical ground plan</a></details></article>`;
}

export async function buildPage(fieldDir,receiptPath,outputPath) {
  const [worker,rawCommitment,rawReceipt,rawBatch,css] = await Promise.all([
    readFile(resolve(fieldDir,'pair-relief-v1.mjs'),'utf8'), readFile(new URL('./commitment.json',import.meta.url),'utf8'),
    readFile(receiptPath,'utf8'),readFile(new URL('../../batch/receipt.json',import.meta.url),'utf8'),
    readFile(new URL('./witness.css',import.meta.url),'utf8')
  ]);
  const commitment=JSON.parse(rawCommitment), receipt=JSON.parse(rawReceipt), batch=JSON.parse(rawBatch);
  validate(commitment,rawCommitment,receipt,batch);
  const field = {trenchPlate,record,anatomyPlate,pairHref,relief:reliefRenderer(worker)};
  const proofs = Object.fromEntries(['trench','resident'].map(kind => [kind,new Map(batch.pairs.map(p=>[p[kind].design,p[kind]]))]));
  const archive = 'https://api.drand.sh/'+commitment.networkHash+'/public/'+commitment.round;
  const document = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="theme-color" content="#211f20"><title>Public draw witness · The Trenches</title><link rel="stylesheet" href="/rounded-type.css"><style>${css}</style></head>
<body><header><nav aria-label="Project"><a class="wordmark" href="/">The Trenches <span>by Mr G</span></a><a href="/gen0-draw/">Draw rehearsal ↗</a></nav></header>
<main><div class="intro"><p class="eyebrow">Gen 0 · Edition studies</p><h1>Public draw witness</h1>
<p>These four study pairs were assigned by drand round <strong>${receipt.round}</strong>. The edition pools and draw rules were published before the round. No NFTs were minted.</p></div>
<section aria-label="Four preview pairs" class="cabinet">${receipt.pairs.map(pair=>pairCard(pair,field,proofs)).join('\n')}</section>
<section class="record" aria-labelledby="record"><h2 id="record">Draw record</h2>
<p>A read-only call on Robinhood testnet verified the beacon signature at block <a href="https://explorer.testnet.chain.robinhood.com/block/${receipt.verification.block}">${receipt.verification.block}</a>. An NFT batch uses its own contract address and a beacon round set when reservations fill. Its seed and assignments are separate from this preview.</p>
<ul class="links"><li><a href="/gen0-draw/witness.json">Witness receipt</a></li><li><a href="${precommit}">Published commitment ↗</a></li><li><a href="${archive}">Official drand archive ↗</a></li></ul>
<details><summary>Verification details</summary><dl>${definition('Round scheduled (UTC)',commitment.scheduledUTC)}
${definition('Catalogue root',commitment.catalogueRoot)}${definition('Commitment file SHA-256',receipt.commitmentSha256)}
${definition('Beacon randomness',receipt.randomness)}${definition('Preview seed',receipt.seed)}
${definition('Robinhood block hash',receipt.verification.blockHash)}</dl></details></section></main></body></html>\n`;
  await writeFile(outputPath,document);
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const [fieldDir,receiptPath,outputPath]=process.argv.slice(2);
  if (!fieldDir || !receiptPath || !outputPath) throw Error('Usage: node build-page.mjs FIELD_WEB_DIR WITNESS_RECEIPT OUTPUT_HTML');
  await buildPage(fieldDir,receiptPath,outputPath);
  console.log('Wrote witness cabinet to '+outputPath);
}
