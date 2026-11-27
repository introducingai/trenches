// Simulate four posted residents against the actual field clock, kits and two-print memory.
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [root,mode,count,offset='0'] = process.argv.slice(2);
const app = path => import(pathToFileURL(resolve(root,path)));
if (mode==='field') {
  const {fresh,toggle,advance,project} = await app('field/engine.mjs');
  const state = fresh(0);
  for (const [index,id] of ['graft','lobo','avo','console'].entries()) toggle(state,id,true,0,Number(offset)+index+1);
  for (let i=0;i<Number(count);i++) {
    advance(state,state.closesAt);
    const frame = project(state,state.startedAt);
    console.log(JSON.stringify(frame));
  }
} else {
  const {composeScene,remember,chooseRevision,kitForBrief} = await app('field/web/cut-room-tools.mjs');
  const history = {};
  const kits=await app('cut-room/lib/game/demo.ts');
  const counters={goblin:0,office:0};
  for (const line of readFileSync(0,'utf8').trim().split('\n')) {
    const {plan,motif}=JSON.parse(line);
    plan.history=history;
    const kit=plan.studioKit??kitForBrief(plan.prompt);
    const rules=kit==='office'?kits.DEAD_INTERNET_MUTATIONS:kits.CHAIN_GOBLIN_MUTATIONS;
    const rule=rules[counters[kit]++ % rules.length];
    const entries=plan.seats.map(seat=>{
      const earlier=history[seat.character]??[];
      const parent=earlier.find(m=>m.parent)?.parent;
      if(parent) seat.parent=parent;
      const draft=composeScene(seat.character,plan.recipe,plan);
      const reply=composeScene(seat.character,plan.recipe,{...plan,candidate:'reply'});
      const {scene}=chooseRevision(seat.character,draft,reply,rule,kit);
      const {method,carried}=remember(scene);
      const assets=scene.nodes.filter(n=>n.type==='asset');
      const fragment=assets.find(n=>n.assetUrl.startsWith('/assets/memes/'))??assets[0];
      const memory={method,carried,assets:assets.map(n=>n.materialAssetId),parent:fragment?{assetUrl:fragment.assetUrl}:null};
      history[seat.character]=[memory,...earlier].slice(0,2);
      return {role:seat.character,method,scene};
    });
    console.log(JSON.stringify({prompt:plan.prompt,motif,entries}));
  }
}
