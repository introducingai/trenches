import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {originalRound,originalStudyEntry,originalRoles,originalBriefs,originalRules} from '../../field/web/original-game-v3.mjs';
import {decodeRecipe,encodeRecipe,renderRecipe} from '../../field/web/original-press-v2.mjs';

const fixture=JSON.parse(readFileSync(new URL('fixtures/field-round-v2.json',import.meta.url))).record;
const props={bowl:3,chair:2,radio:4,banner:11};
const options=i=>({seed:i,brief:originalBriefs[i%6],rule:originalRules[Math.floor(i/6)%4],
  motif:['bowl','chair','banner','radio',null][Math.floor(i/24)%5],editionIds:[1,2,3,4].map(n=>((i*137+n*563)%1000)*4+n)});
const textOf=p=>p.layers.filter(l=>l.kind==='text');
const after=(a,b)=>b.y>=a.y+a.size+8 || (Math.abs(b.y+b.size-a.y-a.size)<=2&&b.x>=a.x+a.width+8);
const height=l=>l.kind==='text'?l.size+3:l.height;
const contact=(a,b)=>a.x<b.x+b.width&&b.x<a.x+a.width&&a.y<b.y+height(b)&&b.y<a.y+height(a);

test('replay the reported #0003 and #0852 side by side with the same brief, room, motif and seed',()=>{
  const current=originalRound(fixture);
  assert.equal(current.version,3);
  for(const previous of fixture.entries){
    assert.equal('0x'+createHash('sha256').update(renderRecipe(previous.recipe)).digest('hex'),previous.svgSha256);
    const revised=current.entries.find(e=>e.seat===previous.seat);
    assert.deepEqual([revised.role,revised.editionId],[previous.role,previous.editionId]);
    assert.deepEqual(textOf(decodeRecipe(revised.recipe)).slice(0,2).map(l=>l.text),textOf(decodeRecipe(previous.recipe)).map(l=>l.text));
  }
  const old=decodeRecipe(fixture.entries.find(e=>e.editionId===3).recipe);
  const fresh=decodeRecipe(current.entries.find(e=>e.editionId===3).recipe);
  assert.ok(textOf(old)[0].y>textOf(old)[1].y);
  assert.ok(after(...textOf(fresh)));
  assert.equal(fresh.layers.find(l=>l.asset===3).width,38);
  const caption=decodeRecipe(current.entries.find(e=>e.role==='captionist').recipe);
  assert.equal(textOf(caption)[2].text,'"AFTER YOU."');
  assert.equal(textOf(caption)[2].size,13);
});

test('the current stager reads in order and preserves every chosen full-size carried object over 512 rooms',t=>{
  const quotes=new Set(),positions=new Set(),stocks=new Set();
  let bowls=0,totalCarried=0,returned=0,totalRecipes=0;
  for(let i=0;i<512;i++){
    const r=originalRound(options(i));
    r.entries.forEach(e=>{
      if(e.carried)totalCarried++;
      if(e.carried&&r.motif==='bowl')bowls++;
      if(e.method==='Read around the return')returned++;
      for(const hex of [e.recipe,e.draft,e.otherDraft]){
        const p=decodeRecipe(hex),[setup,ending,slip]=textOf(p);
        assert.equal(encodeRecipe(p),hex);
        assert.ok(after(setup,ending));totalRecipes++;
        positions.add(setup.x+'/'+setup.y);stocks.add(p.paper);
        const inherited=p.layers.filter(l=>Object.values(props).includes(l.asset));
        assert.equal(inherited.length,Number(e.carried));
        for(const l of inherited){
          assert.equal(l.asset,props[r.motif]);assert.equal(l.width,38);assert.equal(l.height,38);
          assert.ok(!l.crop && l.x>=14 && l.y>=14 && l.x+l.width<=226 && l.y+l.height<=226);
          assert.ok(p.layers.every(other=>l===other||!contact(l,other)),'carried image is occluded');
        }
        for(const l of textOf(p))assert.ok(p.layers.every(other=>l===other||!contact(l,other)));
        if(hex!==e.recipe||e.role!=='captionist'){assert.equal(slip,undefined);continue;}
        assert.match(slip.text,/^"[A-Z0-9 !?.]+"$/);
        assert.ok(slip.size>=13&&after(setup,slip)&&after(slip,ending));
        const pointer=p.layers.find(l=>l.asset===9);
        assert.ok(pointer&&pointer.y===slip.y&&pointer.ink===slip.ink);
        assert.ok(pointer.x+pointer.width+4===slip.x||slip.x+slip.width+4===pointer.x);
        quotes.add(slip.text);
      }
    });
  }
  assert.equal(totalRecipes,6144);assert.equal(quotes.size,24);assert.equal(stocks.size,4);assert.ok(positions.size>100);
  t.diagnostic(totalRecipes+' checked recipes; '+returned+' returned-room finals; '+totalCarried+' carried prints including '+bowls+' clear bowls; '+quotes.size+' literal Captionist asides');
});

test('dense Captionist frames and the controlled maker station use the same production rendering path',()=>{
  const difficult=[
    {editionIds:[2389,2026,1295,2060],seed:3298434838490642,brief:originalBriefs[2],rule:originalRules[3],motif:'banner'},
    {editionIds:[1445,2722,1067,1736],seed:4406079842855254,brief:originalBriefs[1],rule:originalRules[3],motif:'bowl'},
    options(30),options(907)
  ];
  for(const o of difficult)
    for(const e of originalRound(o).entries)
      assert.deepEqual(originalStudyEntry(o,{role:e.role,roomId:e.editionId}),e);
  const controlled=originalRoles.map(role=>originalStudyEntry(options(1),{role,roomId:3,storyIndex:1}));
  assert.equal(new Set(controlled.map(e=>e.editionId)).size,1);
  assert.equal(new Set(controlled.map(e=>textOf(decodeRecipe(e.draft))[0].text)).size,1);
  assert.equal(new Set(controlled.map(e=>e.recipe)).size,4);
});
