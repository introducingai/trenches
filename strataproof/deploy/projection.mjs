import { constants } from 'node:fs';
import { open } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

export function projection(directory) {
  const base = resolve(directory);
  return createServer(async (req, res) => {
    const headers = {
      'Access-Control-Allow-Origin': '*',
      'X-Content-Type-Options': 'nosniff',
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    };
    function end(status, message, extra = {}) {
      res.writeHead(status, { ...headers, ...extra });
      res.end(req.method === 'HEAD' ? undefined : message);
    }
    if (!['GET','HEAD'].includes(req.method)) return end(405, '{"error":"method"}', {Allow:'GET, HEAD'});
    const route = (req.url || '').split('?')[0];
    if (route === '/healthz') return end(200, '{"service":"strataproof-projection"}');
    const receipt = /^\/receipts\/([a-f0-9]{64})\.json$/.exec(route);
    const index = route === '/results.json' || route === '/api/board.json';
    if (!receipt && !index) return end(404, '{"error":"missing"}');
    const file = index ? join(base, 'results.json') : join(base, 'receipts', receipt[1] + '.json');
    let handle;
    try {
      handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
      const stat = await handle.stat();
      if (!stat.isFile()) return end(404, '{"error":"missing"}');
      const data = req.method === 'HEAD' ? undefined : await handle.readFile();
      end(200, data, {
        'Content-Length': String(stat.size),
        'Cache-Control': index ? 'no-cache' : 'public, max-age=31536000, immutable'
      });
    } catch (error) {
      if (error.code === 'ENOENT' && index) return end(503, '{"error":"awaiting first published round"}', {'Retry-After':'10'});
      if (['ENOENT','ELOOP','ENOTDIR'].includes(error.code)) return end(404, '{"error":"missing"}');
      end(500, '{"error":"read failed"}');
    } finally {
      if (handle) await handle.close();
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  projection(process.env.STRATAPROOF_PUBLIC || '/board').listen(8765, '0.0.0.0');
}
