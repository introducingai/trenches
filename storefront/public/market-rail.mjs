const rail = document.querySelector('.market-rail');

if (rail) {
  const panel = rail.querySelector('.market-rail-panel');
  const toggle = rail.querySelector('.market-rail-toggle');
  const desktop = matchMedia('(min-width: 901px)');

  function show(open) {
    panel.toggleAttribute('data-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  }

  toggle.hidden = false;
  panel.dataset.enhanced = '';
  panel.addEventListener('pointerenter', event => {
    if (desktop.matches && event.pointerType === 'mouse') show(true);
  });
  panel.addEventListener('pointerleave', event => {
    if (event.pointerType === 'mouse' && !panel.querySelector(':focus-visible')) show(false);
  });
  panel.addEventListener('focusin', event => {
    if (desktop.matches && event.target !== toggle && event.target.matches(':focus-visible')) show(true);
  });
  panel.addEventListener('focusout', event => {
    if (!panel.contains(event.relatedTarget)) show(false);
  });
  panel.addEventListener('keydown', event => {
    if (event.key === 'Escape' && panel.hasAttribute('data-open')) {
      event.preventDefault();
      toggle.focus({preventScroll: true});
      show(false);
    }
  });
  toggle.addEventListener('click', () => show(!panel.hasAttribute('data-open')));
  document.addEventListener('pointerdown', event => {
    if (!panel.contains(event.target)) show(false);
  });
  desktop.addEventListener('change', () => show(false));
}
