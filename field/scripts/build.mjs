import { fileTypes, notes, pages } from '../server/assets.mjs';
import { readingPage } from '../server/reader.mjs';
import { readFile, writeFile, mkdir, copyFile, readdir } from 'node:fs/promises';

// Worker upload accepts one ES module. These explicit scopes keep the pilot
// dependency-free and preserve the same tested service functions on both hosts.
async function scope(name, file, exports, imports = '') {
  const source = await readFile(file,'utf8');
  const body = source.replace(/^import [^\n]+;\r?$/gm,'').replace(/^export \{[^}]*\};?\r?$/gm,'').replace(/^export (?=(?:async )?(?:function|const) )/gm,'');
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
  await scope('courtStudyMaterials','server/court-study-materials.mjs','courtMaterials'),
  await scope('recognitionSet','server/recognition-materials.mjs','recognitionMaterials'),
  await scope('recognition','server/recognition-study.mjs','recognitionOrder,recognitionQuestions,scoreRecognition,recognitionReport','const {recognitionMaterials}=recognitionSet;'),
  await scope('study','server/print-study.mjs','studyRequest, d1Study','const {materials} = studyMaterials; const {courtMaterials} = courtStudyMaterials; const {recognitionOrder,recognitionQuestions,scoreRecognition,recognitionReport}=recognition;'),
  await scope('kenan','web/kenan-study.mjs','kenanGroups,kenanSource,kenanUnits'),
  await scope('line','web/source.mjs','sourceTrace'),
  await scope('plates','web/edition.mjs','edition,archivedEdition','const {kenanGroups,kenanSource,kenanUnits}=kenan; const {sourceTrace}=line;'),
  await scope('rooms','web/print-room.mjs','printSite'),
  await scope('vectorKit','web/original-kit.mjs','papers,inks,cuts,startSvg,ticks'),
  await scope('recipes','web/original-press.mjs','renderRecipe,encodeRecipe,decodeRecipe','const {papers,inks,cuts,startSvg,ticks}=vectorKit;'),
  await scope('originalGame','web/original-game.mjs','originalBriefs,originalRoles,originalRound,originalRules,originalResult','const {archivedEdition}=plates; const {printSite}=rooms; const {encodeRecipe,decodeRecipe}=recipes;'),
  await scope('secondKit','web/original-kit-v2.mjs','papers,inks,cuts,startSvg,ticks','const {cuts:firstCuts,papers,inks,startSvg,ticks}=vectorKit;'),
  await scope('secondRecipes','web/original-press-v2.mjs','renderRecipe,encodeRecipe,decodeRecipe','const {papers,inks,cuts,startSvg,ticks}=secondKit;'),
  await scope('plays','web/original-playbills.mjs','playbills'),
  await scope('secondGame','web/original-game-v2.mjs','originalBriefs,originalRoles,originalRound,originalRules,originalResult','const {archivedEdition}=plates; const {printSite}=rooms; const {encodeRecipe,decodeRecipe}=secondRecipes; const {originalRoles,originalRules,originalBriefs}=originalGame; const {playbills}=plays;'),
  await scope('thirdJury','web/press-jury-v3.mjs','pressScore,originalResult','const {edition}=plates; const {printSite}=rooms; const {cuts,inks,papers}=secondKit; const {decodeRecipe}=secondRecipes;'),
  await scope('thirdGame','web/original-game-v3.mjs','originalBriefs,originalRoles,originalRound,originalRules,originalResult,originalStudyEntry,dialogue,composition,speech','const {edition}=plates; const {printSite}=rooms; const {encodeRecipe,decodeRecipe}=secondRecipes; const {originalRoles,originalRules,originalBriefs}=originalGame; const {playbills}=plays; const {pressScore,originalResult}=thirdJury;'),
  await scope('fourthCopy','web/original-revision-copy-v4.mjs','revisionCopy'),
  await scope('fourthJury','web/press-jury-v4.mjs','revisionGrade,originalResult','const {edition}=plates; const {printSite}=rooms; const {decodeRecipe}=secondRecipes; const {inks,papers}=secondKit;'),
  await scope('fourthGame','web/original-game-v4.mjs','originalBriefs,originalRoles,openingRound,originalRound,originalRules,originalResult','const {originalRound:dealtRound,originalStudyEntry:dealtStudyEntry,originalRoles,originalRules,originalBriefs,dialogue,composition,speech}=thirdGame; const {playbills}=plays; const {revisionCopy}=fourthCopy; const {decodeRecipe,encodeRecipe}=secondRecipes; const {revisionGrade,originalResult}=fourthJury; const {edition}=plates; const {printSite}=rooms;'),
  await scope('versions','web/press-versions.mjs','originalBriefs,originalRoles,originalRound,originalGameRound,openingRound,originalRules,originalResult,renderRecipe','const first=originalGame,second=secondGame,third=thirdGame,fourth=fourthGame; const printFirst=recipes.renderRecipe,printSecond=secondRecipes.renderRecipe;'),
  await scope('press','server/press.mjs','pressRequest,d1Press','const {originalBriefs,originalRoles,originalRound,originalGameRound,openingRound,originalRules,originalResult,renderRecipe}=versions;'),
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
