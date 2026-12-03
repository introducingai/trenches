import { renderRecipe } from '../../../field/web/original-press-v2.mjs';

// The edition builder supplies the pinned archival values from the Field checkpoint.
window.replaySpecimen = async function replaySpecimen() {
  if (!globalThis.crypto?.subtle) throw new Error('Web Crypto is required to check the print.');
  const svg = renderRecipe(ARCHIVE_RECIPE);
  const bytes = new TextEncoder().encode(svg);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  const hash = '0x' + Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
  return { svg, bytes: bytes.length, hash, matched: hash === ARCHIVE_SHA256 && bytes.length === ARCHIVE_BYTES };
};
