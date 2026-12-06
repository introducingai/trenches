import {writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {trenchPlate,record} from '../catalogue/pair-profile.mjs';
const web=resolve(process.argv[2]);
const {anatomyPlate}=await import(pathToFileURL(resolve(web,'resident-anatomy.mjs')));
const place=trenchPlate(3132,3);
const resident=anatomyPlate(744,'gen0-v2');
if(resident.properties.profile!=='trenches/resident-anatomy-study/2')throw Error('Expected Gen 0 v2');
for(const [name,plate] of [['trench',place],['resident',resident]]) {
 writeFileSync(new URL(name+'.json',import.meta.url),JSON.stringify(record(plate)));
}
