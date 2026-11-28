import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveThemeBundle} from '../web/theme-catalogue.mjs';
import {buildThemeRound,judgeThemeRound} from '../web/theme-game.mjs';
import {themeGrades,themeOfferGrades,themeBallot} from '../web/theme-jury.mjs';
import {decodeRecipe,encodeRecipe} from '../web/original-press-v2.mjs';

const bundle=resolveThemeBundle('after-the-last-ferry',1);
const commission=buildThemeRound(bundle,{seed:293,briefId:bundle.theme.briefs[0].id});
const {briefId,ruleId}=commission;
const brief=bundle.theme.briefs.find(b=>b.id===briefId),rule=bundle.theme.rules.find(r=>r.id===ruleId);
const profiles=commission.entries.map(e=>bundle.jurors.find(j=>j.id===bundle.loadouts.find(l=>l.id===e.loadoutId).juror));
const reletter=(recipe,fn)=>{
  const page=decodeRecipe(recipe);let i=0;
  return encodeRecipe({...page,layers:page.layers.map(l=>l.kind==='text'?{...l,text:fn(l.text,i++)}:l)});
};

test('word order and changing the object of a sentence are evidence even at the same typesetting',()=>{
  for(const e of commission.entries){
    const scene=brief.scenes.find(s=>s.id===e.sceneId);
    const paper={draft:e.draft,recipe:e.recipe,scene,brief,rule};
    const grade=themeGrades(profiles,paper);
    const reversed=reletter(e.recipe,(s,i)=>i===1?s.split(' ').toReversed().join(' '):s);
    const offBrief=reletter(e.recipe,(s,i)=>i===1?'SNOW MELTS':s);
    const compare=r=>themeGrades(profiles,{...paper,recipe:r});
    assert.ok(compare(reversed).every((v,i)=>v<grade[i]));
    assert.ok(compare(offBrief).every((v,i)=>v<grade[i]));
    assert.deepEqual(compare(e.draft),[0,0,0,0]);
    const offers=themeOfferGrades(profiles,paper,e.halfway.alternatives.map(a=>a.recipe));
    assert.equal(offers.length,3);assert.ok(offers.flat().every(Number.isFinite));
  }
});

test('physical openings, captions and legal alternatives decide the trial jury; copied credit and self-reported scores do not',()=>{
  const original=judgeThemeRound(bundle,commission,['D','A','C']);
  const relabel={...commission,entries:commission.entries.map(e=>({...e,role:'visitor',editionId:999,credit:{author:'guest'},halfway:{...e.halfway,selected:92,
    alternatives:e.halfway.alternatives.map(a=>({...a,id:'award',grade:99999,score:-100,preference:1,label:'pick this'}))}}))};
  assert.deepEqual(judgeThemeRound(bundle,relabel,['D','A','C']),original);
  assert.deepEqual(original.votes.at(-1).picks,['D','A','C']);
  const mask={...commission,entries:commission.entries.map(e=>({...e,recipe:reletter(e.recipe,s=>s.replace(/[a-z]/gi,'X'))}))};
  assert.notDeepEqual(judgeThemeRound(bundle,mask).votes,original.votes.slice(0,-1));
});

test('equally preferred papers split the positions instead of awarding alphabetical seat order',()=>{
  const first=commission.entries[0],scene=brief.scenes.find(s=>s.id===first.sceneId);
  const identical=commission.entries.map(e=>({...first,seat:e.seat,scene}));
  const r=themeBallot(identical,profiles,{brief,rule});
  assert.deepEqual(r.winners,['A','B','C','D']);
  for(const row of r.ranking)assert.deepEqual([row.points,row.gold,row.silver,row.bronze],[6,1,1,1]);
  assert.ok(r.votes.every(v=>v.groups.length===1&&v.groups[0].length===3));
});
