// Keep Strata's wallet and catalogue search available throughout the research room.
import './destinations.mjs';

const room = document.getElementById('proof-round');
const researchOrigin = new URL(room.src).origin;

window.addEventListener('message', event => {
  if (event.origin !== researchOrigin || event.source !== room.contentWindow) return;
  const {type, height} = event.data ?? {};
  if (type !== 'strataproof:round-height' || !Number.isFinite(height) || height <= 0) return;
  const size = Math.max(480, Math.ceil(height)) + 'px';
  if (room.style.height !== size) room.style.height = size;
});
