import assert from 'node:assert/strict';
import { test } from 'node:test';
import { toolDocument, worldResponse } from './world.mjs';

const html = '<html><head><title>Research &amp; Field</title><meta name="description" content="Print &amp; press"><link rel="icon" href="/old.svg"></head><body></body></html>';
test('map and guide cards follow the configured origin with one icon and zero private query data', async () => {
  const request = new Request('https://untrusted.example/?inside=world');
  const trusted = 'https://field.example';
  const res = await worldResponse(request, () => new Response(html, { headers: { 'content-type': 'text/html' } }), trusted);
  for (const doc of [await res.text(), toolDocument(html, new URL('https://untrusted.example/guide?wallet=private'), '', trusted)]) {
    assert.match(doc, /property="og:image" content="https:\/\/field.example\/eye-level-field-v1.jpg"/);
    assert.match(doc, /property="og:title" content="Research &amp; Field"/);
    assert.match(doc, /name="twitter:card" content="summary_large_image"/);
    assert.doesNotMatch(doc, /untrusted.example|wallet=private|old.svg/);
    assert.equal((doc.match(/rel="icon"/g) || []).length, 1);
  }
});
