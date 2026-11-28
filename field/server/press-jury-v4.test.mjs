import test from 'node:test';
import assert from 'node:assert/strict';
import {revisionGrade,originalResult} from '../web/press-jury-v4.mjs';
import {originalRound,originalRoles} from '../web/original-game-v3.mjs';
import {originalRound as fourthRound} from '../web/original-game-v4.mjs';
import {decodeRecipe} from '../web/original-press-v2.mjs';
import {edition} from '../web/edition.mjs';
import {printSite} from '../web/print-room.mjs';

const room=originalRound({seed:37}),entry=room.entries[0],site=printSite(edition(entry.editionId,2));
const draft=decodeRecipe(entry.draft),printed=decodeRecipe(entry.recipe);
const read=(a,b)=>originalRoles.map(role=>revisionGrade(role,a,b,site));

test('unchanged and inherited wording cannot grant a latent prior',()=>{
  assert.deepEqual(read(draft,structuredClone(draft)),[0,0,0,0]);
  const copy=p=>({...p,layers:p.layers.map(l=>l.kind==='text'?{...l,text:'WHATEVER YOU CALL IT'}:l)});
  assert.deepEqual(read(copy(draft),copy(printed)),read(draft,printed));
  const duplicate={...draft,layers:[...draft.layers,{...draft.layers[0]}]};
  assert.deepEqual(read(draft,duplicate),[0,0,0,0]);
  const hero=draft.layers.find(l=>l.kind==='cut'&&l.asset>=17),width=Math.floor(hero.width/2);
  const split={...draft,layers:draft.layers.flatMap(l=>l===hero?[
    {...hero,crop:'left',width},{...hero,crop:'right',x:hero.x+width,width:hero.width-width}
  ]:[l])};
  assert.deepEqual(read(draft,split),[0,0,0,0]);
});
test('the placement of the very same mark can win or lose a juror',()=>{
  const panel={paper:0,layers:[
    {kind:'cut',asset:19,x:25,y:88,width:62,height:62,ink:1,flip:true},
    {kind:'cut',asset:47,x:155,y:88,width:54,height:54,ink:0,flip:false},
    {kind:'text',x:22,y:37,width:88,size:12,text:'ON AIR',ink:0},
    {kind:'text',x:120,y:180,width:90,size:12,text:'AN ECHO',ink:1}
  ]};
  const mark={kind:'cut',asset:6,x:29,y:94,width:16,height:12,ink:1,flip:false};
  const place=(x,y)=>({...panel,layers:[...panel.layers,{...mark,x,y}]});
  const a=read(panel,place(29,94)),b=read(panel,place(160,94));
  assert.ok(a.some((val,i)=>val>b[i])&&a.some((val,i)=>val<b[i]));
  assert.ok([...a,...b].some(val=>val<0));
  assert.ok([...a,...b].some(val=>val>0));
  assert.deepEqual(read(panel,place(218,218)),[0,0,0,0]);
});
test('ballots use submitted work, retain true ties and accept the separate guest vote',()=>{
  const result=originalResult(room,['D','C','A']);
  assert.equal(result.ranking.reduce((n,r)=>n+r.points,0),30);
  assert.deepEqual(result.votes.at(-1),{seat:'guest',picks:['D','C','A']});
  for(const {seat,picks} of result.votes.slice(0,4)){
    assert.equal(new Set(picks).size,3);
    assert.ok(!picks.includes(seat));
  }
  const hidden={...room,entries:room.entries.map(e=>({...e,
    halfway:{selected:99,alternatives:[{recipe:'garbage',score:9999}]},method:'preferred',scores:[1000],carried:true}))};
  assert.deepEqual(originalResult(room),originalResult(hidden));
  assert.throws(()=>originalResult(room,['A','A','C']));
});

test('replaying a legal alternative through the native tally can change the winner',()=>{
  const room=fourthRound({seed:37});
  const actual=originalResult(room),entry=room.entries.find(e=>e.role==='captionist');
  const alternative=entry.halfway.alternatives.find(a=>a.recipe!==entry.recipe);
  const replacement={...room,entries:room.entries.map(e=>e===entry?{...e,recipe:alternative.recipe}:e)};
  assert.notDeepEqual(originalResult(replacement).winners,actual.winners);
  assert.deepEqual(originalResult(room),actual);
});
