import assert from 'node:assert/strict';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { DatabaseSync } from 'node:sqlite';
import { readFile } from 'node:fs/promises';
import { worldResponse, isWorldPath, worldOrigin, toolDocument } from './world.mjs';
import { fieldRequest } from './api.mjs';
import { localStore } from './local-store.mjs';

const origin = 'https://field.example';
const request = (path, init) => new Request(origin + path, init);
const html = '<!doctype html><html><head><script type="module" src="/assets/world-v1.js"></script></head><body><div id="root"></div></body></html>';
const serveHtml = () => new Response(html, { headers: { 'content-type': 'text/html' } });

test('the map stays on its origin; legacy hashes reach the original Field and guide pages', async () => {
  const response = await worldResponse(request('/?inspect=1'), (url, init) => {
    assert.equal(url, worldOrigin + '/');
    assert.equal(init.redirect, 'manual');
    return serveHtml();
  });
  const body = await response.text();
  const script = body.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.ok(body.indexOf(script) < body.indexOf('/assets/world-v1.js'));
  for (const [hash, target] of [['#archive','/field'], ['#post-graft','/field'], ['#chamber-wall/52','/field'],
    ['#bench','/guide'], ['#world','/guide'], ['#v=1&view=archive',null], ['',null]]) {
    let destination = null;
    const location = { hash, search: '?inspect=1', replace: value => { destination = value; } };
    let onHash;
    runInNewContext(script, { location, addEventListener: (name, fn) => { if (name === 'hashchange') onHash = fn; } });
    assert.equal(destination, target && target + '?inspect=1' + hash);
    location.hash = '#archive';
    onHash({ stopImmediatePropagation() {} });
    assert.equal(destination, '/field?inspect=1#archive');
  }
  assert.equal(isWorldPath('/api/state'), false);
  assert.equal(isWorldPath('/editions'), false);
});

test('world files stream through one fixed origin, retaining range validators without user credentials', async () => {
  const path = '/assets/foundry-v1/foundry.glb';
  const bytes = new Uint8Array([103,108,84,70]);
  const response = await worldResponse(request(path + '?private=0', { headers: {
    range: 'bytes=0-3', authorization: 'test', cookie: 'test', 'if-range': '"v1"'
  } }), (url, init) => {
    assert.equal(url, worldOrigin + path);
    assert.deepEqual(Object.fromEntries(init.headers), { 'if-range': '"v1"', range: 'bytes=0-3' });
    return new Response(bytes, { status: 206, headers: {
      'content-type': 'application/octet-stream', 'content-range': 'bytes 0-3/400', etag: '"v1"', 'set-cookie': 'test' } });
  });
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('content-range'), 'bytes 0-3/400');
  assert.equal(response.headers.get('set-cookie'), null);
  assert.deepEqual(new Uint8Array(await response.arrayBuffer()), bytes);
  for (const path of ['/assets/world-v1.js','/assets/world-v1.css','/fonts/YoungSerif-Regular.otf']) {
    const head = await worldResponse(request(path, { method:'HEAD' }), (url, init) => {
      assert.equal(init.method, 'HEAD');
      return new Response(null, { headers: { 'content-type': 'application/octet-stream' } });
    });
    assert.equal(head.status, 200);
    assert.equal(head.body, null);
  }
});

test('missing assets, unavailable builds and unsupported methods retain meaningful statuses', async () => {
  const unexpected = () => assert.fail('unexpected upstream fetch');
  assert.equal((await worldResponse(request('/assets/missing.js'), serveHtml)).status, 404);
  assert.equal((await worldResponse(request('/fonts/unsupported.html'), unexpected)).status, 404);
  assert.equal((await worldResponse(request('/assets//other.example/index.js'), unexpected)).status, 404);
  assert.equal((await worldResponse(request('/assets/world.js', { method:'POST' }), unexpected)).status, 405);
  const failed = await worldResponse(request('/'), () => Response.redirect('https://other.example'));
  assert.equal(failed.status, 503);
  assert.match(await failed.text(), /href="\/guide"/);
});

test('only read-only field state and archive expose CORS to the published world', async t => {
  const db = new DatabaseSync(':memory:');
  t.after(() => db.close());
  const store = localStore(db);
  const act = (path, origin, method='GET') => fieldRequest(request('/api/' + path, { method, headers: { origin } }), store, () => 0);
  for (const path of ['state','archive']) {
    assert.equal((await act(path,worldOrigin)).headers.get('access-control-allow-origin'), worldOrigin);
    assert.equal((await act(path,worldOrigin + '.example')).headers.get('access-control-allow-origin'), null);
  }
  for (const [path, method] of [['play','POST'],['active','POST'],['archive','OPTIONS'],['other','GET']]) {
    assert.equal((await act(path,worldOrigin,method)).headers.get('access-control-allow-origin'), null);
  }
});

test('embedded tools close to the validated outer map and preserve edition links across navigation', async () => {
  assert.equal(toolDocument(html, new URL(origin)), html);
  assert.match(toolDocument(html, new URL(origin + '/press?inside=world')), /inside-world\.mjs/);
  assert.match(toolDocument(html, new URL(origin + '/press'), 'iframe'), /inside-world\.mjs/);
  const source = await readFile(new URL('../web/inside-world.mjs', import.meta.url), 'utf8');
  for (const parentOrigin of [origin,worldOrigin,'https://other.example']) {
    const events = {}, messages = [];
    const window = { parent: { postMessage: (...args) => messages.push(args) } };
    let signatureRemoved = false, relatedInMast = false;
    const related = {};
    const mast = {
      classList: { add() {} },
      querySelector: selector => selector === '.field-signature' ? { remove() { signatureRemoved = true; } } : null,
      append: node => { relatedInMast = node === related; }
    };
    const document = {
      referrer: parentOrigin,
      querySelector: selector => ({ '.field-rail-mast': mast, '.field-context': related })[selector] ?? null,
      addEventListener: (type, cb) => { events[type] = cb; }
    };
    runInNewContext(source, { window, document, URL, location: { href: origin + '/pairs?inside=world', origin } });
    assert.equal(signatureRemoved, parentOrigin !== 'https://other.example');
    assert.equal(relatedInMast, signatureRemoved);
    if (parentOrigin === 'https://other.example') { assert.equal(events.click, undefined); continue; }
    const click = href => {
      const a = { href: origin + href, hasAttribute: () => false, getAttribute: () => href };
      events.click({ target: { closest: () => a }, button: 0, preventDefault() {} });
      return new URL(a.href);
    };
    const next = click('/editions?resident=3#edition-3');
    assert.equal(next.searchParams.get('inside'), 'world');
    assert.equal(next.searchParams.get('resident'), '3');
    assert.equal(next.hash, '#edition-3');
    click('/');
    assert.equal(messages[0][0].type, 'trenches:close-tool');
    assert.equal(messages[0][1], parentOrigin);
  }
});
