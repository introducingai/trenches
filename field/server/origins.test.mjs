import test from 'node:test';
import assert from 'node:assert/strict';
import { hosted, readOrigins, localize } from './origins.mjs';
import { worldResponse } from './world.mjs';

test('no settings keep the hosted addresses', () => assert.deepEqual(readOrigins({}), hosted));
test('a local studio never names the hosted game, field or world', () => {
  const o = readOrigins({TRENCHES_LOCAL:'1'});
  assert.equal(o.game, 'http://127.0.0.1:8787');
  assert.equal(o.world, null);
});
test('named addresses win and are reduced to an origin', () => {
  const o = readOrigins({TRENCHES_LOCAL:'1',TRENCHES_GAME_URL:'https://play.example/',TRENCHES_MARKET_URL:'https://strata.example'});
  assert.equal(o.game, 'https://play.example');
  assert.equal(localize('<a href="' + hosted.game + '/create">', o), '<a href="https://play.example/create">');
  assert.equal(localize(hosted.market, o), 'https://strata.example');
});
test('unsafe or partial addresses are refused', () => {
  for (const bad of ['http://play.example','https://play.example/path','https://a:b@play.example','https://play.example/?x=1','javascript:alert(1)','play.example'])
    assert.throws(() => readOrigins({TRENCHES_GAME_URL:bad}), /TRENCHES_GAME_URL/);
});
test('with no 3D map the front door opens the Field and nothing is fetched', async () => {
  const never = () => assert.fail('no outside request expected');
  const home = await worldResponse(new Request('https://t.example/'), never, null);
  assert.equal(home.status, 302);
  assert.equal(home.headers.get('location'), '/field');
  assert.equal((await worldResponse(new Request('https://t.example/assets/a.js'), never, null)).status, 404);
  assert.equal((await worldResponse(new Request('https://t.example/',{method:'POST'}), never, null)).status, 404);
  assert.ok(!localize(hosted.world, readOrigins({TRENCHES_LOCAL:'1'})).includes('chatgpt.site'));
});
