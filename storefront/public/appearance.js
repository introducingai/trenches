(() => {
  const key = 'strata.appearance';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let choice;
  try { choice = localStorage.getItem(key); } catch {}
  function apply() {
    const dark = choice === 'dark' || (choice !== 'light' && system.matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#151817' : '#efefea');
    const button = document.getElementById('appearance');
    if (button) {
      button.textContent = dark ? '☾  Dark' : '☼  Light';
      button.setAttribute('aria-pressed', String(dark));
    }
  }
  apply();
  system.addEventListener('change', apply);
  window.addEventListener('storage', e => { if (e.key === key) { choice=e.newValue; apply(); } });
  document.addEventListener('DOMContentLoaded', () => {
    const button=document.getElementById('appearance');
    if (!button) return;
    apply();
    button.onclick = () => {
      choice = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(key,choice); } catch {}
      apply();
    };
  });
})();
