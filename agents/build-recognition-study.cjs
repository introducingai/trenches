// Freeze the production-condition recognition cohort from the shipped renderer.
const {writeFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');
const sharp=require('sharp');
const field=path.resolve(__dirname,'../field');
const seed=19,rule='Make the chart the villain.',motif='chair';
const roomBrief='Leave a place at the table for a missing regular.';
const makerBrief='Give a rumor somewhere to sleep.';
const sources=[[3003,1467],[3,2563],[43,79]];
const roles=['Billposter','Captionist','Splicer','Vandal'];
const sha256=value=>createHash('sha256').update(value).digest('hex');
async function freeze(svg,width){
  const bytes=await sharp(Buffer.from(svg),{density:240}).resize({width}).webp({lossless:true}).toBuffer();
  const name='study-'+sha256(bytes).slice(0,20)+'.webp';
  await writeFile(path.join(field,'web',name),bytes);
  return '/'+name;
}
async function main(){
  const {edition,planSvg}=await import('../field/web/edition.mjs');
  const {originalRound,originalStudyEntry}=await import('../field/web/original-game-v3.mjs');
  const {renderRecipe}=await import('../field/web/original-press-v2.mjs');
  const pairs=[];
  for(const ids of sources){
    const rooms=[];
    for(const editionId of ids){
      const model=edition(editionId,2);
      const room=originalRound({seed,brief:roomBrief,rule,motif,editionIds:[1,2,editionId,4]}).entries.find(e=>e.editionId===editionId);
      if(room.role!=='billposter'||model.form!==edition(ids[0],2).form)throw Error('Stimuli are not a matched pair.');
      const planSource=planSvg({...model,color:[.66,.64,.59]}),printSource=renderRecipe(room.recipe);
      const [plan,print]=await Promise.all([freeze(planSource,540),freeze(printSource,720)]);
      rooms.push({editionId,plan,print,recipe:room.recipe,planHash:sha256(planSource),svgHash:sha256(printSource)});
    }
    pairs.push({family:edition(ids[0],2).form,brief:roomBrief,rooms});
  }
  const makerOptions={seed,brief:makerBrief,rule,motif};
  const roomId=3,storyIndex=0;
  const makers=await Promise.all(roles.map(async role=>{
    const {recipe}=originalStudyEntry(makerOptions,{role:role.toLowerCase(),roomId,storyIndex});
    const svg=renderRecipe(recipe);
    return {role,recipe,print:await freeze(svg,720),svgHash:sha256(svg)};
  }));
  const files=[...pairs.flatMap(p=>p.rooms.flatMap(r=>[r.plan,r.print])),...makers.map(m=>m.print)];
  if(new Set(files).size!==16)throw Error('A plan or print is duplicated in the study set.');
  const materials={seed,rule,motif,pairs,makerBrief,roomId,storyIndex,makers};
  await writeFile(path.join(field,'server/recognition-materials.mjs'),
    '// Private v3 sources and scoring key. Rebuild with agents/build-recognition-study.cjs.\nexport const recognitionMaterials = '+
    JSON.stringify(materials,null,2)+';\n');
  console.log('Froze six plans and ten original press prints.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
