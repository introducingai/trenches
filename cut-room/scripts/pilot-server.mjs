import { Miniflare } from 'miniflare';
import { resolve, join } from 'node:path';
import { readdirSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../dist/server/', import.meta.url));
const data = resolve(process.env.TRENCHES_PILOT_DATA || '../pilot-data', 'game');
mkdirSync(data, { recursive: true });
const modules = readdirSync(root, { recursive: true }).filter(name => name.endsWith('.js'))
  .sort((a, b) => Number(b === 'index.js') - Number(a === 'index.js'))
  .map(name => ({ type: 'ESModule', path: join(root, name) }));
const game = new Miniflare({
  modules, modulesRoot: root, compatibilityDate: '2026-05-15', compatibilityFlags: ['nodejs_compat'],
  host: '127.0.0.1', port: 8787, d1Databases: ['DB'], r2Buckets: ['BUCKET'],
  d1Persist: join(data, 'sqlite'), r2Persist: join(data, 'images'),
  assets: { directory: resolve(root, '../client'), binding: 'ASSETS', routerConfig: { has_user_worker: true } },
  outboundService: () => new Response('External services disabled in the local pilot.', {status:503})
});
console.log('Cut Room ready at', (await game.ready).href);
for (const signal of ['SIGINT','SIGTERM']) process.once(signal, async () => {await game.dispose();});
