// Keep Strata's wallet and catalogue search available throughout the research room.
import './destinations.mjs';

const room = document.getElementById('proof-round');
const researchOrigin = new URL(room.src).origin;

window.addEventListener('message', event => {
  if (event.origin !== researchOrigin || event.source !== room.contentWindow) return;
  const {type, height} = event.data ?? {};
  if (type !== 'strataproof:round-height' || !Number.isFinite(height)) return;
  room.style.height = Math.min(12000, Math.max(480, Math.ceil(height))) + 'px';
});
