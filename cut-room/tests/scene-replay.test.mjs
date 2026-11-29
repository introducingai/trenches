import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {test} from 'node:test';
import {renderScenePng} from '../public/print-styles/scene.mjs';

const recipe=JSON.parse(await readFile(new URL('./scene-vector-v1.json',import.meta.url)));
const digests=JSON.parse(await readFile(new URL('./scene-digests-v1.json',import.meta.url)));
const readAsset=url=>readFile(new URL('../public'+url,import.meta.url));
for(const [id,expected] of Object.entries(digests)){
  test('complete v1 print · '+id,async()=>{
    const style=id==='base'?undefined:{id,version:1,seed:427409,params:{}};
    const png=await renderScenePng({...recipe,style},{readAsset});
    assert.equal(createHash('sha256').update(png).digest('hex'),expected);
  });
}
test('unregistered asset fails without fetching its bytes',async()=>{
  const scene=structuredClone(recipe);scene.nodes[0].assetUrl='https://unknown.invalid/photo.jpg';
  await assert.rejects(renderScenePng(scene,{readAsset}),/no registered v1 print master/);
});
