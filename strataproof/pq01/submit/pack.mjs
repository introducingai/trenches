import {readFile} from 'node:fs/promises';
import path from 'node:path';

export async function buildSubmitAssets(root,add) {
  const read = file => readFile(path.join(root,'pq01/submit',file),'utf8');
  const base = '/proof/pq-01/submit';
  add(base,'text/html; charset=utf-8',await read('index.html'));
  add(base+'/page.css','text/css; charset=utf-8',await read('page.css'));
  for (const file of ['wallet.mjs','app.mjs','core.mjs']) {
    add(base+'/'+file,'application/javascript; charset=utf-8',await read(file));
  }
}
