// The build binds the public release assets and the two HTTP handlers here.
export function createBoard({assets, enrollmentHash, bootstrapFeed, challenge, handleRelay, handleChallenge}) {
  function serveAsset(path, method) {
    const asset = assets[path];
    if (!asset) return new Response('Not found', {status: 404});
    const headers = new Headers({
      'Content-Type': asset.type,
      'Cache-Control': path.startsWith('/receipts/') ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'strict-origin-when-cross-origin'
    });
    if (asset.filename) headers.set('Content-Disposition', 'attachment; filename="' + asset.filename + '"');
    if (asset.type.startsWith('text/html')) {
      headers.set('Content-Security-Policy', "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; base-uri 'none'; form-action 'self'");
    }
    if (method === 'HEAD') return new Response(null, {headers});
    const body = asset.binary ? Uint8Array.from(atob(asset.body), char => char.charCodeAt(0)) : asset.body;
    return new Response(body, {headers});
  }

  return {async fetch(request, env) {
    const path = new URL(request.url).pathname;
    if (path.startsWith('/api/relay/') || path.startsWith('/api/fleet/')) {
      const response = await handleRelay(request, env, {enrollmentHash, bootstrapFeed});
      if (response?.status === 404 && request.method === 'GET' && /^\/api\/fleet\/receipts\/[0-9a-f]{64}\.json$/.test(path)) {
        return serveAsset(path.slice('/api/fleet'.length), 'GET');
      }
      return response || new Response('Not found', {status: 404});
    }
    if (path === '/api/work' || path === '/api/check') {
      return await handleChallenge(request, challenge) || new Response('Not found', {status: 404});
    }
    if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', {status: 405, headers: {Allow:'GET, HEAD'}});
    return serveAsset(path === '/' ? '/index.html' : path, request.method);
  }};
}
