const rail = document.querySelector('.field-rail');
if (rail) {
  const menu = rail.querySelector('.field-menu');
  const toggle = rail.querySelector('.field-expand');
  const nav = rail.querySelector('nav');
  const mobile = matchMedia('(max-width: 900px)');
  const compact = () => mobile.matches || rail.dataset.embedded === 'true';
  let keyboardInside = false;

  function show(open) {
    rail.dataset.expanded = String(open);
    nav.hidden = compact() && !open;
    menu.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Collapse navigation' : 'Expand navigation');
    toggle.title = toggle.getAttribute('aria-label');
    toggle.querySelector('span').textContent = open ? 'Collapse menu' : 'Expand menu';
  }
  function resetMode() {
    document.documentElement.classList.toggle('field-compact', compact());
    menu.hidden = !compact();
    toggle.hidden = compact();
    keyboardInside = false;
    show(false);
  }

  resetMode();
  rail.dataset.enhanced = 'true';
  mobile.addEventListener('change', resetMode);
  for (const control of [menu, toggle]) {
    control.addEventListener('click', () => show(rail.dataset.expanded !== 'true'));
  }
  rail.addEventListener('pointerenter', event => {
    if (!compact() && event.pointerType === 'mouse') show(true);
  });
  rail.addEventListener('pointerleave', event => {
    if (!compact() && event.pointerType === 'mouse' && !keyboardInside) show(false);
  });
  rail.addEventListener('pointerdown', () => { keyboardInside = false; });
  rail.addEventListener('focusin', event => {
    if (!compact() && event.target.matches(':focus-visible')) {
      keyboardInside = true;
      show(true);
    }
  });
  rail.addEventListener('focusout', event => {
    if (!rail.contains(event.relatedTarget)) {
      keyboardInside = false;
      if (compact() || !rail.matches(':hover')) show(false);
    }
  });
  document.addEventListener('pointerdown', event => {
    if (rail.dataset.expanded === 'true' && !rail.contains(event.target)) show(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && rail.dataset.expanded === 'true' && !document.querySelector('dialog[open]')) {
      event.preventDefault();
      if (compact()) menu.focus();
      show(false);
    }
  });
  nav.addEventListener('click', event => {
    if (compact() && event.target.closest('a')) show(false);
  });
}
