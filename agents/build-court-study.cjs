// From the full project checkout: node agents/build-court-study.cjs
const {createHash} = require('node:crypto');
const {writeFile} = require('node:fs/promises');
const path = require('node:path');
const sharp = require('sharp');

const field = path.resolve(__dirname, '../field');
const brief = 'Leave a place at the table for a missing regular.';
const rule = 'Make the chart the villain.';
const seed = 19;
const motif = 'chair';

async function freeze(svg,width) {
  const bytes = await sharp(Buffer.from(svg),{density:240}).resize({width}).webp({lossless:true}).toBuffer();
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0,20);
  const filename = 'study-' + hash + '.webp';
  await writeFile(path.join(field,'web',filename),bytes);
  return '/' + filename;
}

async function main() {
  const {archivedEdition,planSvg} = await import('../field/web/edition.mjs');
  const {originalRound} = await import('../field/web/original-game-v2.mjs');
  const {renderRecipe,renderStudyPrint} = await import('../field/web/original-press-v2.mjs');
  const rooms = [];
  for(const id of [3003,1467]){
    const model = archivedEdition(id);
    const round = originalRound({seed,brief,rule,motif,editionIds:[1,2,id,4]});
    const {recipe} = round.entries.find(entry=>entry.editionId===id);
    const visible = renderRecipe(recipe);
    const hidden = renderStudyPrint(recipe,{guides:false});
    if(visible===hidden)throw Error('The study control removed no guide.');
    const [plan,withGuides,withoutGuides] = await Promise.all([
      freeze(planSvg({...model,color:[.66,.64,.59]}),540),freeze(visible,720),freeze(hidden,720)
    ]);
    rooms.push({form:model.sourceSelection.label,editionId:id,recipe,plan,visible:withGuides,hidden:withoutGuides});
  }
  if(new Set(rooms.flatMap(r=>[r.plan,r.visible,r.hidden])).size!==6)throw Error('Two study stimuli were identical.');
  const set={brief,rule,seed,motif,rooms};
  await writeFile(path.join(field,'server/court-study-materials.mjs'),
    '// Private scoring key and source recipes. Rebuild with agents/build-court-study.cjs.\n'+
    'export const courtMaterials = '+JSON.stringify(set,null,2)+';\n');
  console.log('Froze two plans and two views of each revised court print.');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
