import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {openingRound,originalRound,originalStudyEntry,originalResult,originalRoles,originalRules,originalBriefs} from '../../field/web/original-game-v4.mjs';
import {originalRound as v3Round} from '../../field/web/original-game-v3.mjs';
import {decodeRecipe,renderRecipe} from '../../field/web/original-press-v2.mjs';
import {printSite} from '../../field/web/print-room.mjs';
import {edition} from '../../field/web/edition.mjs';
import {revisionGrade} from '../../field/web/press-jury-v4.mjs';

const fixture=JSON.parse(readFileSync(new URL('fixtures/field-round-v3.json',import.meta.url))).record;
const isSubject=l=>l.kind==='cut'&&l.asset>=17;
const word=l=>l.kind==='text';
const h=l=>word(l)?l.size+3:l.height;
const intersects=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+h(b)&&b.y<a.y+h(a);
const after=(a,b)=>b.y>=a.y+a.size+8 || (Math.abs(b.y+b.size-a.y-a.size)<=2&&b.x>=a.x+a.width+8);
const options=i=>({seed:i,brief:originalBriefs[i%6],rule:originalRules[Math.floor(i/6)%4],
  motif:['bowl','chair','banner','radio',null][Math.floor(i/24)%5],editionIds:[1,2,3,4].map(n=>((i*137+n*563)%1000)*4+n)});

test('v4 opens with exactly the v3 deal and keeps the archived v3 specimen and study intact',()=>{
  const old=v3Round(fixture),shown=openingRound(fixture),current=originalRound(fixture);
  assert.equal(shown.version,4);
  assert.deepEqual(shown.entries,old.entries.map(({seat,draft})=>({seat,draft})));
  for(const e of current.entries){
    const prior=old.entries.find(p=>p.seat===e.seat),saved=fixture.entries.find(p=>p.seat===e.seat);
    for(const k of ['role','editionId','draft','otherDraft','selected','scores','method','carried'])assert.deepEqual(e[k],prior[k]);
    assert.equal(prior.recipe,saved.recipe);
    assert.deepEqual(originalStudyEntry(fixture,{role:e.role,roomId:e.editionId,storyIndex:e.storyIndex}),e);
  }
  const control=originalRoles.map(role=>originalStudyEntry(fixture,{role,roomId:3,storyIndex:1}));
  assert.equal(new Set(control.map(e=>decodeRecipe(e.draft).layers.filter(isSubject).map(l=>l.asset).join())).size,1);
  assert.equal(new Set(control.map(e=>e.recipe)).size,4);
});

test('each resident weighs three printable and legible material interventions, and sometimes chooses each',t=>{
  const hist=Object.fromEntries(originalRoles.map(r=>[r,[0,0,0]])),allScenes=new Set();
  let offers=0,retained=0,payoutsChanged=0,testedChanges=0;
  for(let i=0;i<384;i++){
    const o=options(i),r=originalRound(o),old=v3Round(o),initial=openingRound(o);
    assert.deepEqual(initial.entries.map(e=>e.draft),r.entries.map(e=>e.draft));
    const fieldWinner=i<48?originalResult(r).winners.join():'';
    for(const e of r.entries){
      const prev=old.entries.find(p=>p.seat===e.seat);
      assert.deepEqual([e.draft,e.otherDraft,e.selected],[prev.draft,prev.otherDraft,prev.selected]);
      const d=decodeRecipe(e.draft),site=printSite(edition(e.editionId,2)),subjects=d.layers.filter(isSubject);
      allScenes.add(subjects[0].asset+'/'+subjects[1].asset);
      const inherited=d.layers.find(l=>[2,3,4,11].includes(l.asset));
      const {selected,alternatives}=e.halfway;hist[e.role][selected]++;
      assert.equal(alternatives.length,3);
      assert.equal(new Set(alternatives.map(a=>a.recipe)).size,3);
      assert.equal(new Set(alternatives.map(a=>a.closing)).size,3);
      assert.equal(alternatives[selected].recipe,e.recipe);
      assert.equal(alternatives[selected].score,Math.max(...alternatives.map(a=>a.score)));
      for(const [choice,a] of alternatives.entries()){
        offers++;const p=decodeRecipe(a.recipe),texts=p.layers.filter(word),stamps=p.layers.filter(isSubject);
        assert.equal(a.score,a.grade+a.preference);
        assert.equal(a.grade,revisionGrade(e.role,d,p,site,{brief:r.brief,rule:r.rule,motif:r.motif}));
        assert.ok(a.preference>=0&&a.preference<=165);assert.ok(a.reason.length>10);
        assert.notEqual(e.draft,a.recipe);assert.equal(texts[1].text,a.closing);
        assert.ok(stamps.some(s=>s.asset===subjects[0].asset)&&stamps.some(s=>s.asset===subjects[1].asset));
        assert.ok(after(texts[0],texts[1]));
        if(e.role==='captionist'){
          assert.equal(texts[2].text,a.voice);assert.ok(texts[2].size>=13);
          assert.ok(after(texts[0],texts[2])&&after(texts[2],texts[1]));
        }
        for(const l of texts)assert.ok(p.layers.every(x=>x===l||!intersects(x,l)));
        if(inherited){
          const mark=p.layers.find(l=>l.asset===inherited.asset);assert.deepEqual(mark,inherited);
          assert.ok(p.layers.every(x=>x===mark||!intersects(mark,x)));retained++;
        }
        if(i<48&&selected!==choice){
          testedChanges++;
          const swapped={...r,entries:r.entries.map(old=>old.seat===e.seat?{...old,recipe:a.recipe}:old)};
          payoutsChanged+=Number(originalResult(swapped).winners.join()!==fieldWinner);
        }
      }
    }
  }
  assert.equal(allScenes.size,24);assert.equal(offers,4608);assert.ok(retained>1000);
  for(const counts of Object.values(hist))assert.ok(counts.every(n=>n>0));
  assert.ok(payoutsChanged>0 && payoutsChanged<testedChanges);
  t.diagnostic(JSON.stringify({rooms:384,offers,retained,selected:hist,first48ChangedWinners:payoutsChanged,first48Counterfactuals:testedChanges}));
});

// The normal regression checks geometry exhaustively within its 384 commissions. This optional
// second stream samples more legal editions, seeds and contexts to exercise placement fallbacks.
test('12,000 pseudorandom legal commissions encode every alternate', {skip:process.env.TRENCHES_PRESS_STRESS!=='1'}, t=>{
  let state=0xb1096e41;
  function random32(){
    state^=state<<13;state^=state>>>17;state^=state<<5;
    return state>>>0;
  }
  const selected=Object.fromEntries(originalRoles.map(role=>[role,[0,0,0]]));
  for(let i=0;i<12000;i++){
    const options={seed:random32()*1048576+(random32()>>>12),brief:originalBriefs[random32()%6],
      rule:originalRules[random32()%4],motif:['bowl','chair','banner','radio',null][random32()%5],
      editionIds:[1,2,3,4].map(n=>(random32()%1000)*4+n)};
    const round=originalRound(options);
    for(const e of round.entries){
      selected[e.role][e.halfway.selected]++;
      assert.equal(e.halfway.alternatives.length,3);
    }
  }
  for(const counts of Object.values(selected))assert.ok(counts.every(n=>n>0));
  t.diagnostic(JSON.stringify({rooms:12000,submitted:48000,offers:144000,selected}));
});
