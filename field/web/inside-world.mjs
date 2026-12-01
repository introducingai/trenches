const foundryOrigin = 'https://archipelago-foundry.z3c4.chatgpt.site';

if (window.parent !== window) {
  const url = new URL(location.href);
  const referrer = document.referrer ? new URL(document.referrer).origin : '';
  const parentOrigin = location.ancestorOrigins?.[0] ||
    (url.searchParams.get('from') === 'foundry' ? foundryOrigin : referrer);
  if (parentOrigin === location.origin || parentOrigin === foundryOrigin) {
    const close = () => window.parent.postMessage({ type: 'trenches:close-tool' }, parentOrigin);
    const mast = document.querySelector('.field-rail-mast');
    if (mast) {
      // The world toolbar owns the return action. Keep the tool directory and
      // its related pages together on the remaining navigation row.
      mast.classList.add('field-tool-mast');
      mast.querySelector('.field-signature')?.remove();
      const related = document.querySelector('.field-context');
      if (related) mast.append(related);
    }
    document.addEventListener('click', event => {
      const anchor = event.target.closest?.('a[href]');
      if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self') ||
          event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const to = new URL(anchor.href);
      if (to.origin !== location.origin) return;
      if (to.pathname === '/') {
        event.preventDefault();
        close();
        return;
      }
      if (to.pathname === url.pathname && anchor.getAttribute('href').startsWith('#')) return;
      if (/\.[^/]+$/.test(to.pathname) && !to.pathname.endsWith('.html')) return;
      to.searchParams.set('inside', 'world');
      if (parentOrigin === foundryOrigin) to.searchParams.set('from', 'foundry');
      anchor.href = to.href;
    }, true);
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]')) {
        event.preventDefault();
        close();
      }
    });
  }
}
