import { fileTypes, notes, pages } from '../server/assets.mjs';
import { readingPage } from '../server/reader.mjs';
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';

// Worker upload accepts one ES module. These explicit scopes keep the pilot
// dependency-free and preserve the same tested service functions on both hosts.
async function scope(name, file, exports, imports = '') {
  const source = await readFile(file,'utf8');
  const body = source.replace(/^import [^\n]+;\r?$/gm,'').replace(/^export (?=(?:async )?(?:function|const) )/gm,'');
  return 'const '+name+' = (() => {\n'+imports+'\n'+body+'\nreturn { '+exports+' };\n})();\n';
}
const chunks = [
  await scope('assetTypes','server/assets.mjs','contentType'),
  await scope('engine','engine.mjs','fresh, advance, toggle, submit, project'),
  await scope('storage','server/store.mjs','d1Store'),
  await scope('api','server/api.mjs','fieldRequest, json','const { fresh, advance, toggle, submit, project } = engine;'),
  await scope('surgery','server/surgery-source.mjs','makeSurgerySource, surgeryStatus'),
  await scope('wall','server/wall.mjs','wallRequest, d1WallStore'),
  await scope('studyMaterials','server/study-materials.mjs','materials'),
  await scope('study','server/print-study.mjs','studyRequest, d1Study','const {materials} = studyMaterials;'),
  await scope('kenan','web/kenan-study.mjs','kenanGroups,kenanSource,kenanUnits'),
  await scope('line','web/source.mjs','sourceTrace'),
  await scope('plates','web/edition.mjs','edition','const {kenanGroups,kenanSource,kenanUnits}=kenan; const {sourceTrace}=line;'),
  await scope('rooms','web/print-room.mjs','printSite'),
  await scope('vectorKit','web/original-kit.mjs','papers,inks,cuts,startSvg,ticks'),
  await scope('recipes','web/original-press.mjs','renderRecipe,encodeRecipe,decodeRecipe','const {papers,inks,cuts,startSvg,ticks}=vectorKit;'),
  await scope('originalGame','web/original-game.mjs','originalBriefs,originalRoles,originalRound,originalRules,originalResult','const {edition}=plates; const {printSite}=rooms; const {encodeRecipe,decodeRecipe}=recipes;'),
  await scope('press','server/press.mjs','pressRequest,d1Press','const {originalBriefs,originalRoles,originalRound,originalRules,originalResult}=originalGame; const {renderRecipe}=recipes;'),
  await scope('server','server/worker.mjs','createWorker','const {pressRequest,d1Press}=press; const {studyRequest, d1Study} = study; const { contentType } = assetTypes; const { d1Store } = storage; const { fieldRequest, json } = api; const { makeSurgerySource, surgeryStatus } = surgery; const { wallRequest, d1WallStore } = wall;')
];
const assets = {};
for (const name of await readdir('web')) {
  const ext=name.split('.').at(-1);
  const type = fileTypes[ext];
  if (!type) throw new Error('Add an explicit content type for '+name);
  const bytes = await readFile('web/'+name);
  assets['/'+name] = type.startsWith('image/')
    ? [type,bytes.toString('base64'),'base64']
    : [type,bytes.toString('utf8')];
}
for (const [route, file] of Object.entries(pages)) {
  if (!assets[file]) throw new Error('Missing site page '+file);
  assets[route]=assets[file];
}
for (const [path,file] of Object.entries(notes)) {
  assets[path]=['text/html',readingPage(await readFile(file,'utf8'))];
}
await mkdir('dist/server',{recursive:true});
await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/index.js',chunks.join('\n')+'\nexport default server.createWorker('+JSON.stringify(assets)+');\n');
