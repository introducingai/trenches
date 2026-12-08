import {readFileSync} from 'node:fs';
import {sha} from './carrier.mjs';
import {trenchPlate,record} from '../rehearsal/catalogue/pair-profile.mjs';
import {anatomyPlate} from '../rehearsal/catalogue/resident-anatomy.mjs';
import {layers,recipes} from '../rehearsal/catalogue/resident-anatomy-data.mjs';
import {encode,identity} from './carrier.mjs';
export const CATALOGUE_REVISION='5e7786c2963a2a6c3cd83631befdf3252110e7a8';
const source=JSON.parse(readFileSync(new URL('catalogue-source.json',import.meta.url)));
if(source.revision!==CATALOGUE_REVISION)throw Error('Source revision mismatch');
for(const [name,digest] of Object.entries(source.files)){
 if(sha(readFileSync(new URL('../rehearsal/catalogue/'+name,import.meta.url)))!==digest)throw Error('Catalogue source drift: '+name);
}
export function carrierFor(binding){
 const id=identity(binding);
 if(id.catalogueRevision!==CATALOGUE_REVISION)throw Error('Unrecognized catalogue revision');
 if(id.state!=='0')throw Error('Catalogue adapter supports birth only');
 const expected=id.kind==='trench'?'trench-3':'gen0-v2';
 if(id.artworkVersion!==expected)throw Error('Unsupported artwork version');
 const plate=id.kind==='trench'?trenchPlate(id.designId,3):anatomyPlate(id.designId,'gen0-v2');
 let points;
 if(id.kind==='trench'){
  const route=plate.properties.centerline;
  // Retrace the open route: do not invent a closing cut between its endpoints.
  points=[...route,...route.slice(1,-1).reverse()];
 }
 else {
  const recipe=recipes[id.designId-1],garment=layers[recipe[2]];
  // Actual layout geometry, not a traced portrait silhouette. Full artwork is s0ar.
  points=(garment.body_clip??[[0,0],[1254,0],[1254,1254],[0,1254]]).map(p=>[...p]);
  for(const key of recipe){const layer=layers[key];if(!layer.uri)continue;const [x,y]=layer.placement??[0,0],size=1254*(layer.scale??1);points.push([x+size/2,y+size/2]);}
 }
 return {...encode({binding:id,svg:plate.svg,points,traceKind:id.kind==='trench'?'trench-centerline':'resident-composition-route'}),record:record(plate)};
}
