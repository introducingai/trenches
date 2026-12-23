// Public addresses in one place. Unset values keep the hosted rehearsal unchanged.
// Self-hosted: see pilot/README.md, "Addresses".
const env = globalThis.process?.env ?? {};
export const hosted = Object.freeze({
  field: 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site',
  game: 'https://meme-surgery-workflow.z3c4.chatgpt.site',
  market: 'https://strata-market.z3c4.chatgpt.site',
  world: 'https://archipelago-foundry.z3c4.chatgpt.site'
});

export function readOrigins(source = env) {
  const result = {...hosted};
  if (source.TRENCHES_LOCAL === '1') {
    result.field = 'http://127.0.0.1:3000';
    result.game = 'http://127.0.0.1:8787';
    result.world = null; // The old 3D map is optional and never fetched unless named.
  }
  for (const name of Object.keys(hosted)) {
    const value = source['TRENCHES_' + name.toUpperCase() + '_URL'];
    if (!value) continue;
    let url;
    try { url = new URL(value); } catch { throw new Error('TRENCHES_' + name.toUpperCase() + '_URL is not an address.'); }
    const loopback = ['127.0.0.1','localhost'].includes(url.hostname);
    if (!(url.protocol === 'https:' || url.protocol === 'http:' && loopback) || url.username || url.password || url.pathname !== '/' || url.search || url.hash)
      throw new Error('TRENCHES_' + name.toUpperCase() + '_URL must be an https origin with no path.');
    result[name] = url.origin;
  }
  return Object.freeze(result);
}

export const origins = readOrigins();

// Point a page or script at the configured services.
export function localize(text, to = origins) {
  for (const [name, from] of Object.entries(hosted)) {
    const target = to[name] ?? 'https://' + name + '.invalid'; // Never trust or call a service that is switched off.
    if (target !== from) text = text.replaceAll(from, target);
  }
  return text;
}
