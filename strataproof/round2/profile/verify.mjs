import {readFile, stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {authorityOf, chargedBytes, checkNext, checkSignature, messageOf, profile, role, sha, zero} from './standard.mjs';

const round = new URL('../', import.meta.url);
const readJSON = async path => JSON.parse(await readFile(path, 'utf8'));
const byteLimit = 64 * 1024 * 1024;
// This verifier implements exactly the registered SSP1 reader profile.
const readerPin = '79365d5ff110bcf994d9ed8696ead0668767157925b09f9b46166a9bcd446e0c';
function checkedPath(base, relative) {
  if (typeof relative !== 'string' || !/^[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)*$/.test(relative) ||
      relative.split('/').some(part => part === '.' || part === '..')) throw Error('Unexpected fixture path');
  return new URL(relative, base);
}
async function boundedRead(path) {
  const file = await stat(path);
  if (!file.isFile() || file.size > byteLimit) throw Error('Packet exceeds file limit');
  return readFile(path);
}
export async function loadInputs(root = round) {
  const codec = new URL('codec/', root);
  const photos = new URL('photos/', root);
  const [reader, corpus] = await Promise.all([
    readFile(new URL('reader.mjs', codec)), readJSON(new URL('manifest.json', photos)),
  ]);
  if (sha(reader) !== readerPin) throw Error('Unrecognized reader program');
  // Import only the bytes just checked, even if a file changes between reads.
  const module = await import('data:text/javascript;base64,' + reader.toString('base64'));
  if (!Array.isArray(corpus.clips) || corpus.clips.length === 0) throw Error('Missing public reference photographs');
  const identities = [];
  for (const [i, clip] of corpus.clips.entries()) {
    if (!Number.isSafeInteger(clip.width) || !Number.isSafeInteger(clip.height) || clip.width <= 0 ||
        clip.height <= 0 || clip.width * clip.height * 3 > byteLimit) throw Error('Invalid corpus dimensions');
    const rgb = await boundedRead(checkedPath(photos, clip.rgb));
    if (rgb.length !== clip.width * clip.height * 3 || sha(rgb) !== clip.sha256) throw Error('Reference photograph mismatch');
    identities.push({id:clip.id, tokenId:String(2001+i), width:clip.width, height:clip.height, pixelSha256:clip.sha256, rgb});
  }
  if (new Set(identities.map(p => p.id)).size !== identities.length) throw Error('Duplicate corpus identity');
  return {identities, codec, decode:module.decodeStill, readerSha256:sha(reader), readerBytes:reader.length};
}

export async function measurePacket(packet, identity, inputs) {
  if (packet.byteLength < 1 || packet.byteLength > byteLimit) throw Error('Packet outside fixture byte limit');
  const decoded = await inputs.decode(packet);
  if (decoded.width !== identity.width || decoded.height !== identity.height ||
      !Buffer.from(decoded.rgb).equals(identity.rgb)) throw Error('Different pixels or dimensions');
  return {packetSha256:sha(packet), packetBytes:packet.byteLength, readerSha256:inputs.readerSha256, readerBytes:inputs.readerBytes};
}

export function nextClaim(identity, prior, measured, policy) {
  return {
    chainId:policy.chainId, collection:policy.collection, tokenId:identity.tokenId,
    revision:prior ? prior.revision+1 : 0, parent:prior ? messageOf(prior).toString('hex') : zero,
    width:identity.width, height:identity.height, pixelSha256:identity.pixelSha256,
    ...measured, keyId:policy.keyId,
  };
}

export async function acceptEntry(entry, identity, prior, inputs, policy, signer) {
  checkNext(entry.claim, prior, identity, policy);
  checkSignature(entry, signer);
  const packet = await boundedRead(checkedPath(inputs.codec, entry.packetPath));
  const measured = await measurePacket(packet, identity, inputs);
  for (const [key, value] of Object.entries(measured)) {
    if (entry.claim[key] !== value) throw Error('Measurement mismatch: ' + key);
  }
  return entry.claim;
}

export async function replay(root = round) {
  const [inputs, policy, book] = await Promise.all([
    loadInputs(root), readJSON(new URL('profile/policy.json',root)), readJSON(new URL('profile/revisions.json',root)),
  ]);
  if (book.schema !== profile || book.role !== role || policy.schema !== profile ||
      book.domain.chainId !== policy.chainId || book.domain.collection !== policy.collection) throw Error('Wrong profile, role or network');
  const signer = authorityOf(book.authority, policy);
  if (!Array.isArray(book.assets) || book.assets.length !== inputs.identities.length) throw Error('Incomplete public collection');
  const rows = [];
  for (const [i, asset] of book.assets.entries()) {
    const identity = inputs.identities[i];
    if (asset.id !== identity.id || asset.tokenId !== identity.tokenId || asset.width !== identity.width ||
        asset.height !== identity.height || asset.pixelSha256 !== identity.pixelSha256) throw Error('Wrong public asset binding');
    if (!Array.isArray(asset.revisions) || asset.revisions.length < 2) throw Error('Incomplete growth demonstration');
    let prior = null;
    for (const entry of asset.revisions) prior = await acceptEntry(entry,identity,prior,inputs,policy,signer);
    const first = asset.revisions[0].claim;
    rows.push({id:asset.id,tokenId:identity.tokenId,revisions:asset.revisions.length,pixelSha256:identity.pixelSha256,
      head:messageOf(prior).toString('hex'),firstPacketBytes:first.packetBytes,acceptedPacketBytes:prior.packetBytes,
      firstChargedBytes:chargedBytes(first),acceptedChargedBytes:chargedBytes(prior),savedBytes:chargedBytes(first)-chargedBytes(prior)});
  }
  return {verified:true, profile, domain:book.domain, keyId:policy.keyId, assets:rows};
}

async function checkCandidate(tokenId, file) {
  await replay();
  const [inputs, book, policy] = await Promise.all([
    loadInputs(),readJSON(new URL('profile/revisions.json', round)),readJSON(new URL('profile/policy.json', round)),
  ]);
  const asset = book.assets.find(row=>row.tokenId===tokenId), identity=inputs.identities.find(row=>row.tokenId===tokenId);
  if (!asset || !identity) throw Error('Unknown token ID in this reference collection');
  const prior = asset.revisions.at(-1).claim;
  const packet = await boundedRead(resolve(file));
  const measured = await measurePacket(packet,identity,inputs);
  const claim = nextClaim(identity,prior,measured,policy);
  checkNext(claim,prior,identity,policy);
  return {status:'qualified-unsigned',claim,claimSha256:messageOf(claim).toString('hex'),savedBytes:chargedBytes(prior)-chargedBytes(claim)};
}
if (process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1])) {
  try {
    const args = process.argv.slice(2);
    if (args.length && !(args.length===3 && args[0]==='--candidate')) throw Error('Use verify.mjs [--candidate TOKEN_ID PACKET_FILE]');
    console.log(JSON.stringify(args.length ? await checkCandidate(args[1],args[2]) : await replay(),null,2));
  } catch (error) {
    console.error('Representation rejected:',error.message);
    process.exitCode = 1;
  }
}
