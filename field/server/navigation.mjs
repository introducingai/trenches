// One navigation tree serves both the public Field and tools opened from the 3D world.
const sections = [
  ['World', [
    ['map', 'World map', '/'], ['field', 'Live field', '/field'], ['room', 'Cut Room', '/surgery'],
    ['archive', 'Wall archive', '/field#archive']
  ]],
  ['Collection', [
    ['edition', 'Editions', '/editions'], ['resident', 'Residents', '/characters'], ['atlas', 'Field atlas', '/atlas']
  ]],
  ['Ecosystem', [
    ['activity', 'Activity', '/activity'], ['market', 'Strata Market', '/market']
  ]]
];
const icons = {
  guide: '<path d="M4 4h12a3 3 0 0 1 3 3v13H6a2 2 0 0 1-2-2zm0 13a2 2 0 0 1 2-2h13M8 8h7"/>',
  fold: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  map: '<path d="m3 5 5-2 7 3 6-2v15l-6 2-7-3-5 2zM8 3v15m7-12v15"/>',
  field: '<path d="M3 5h9v6h8v8H9v-5H3z"/>',
  room: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 8h10M7 12h4m3 0h3M7 16h8"/>',
  archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v11h14V9M9 13h6"/>',
  edition: '<path d="m12 3 9 5-9 5-9-5zM3 12l9 5 9-5m-18 5 9 5 9-5"/>',
  resident: '<circle cx="12" cy="7.5" r="3.5"/><path d="M4.5 20v-2c0-6.5 15-6.5 15 0v2z"/>',
  atlas: '<path d="M3 4h6l3 2 3-2h6v15h-6l-3 2-3-2H3zm9 2v15"/>',
  activity: '<path d="M2.5 13h4l3-8 5 15 3-9h4"/>',
  market: '<path d="m3 15 5 3 13-7M3 11l5 3 13-7M3 7l5 3 13-7"/>'
};
const hrefs = Object.fromEntries(sections.flatMap(([, links]) => links.map(([icon,, href]) => [icon, href])));
const studies = [
  ['/press','Original press'], ['/theme-press','Theme press'], ['/theme-workshop','Theme workshop'],
  ['/print-study','Blind study'], ['/perham-study','Chalk seat study'], ['/impressions','Impressions']
];
const editionTools = [
  ['/pairs','Pair press'], ['/trait-study.html','Trait proofs'], ['/pair','Paired edition'], ['/canary','Marketplace canary']
];
const fieldNotes = [
  ['/guide','Field guide'], ['/research','Research'], ['/provenance','Source record'], ['/materials','Stone material'],
  ['/kenan-sources','Kenan Tepe records'], ['/product','Product brief'], ['/pair-profile','Pair profile']
];
const aliases = { '/index': '/field', '/shores': '/guide', '/recognition-study':'/print-study', '/press-proof':'/press' };
function canonicalPath(path) {
  if (path === '/trait-study.html') return path;
  const base = path.replace(/\.html$/, '').replace(/^\/print-study\/v\d+$/, '/print-study');
  return aliases[base] ?? base;
}
function iconSvg(key) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">' + icons[key] + '</svg>';
}
const marker = '<!--field-navigation-->';
export function fieldNavigationHtml(html, url, embedded) {
  if (!html.includes(marker)) return html;
  const path = canonicalPath(url.pathname);
  const tools = [studies, editionTools, fieldNotes].find(group => group.some(([href]) => href === path))
    ?? (path === '/surgery' ? studies : path === '/editions' ? editionTools : path === '/atlas' ? fieldNotes : []);
  const current = href => href === path ? ' aria-current="page"' : '';
  const sectionsHtml = sections.map(([title, links]) =>
    '<div class="field-rail-group"><span class="field-rail-label">' + title + '</span>'
    + links.map(([key, label, href]) => {
      const id = (path === '/field' && ['field','archive'].includes(key)) ? ' id="nav-' + key + '"' : '';
      return '<a' + id + ' href="' + href + '" title="' + label + '"' + current(href) + (key === 'market' ? ' class="field-market-link"' : '') + '>'
        + iconSvg(key) + '<span>' + label + '</span></a>';
    }).join('') + '</div>'
  ).join('');
  const extras = tools.filter(([href]) => href !== '/guide' && !Object.values(hrefs).includes(href));
  const extraLinks = extras.map(([href, label]) => '<a href="' + href + '"' + current(href) + '>' + label + '</a>').join('');
  const local = extraLinks ? '<div class="field-context" aria-label="Related pages">' + extraLinks + (path === '/theme-press' ? '<a href="#wall">Trial wall</a>' : '') + '</div>' : '';
  const markup = '<div class="field-rail" data-embedded="' + embedded + '"><div class="field-rail-mast">'
    + '<a class="field-signature" href="/" aria-label="' + (embedded ? 'Back to the world map' : 'The Trenches world map') + '"><span class="field-brand-mark" aria-hidden="true"></span><span><strong>The Trenches</strong><small>by Mr G</small></span></a>'
    + '<button class="field-menu" type="button" hidden aria-expanded="false" aria-controls="field-rail-links"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M3 6h18M3 12h18M3 18h18"/></svg>Menu</button></div>'
    + '<nav id="field-rail-links" aria-label="The Trenches">' + sectionsHtml + '<div class="field-rail-bottom"><a href="/guide" title="Field guide"' + current('/guide') + '>' + iconSvg('guide') + '<span>Field guide</span></a></div></nav>'
    + '<button class="field-expand" type="button" hidden aria-controls="field-rail-links" aria-expanded="false" aria-label="Expand navigation">' + iconSvg('fold') + '<span>Expand menu</span></button></div>'
    + local + '<script type="module" src="/field-navigation.mjs"></script>';
  // The shared reader's HTML and each tool carry this marker, while the proxied world keeps its own shell.
  const mainId = html.match(/<main\b[^>]*\bid="([^"]+)"/i)?.[1] ?? 'field-content';
  const hasSkip = /<a\b[^>]*class="[^"]*skip[^"]*"/i.test(html);
  const skip = hasSkip ? '' : '<a class="field-nav-skip" href="#' + mainId + '">Skip to content</a>';
  return html.replace(/<main\b([^>]*)>/i, (match, attrs) => /\bid=/.test(attrs) ? match : '<main id="field-content"' + attrs + '>')
    .replace(marker, skip + markup)
    .replace('</head>', '<link rel="stylesheet" href="/scroll-glass.css"><script type="module" src="/scroll-glass.mjs"></script></head>')
    .replace('<html lang="en"', '<html class="field-shell' + (embedded ? ' field-inside-world' : '') + '" lang="en"')
    .replace('</head>', html.includes('href="/universe.css"') ? '</head>' : '<link rel="stylesheet" href="/universe.css"></head>');
}
