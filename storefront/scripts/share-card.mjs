// Values taken from a page head are already entity-encoded. Decode its XML
// entities once before escaping every value for a double-quoted attribute.
function headText(text) {
  return text.replace(/&(amp|quot|apos|lt|gt);/g, (_, name) =>
    ({ amp: '&', quot: '"', apos: "'", lt: '<', gt: '>' })[name]);
}
function attribute(value) {
  return value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}
export function shareCard(html, { origin, pathname, siteName, imagePath, imageAlt, description, extras = '' }) {
  const title = html.match(/<title\b[^>]*>([^<]+)<\/title>/i)?.[1];
  if (!title) return html;
  const site = new URL(origin);
  if (site.protocol !== 'https:' || site.href !== site.origin + '/') {
    throw new Error('The public origin must be a bare HTTPS origin.');
  }
  const pageTitle = headText(title);
  const summary = description || headText(html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1] || siteName);
  // Assigning pathname keeps even unusual request paths on the configured host.
  const canonical = new URL(site);
  canonical.pathname = pathname;
  const image = new URL(imagePath, site).href;
  const tags = [['og:type', 'website'], ['og:site_name', siteName], ['og:title', pageTitle],
    ['og:description', summary], ['og:url', canonical.href], ['og:image', image],
    ['og:image:type', 'image/jpeg'], ['og:image:width', '1200'], ['og:image:height', '630'],
    ['og:image:alt', imageAlt], ['twitter:card', 'summary_large_image'], ['twitter:title', pageTitle],
    ['twitter:description', summary], ['twitter:image', image], ['twitter:image:alt', imageAlt]];
  const meta = tags.map(([key, value]) =>
    '<meta ' + (key.startsWith('og:') ? 'property' : 'name') + '="' + key + '" content="' + attribute(value) + '">');
  meta.push('<link rel="canonical" href="' + attribute(canonical.href) + '">');
  return html.replace(/<\/head>/i, () => meta.join('\n') + '\n' + extras + '\n</head>');
}
