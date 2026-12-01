const glass = document.createElement('div');
glass.className = 'scroll-glass scroll-glass-page';
glass.setAttribute('aria-hidden', 'true');
document.body.append(glass);

const page = document.scrollingElement || document.documentElement;
let pending = false;
function measure() {
  pending = false;
  const offset = page.scrollTop;
  const remaining = page.scrollHeight - page.clientHeight - offset;
  glass.style.setProperty('--glass-top', String(Math.max(0, Math.min(1, offset / 36))));
  glass.style.setProperty('--glass-bottom', String(Math.max(0, Math.min(1, remaining / 36))));
}
function schedule() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(measure);
}
addEventListener('scroll', schedule, { passive: true });
addEventListener('resize', schedule);
addEventListener('pageshow', schedule);
new ResizeObserver(schedule).observe(document.body);
measure();
