import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';

export async function buildKyunArchive(root,out) {
  const filename = 'strata-pq01-kyun.tar.gz';
  const artifact = path.join(out,filename);
  const entries = ['pq01/kyun/README.md','pq01/kyun/identify.sh','pq01/kyun/isolated.sh','pq01/kyun/isolated.mjs','pq01/kyun/publisher.json','pq01/kyun/install.sh','pq01/kyun/cli.mjs','pq01/kyun/reproduce.mjs','pq01/kyun/handler.mjs','pq01/host'];
  execFileSync('tar',['--sort=name','--mtime=@0','--owner=0','--group=0','--numeric-owner','--exclude=node_modules',
    '--exclude=*.test.mjs','--exclude=.*','-czf',artifact,'-C',root,...entries]);
  const bytes = await readFile(artifact);
  return {bytes,sha256:createHash('sha256').update(bytes).digest('hex')};
}
