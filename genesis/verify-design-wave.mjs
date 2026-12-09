// Verify an unissued Genesis design without assigning it a chain identity.
const hex = bytes => Array.from(bytes, x => x.toString(16).padStart(2, '0')).join('');
const digest = async bytes => hex(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)));

export async function verifyDesignWave(wav, manifest, artHash, table) {
  function expect(condition, field) {
    if (!condition) throw Error('Invalid design WAV ' + field);
  }
  expect(manifest.profile === 'strata/xy-study/1' && manifest.binding === 'unissued-design' &&
    manifest.chainId === null && manifest.collection === null && manifest.tokenId === null &&
    manifest.pairedDesignId === null && manifest.referenceBlock === null, 'release scope');
  const v = new DataView(wav.buffer, wav.byteOffset, wav.byteLength);
  expect(wav.length === 198776 && v.getUint32(0) === 0x52494646 &&
    v.getUint32(4, true) + 8 === wav.length && v.getUint32(8) === 0x57415645, 'RIFF');
  // Chunk order, lengths and padding are canonical.
  expect(v.getUint32(12) === 0x666d7420 && v.getUint32(16, true) === 16 &&
    hex(wav.subarray(20, 36)) === '0100020080bb000000ee020004001000', 'PCM format');
  expect(v.getUint32(36) === 0x73747879 && v.getUint32(40, true) === 2116 &&
    v.getUint32(44) === 0x53545859, 'STXY');
  expect(hex(wav.subarray(48, 80)) === artHash && hex(wav.subarray(80, 112)) === manifest.traceTableSha256 &&
    table.length === 2048 && await digest(table) === manifest.traceTableSha256, 'art/trace commitments');
  const embedded = wav.subarray(112, 2160);
  expect(embedded.every((v, i) => v === table[i]), 'embedded trace');
  expect(v.getUint32(2160) === 0x64617461 && v.getUint32(2164, true) === 196608, 'sample count');
  const pcm = wav.subarray(2168);
  expect(pcm.every((v, i) => v === table[i % table.length]), 'audio samples');
  return new DataView(pcm.buffer, pcm.byteOffset, pcm.byteLength);
}
