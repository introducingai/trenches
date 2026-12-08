import { fieldNavigationHtml } from './navigation.mjs';
import { shareCard } from './share-card.mjs';
const productionOrigin = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site';

function fieldHead(html, pathname, origin = productionOrigin) {
  const head = html.replace(/<link\b[^>]*\brel="icon"[^>]*>/ig, '');
  return shareCard(head, { origin, pathname, siteName: 'The Trenches by MrG',
    imagePath: '/eye-level-field-v1.jpg', imageAlt: 'The Trenches Eye Level wordmark with a stepped strip of eyes. Field Map by Mr G.',
    extras: '<link rel="icon" href="/eye-level-t.svg" type="image/svg+xml">\n<link rel="stylesheet" href="/eye-level.css">'
  });
}

export const worldOrigin = 'https://archipelago-foundry.z3c4.chatgpt.site';

// Fragments are only visible in the browser. Keep shared Field and guide links
// working before the world router gets a chance to interpret their fragments.
const legacyLinks = String.raw`<script>{
  function followLegacyLink(event) {
    const hash = location.hash;
    let page;
    if (/^#(?:archive|field|live|main|chamber-wall(?:\/(?:\d+|pilot-[a-f0-9]{12}))?|post-(?:graft|lobo|avo|console))$/.test(hash)) page = '/field';
    if (['#bench','#directory','#world'].includes(hash)) page = '/guide';
    if (page) {
      event?.stopImmediatePropagation();
      location.replace(page + location.search + hash);
    }
  }
  followLegacyLink();
  addEventListener('hashchange', followLegacyLink);
}</script>`;

export function toolDocument(html, url, destination, publicOrigin) {
  const embedded = url.searchParams.get('inside') === 'world' || destination === 'iframe';
  const page = fieldHead(fieldNavigationHtml(html, url, embedded), url.pathname, publicOrigin);
  if (!embedded) return page;
  return page.replace(/<\/html>/i, '<script type="module" src="/inside-world.mjs"></script></html>');
}

export function isWorldPath(path) {
  return path === '/' || path.startsWith('/assets/') || path.startsWith('/fonts/');
}

export async function worldResponse(request, fetchWorld = fetch, publicOrigin) {
  const path = new URL(request.url).pathname;
  const document = path === '/';
  const asset = /^\/(assets|fonts)\/(?:[\w-]+\/)*[\w.-]+\.(?:js|css|json|glb|gltf|bin|png|jpe?g|webp|svg|ktx2|woff2?|otf|ttf|txt)$/i.test(path);
  if (!document && !asset) return new Response(null, { status: 404 });
  if (!['GET','HEAD'].includes(request.method)) return new Response(null, { status: 405, headers: { allow: 'GET, HEAD' } });

  // The upstream is a fixed public build. Forward cache/range validators for
  // immutable files only; a browser's credentials and query belong to Field.
  const headers = new Headers();
  if (asset) {
    for (const name of ['range','if-range','if-none-match','if-modified-since']) {
      if (request.headers.has(name)) headers.set(name, request.headers.get(name));
    }
  }
  try {
    const upstream = await fetchWorld(worldOrigin + path, { method: request.method, headers, redirect: 'manual' });
    const type = upstream.headers.get('content-type') ?? '';
    if (asset && (upstream.status === 404 || (upstream.ok && /^text\/html\b/i.test(type)))) {
      // The static host returns its SPA document for an unknown filename.
      return new Response(null, { status: 404, headers: { 'cache-control': 'no-store' } });
    }
    if (asset && (upstream.ok || upstream.status === 304 || upstream.status === 416)) {
      const publicHeaders = new Headers({ 'x-content-type-options': 'nosniff' });
      for (const name of ['content-type','content-range','accept-ranges','cache-control','etag','last-modified']) {
        if (upstream.headers.has(name)) publicHeaders.set(name, upstream.headers.get(name));
      }
      return new Response(request.method === 'HEAD' ? null : upstream.body, { status: upstream.status, headers: publicHeaders });
    }
    if (document && upstream.ok && /^text\/html\b/i.test(type)) {
      const html = request.method === 'HEAD' ? null : fieldHead((await upstream.text()).replace(/<head\b[^>]*>/i, head => head + legacyLinks), '/', publicOrigin);
      return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache', 'x-content-type-options': 'nosniff' } });
    }
  } catch (error) {
    console.error('World build fetch:', error.message);
  }
  const fallback = '<!doctype html><html lang="en"><head><title>The Trenches</title>' + legacyLinks + '</head><main><h1>The map is temporarily unavailable.</h1><p><a href="/">Retry the map</a> · <a href="/guide">Open the field guide</a> · <a href="/field">Enter the live field</a></p></main></html>';
  return new Response(document && request.method !== 'HEAD' ? fallback : null, { status: 503,
    headers: { 'content-type': document ? 'text/html; charset=utf-8' : 'text/plain', 'cache-control': 'no-store', 'retry-after': '5' } });
}
