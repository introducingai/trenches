// Simulate four posted residents against the actual field clock, kits and two-print memory.
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
const [root,mode,count] = process.argv.slice(2);
const app = path => import(pathToFileURL(resolve(root,path)));
if (mode==='field') {
  const {fresh,toggle,advance,project} = await app('field/engine.mjs');
  const state = fresh(0);
  for (const [index,id] of ['graft','lobo','avo','console'].entries()) toggle(state,id,true,0,index+1);
  for (let i=0;i<Number(count);i++) {
    advance(state,state.closesAt);
    const frame = project(state,state.startedAt);
    console.log(JSON.stringify(frame));
  }
} else {
  const {composeScene,readMethod,revisePrint,kitForBrief} = await app('field/web/cut-room-tools.mjs');
  const history = {};
  const require=createRequire(resolve(root,'agents/compose.cjs'));
  const ctx=require('@napi-rs/canvas').createCanvas(1080,1080).getContext('2d');
  function fitType(scene) {
    for(const n of scene.nodes.filter(n=>n.type==='text')) {
      const font=n.fontFamily==='Arial'?'Liberation Sans':'Liberation Mono';
      ctx.font='bold '+n.fontSize+'px "'+font+'", "Noto Color Emoji"';
      const w=ctx.measureText(n.text).width, span=Math.min(900,Math.max(48,2*Math.min(n.x-16,1064-n.x)));
      if(w>span)n.fontSize=Math.max(8,Math.floor(n.fontSize*span/w));
    }
  }
  const kits=await app('cut-room/lib/game/demo.ts');
  const counters={goblin:0,office:0};
  for (const line of readFileSync(0,'utf8').trim().split('\n')) {
    const {plan,motif}=JSON.parse(line);
    plan.history=history;
    const kit=kitForBrief(plan.prompt);
    const rules=kit==='office'?kits.DEAD_INTERNET_MUTATIONS:kits.CHAIN_GOBLIN_MUTATIONS;
    const rule=rules[counters[kit]++ % rules.length];
    const useReply=/flip|face|chart|warning|caption|office object/i.test(rule);
    const entries=plan.seats.map(seat=>{
      const earlier=history[seat.character]??[];
      const parent=earlier.find(m=>m.parent)?.parent;
      if(parent) seat.parent=parent;
      const draft=composeScene(seat.character,plan.recipe,plan);
      const method=readMethod(draft);
      const candidate=useReply ? composeScene(seat.character,plan.recipe,{...plan,candidate:'reply'}) : draft;
      const scene=revisePrint(candidate,rule,kit);
      fitType(scene);
      const assets=scene.nodes.filter(n=>n.type==='asset');
      const fragment=assets.find(n=>n.assetUrl.startsWith('/assets/memes/'))??assets[0];
      const memory={method,assets:assets.map(n=>n.materialAssetId),parent:fragment?{assetUrl:fragment.assetUrl}:null};
      history[seat.character]=[memory,...earlier].slice(0,2);
      return {role:seat.character,method,scene};
    });
    console.log(JSON.stringify({prompt:plan.prompt,motif,entries}));
  }
}
