const rail = document.querySelector('.field-rail');
if (rail) {
  const button = rail.querySelector('.field-menu');
  const nav = rail.querySelector('nav');
  const mobile = matchMedia('(max-width: 900px)');
  const compact = () => mobile.matches || rail.dataset.embedded === 'true';
  function show(open, restore = false) {
    document.documentElement.classList.toggle('field-compact', compact());
    nav.hidden = compact() && !open;
    button.hidden = !compact();
    button.setAttribute('aria-expanded', String(!nav.hidden));
    if (restore) button.focus();
  }
  show(false);
  rail.dataset.enhanced = 'true';
  mobile.addEventListener('change', () => show(false));
  button.addEventListener('click', () => show(nav.hidden));
  document.addEventListener('pointerdown', event => {
    if (compact() && !nav.hidden && !rail.contains(event.target)) show(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && compact() && !nav.hidden && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      show(false, true);
    }
  });
  nav.addEventListener('click', event => {
    if (compact() && event.target.closest('a')) show(false);
  });
}
