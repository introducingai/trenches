import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
for (const dir of ['engine','server','public','deploy','relay','scripts','proof']) {
  for (const name of readdirSync(dir)) {
    const file=dir+'/'+name;
    if (/\.(c|m)js$/.test(name)) execFileSync(process.execPath,['--check',file],{stdio:'inherit'});
    if (name.endsWith('.sh')) execFileSync('bash',['-n',file],{stdio:'inherit'});
  }
}
