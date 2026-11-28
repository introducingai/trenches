import test from 'node:test';
import assert from 'node:assert/strict';
import {resolveThemeBundle,proposalRegistry} from '../web/theme-catalogue.mjs';
import {buildThemeRound,judgeThemeRound} from '../web/theme-game.mjs';
import {themeRoom,validateThemeEffects} from '../web/theme-print.mjs';
import {decodeRecipe} from '../web/original-press-v2.mjs';

const familyEditions=[];
const firstByFamily=new Map();
for(let id=1;firstByFamily.size<4;id++){
  const family=themeRoom(id).kind;
  if(!firstByFamily.has(family))firstByFamily.set(family,id);
}
familyEditions.push(...firstByFamily.values());

test('both packs keep the opening under all shipped rules and all three formats in all four families',()=>{
  for(const id of ['founding-season','after-the-last-ferry']){
    const b=resolveThemeBundle(id);
    for(const brief of b.theme.briefs)for(const rule of b.theme.rules)for(const template of b.templates){
      const options={seed:67,briefId:brief.id,ruleId:rule.id,templateId:template.id,editionIds:familyEditions};
      const opened=buildThemeRound(b,options,'draft'),revised=buildThemeRound(b,options,'revised');
      assert.deepEqual(opened.entries.map(e=>e.draft),revised.entries.map(e=>e.draft));
      assert.equal(new Set(revised.entries.map(e=>e.sceneId)).size,4);
      for(const [i,e] of revised.entries.entries()){
        assert.equal(opened.entries[i].recipe,undefined);
        assert.equal(opened.entries[i].halfway,undefined);
        const scene=brief.scenes.find(s=>s.id===e.sceneId);
        assert.equal(e.credit.scene,scene.author??b.theme.author);
        const {alternatives,selected}=e.halfway;
        assert.equal(alternatives.length,3);assert.equal(e.recipe,alternatives[selected].recipe);
        assert.equal(Math.max(...alternatives.map(a=>a.score)),alternatives[selected].score);
        for(const a of alternatives){
          assert.equal(decodeRecipe(a.recipe).layers.filter(l=>l.kind==='text')[1].text,a.closing);
          assert(validateThemeEffects(rule,scene,e.draft,a.recipe));
        }
      }
      const guest=['D','A','C'],verdict=judgeThemeRound(b,revised,guest);
      assert.deepEqual(verdict.votes.at(-1).picks,guest);
      assert.deepEqual(verdict,judgeThemeRound(b,JSON.parse(JSON.stringify(revised)),guest));
    }
  }
});

test('author-supplied spatial grammar, composed tool and fifth resident work from data alone',()=>{
  const source=resolveThemeBundle('founding-season');
  const rooms=Object.fromEntries(['line','court','return','slots'].map((kind,i)=>[
    kind,{drop:i*2,spread:-i*2,panels:[{x:6+8*i,y:40+i,width:66,height:64},{x:140+i*4,y:72-i*3,width:64,height:70}]}
  ]));
  const template={kind:'template',id:'oblique-claim',version:1,title:'Oblique claim form',author:'Test editor',layout:'panels',rooms};
  const tool={kind:'tool',id:'mark-and-register',version:1,title:'Mark and register',author:'Test editor',
    steps:[{operation:'mark',target:'actor',block:8},{operation:'paste',target:'prop',block:6}]};
  const old=source.loadouts[0],resident={...old,id:'registrar',role:'registrar',title:'Registrar',address:'prop',
    templates:[template.id],tools:[tool.id,...old.tools.slice(1)]};
  const theme={...source.theme,id:'oblique-printshop',title:'Oblique Printshop',
    templates:[...source.theme.templates,template.id],loadouts:[...source.theme.loadouts,resident.id]};
  const reg=proposalRegistry([tool,template,resident,theme]),bundle=reg.bundle(theme.id);
  const loadoutIds=[resident.id,...theme.loadouts.slice(1,4)];
  for(const editionId of familyEditions){
    const otherEditions=[100,200,300,400].filter(x=>x!==editionId).slice(0,3);
    const options={seed:36,editionIds:[editionId,...otherEditions],templateId:template.id,loadoutIds,ruleId:'graft-caption'};
    const round=buildThemeRound(bundle,options),print=round.entries.find(e=>e.role==='registrar');
    assert.equal(print.templateId,template.id);
    const emitted=print.halfway.alternatives[0];
    assert.equal(emitted.id,tool.id);
    const figure=decodeRecipe(emitted.recipe).layers.filter(l=>l.kind==='cut');
    const slots=rooms[themeRoom(editionId).kind].panels;
    slots.forEach((p,i)=>{
      const layer=figure[i];
      assert(layer.x>=p.x&&layer.y>=p.y&&layer.x+layer.width<=p.x+p.width&&layer.y+layer.height<=p.y+p.height);
    });
    assert.deepEqual(figure.slice(-2).map(x=>x.asset),[8,6]);
    assert.deepEqual(round,buildThemeRound(reg.replay(round.pins),options));
  }
});

test('the material check rejects an unchanged illegal result and measured family anchors move the figures',()=>{
  const b=resolveThemeBundle('founding-season'),brief=b.theme.briefs[0],rule=b.theme.rules.find(r=>r.id==='reverse-face');
  const options={seed:13,briefId:brief.id,ruleId:rule.id,editionIds:[3,22,44,66],templateId:'exchange'};
  const one=buildThemeRound(b,options),entry=one.entries.find(e=>e.editionId===3);
  const scene=brief.scenes.find(s=>s.id===entry.sceneId);
  assert.throws(()=>validateThemeEffects(rule,scene,entry.draft,entry.draft),/reversed/);
  const sameFamily=[];
  for(let id=4;sameFamily.length<5;id++)if(!options.editionIds.includes(id)&&themeRoom(id).kind===themeRoom(3).kind)sameFamily.push(id);
  const positions=new Set();
  for(const id of sameFamily){
    const r=buildThemeRound(b,{...options,editionIds:[id,...options.editionIds.slice(1)]},'draft');
    const e=r.entries.find(e=>e.editionId===id),[actor,prop]=decodeRecipe(e.draft).layers;
    positions.add(JSON.stringify([actor.x,actor.y,prop.x,prop.y]));
  }
  assert(positions.size>1);
});

test('a newer referenced tool and loadout keep their exact versions when one pack retains both revisions',()=>{
  const source=resolveThemeBundle(),first=source.loadouts[0],tool=source.tools.find(t=>t.id===first.tools[0]);
  const next={...tool,version:2,title:'Later impression',target:'prop'};
  const changed={...first,version:2,title:'Second shift',tools:[next.id+'@2',...first.tools.slice(1)]};
  const theme={...source.theme,id:'two-shifts',loadouts:[...source.theme.loadouts,changed.id+'@2']};
  const registry=proposalRegistry([next,changed,theme]),b=registry.bundle(theme.id);
  const other=source.theme.loadouts.slice(1,4);
  const late=buildThemeRound(b,{seed:8,loadoutIds:[changed.id+'@2',...other]});
  const early=buildThemeRound(b,{seed:8,loadoutIds:[first.id,...other]});
  assert.equal(late.entries.find(e=>e.role===changed.role).halfway.alternatives[0].id,next.id+'@2');
  assert.equal(early.entries.find(e=>e.role===first.role).halfway.alternatives[0].id,tool.id);
  assert.deepEqual(judgeThemeRound(b,late),judgeThemeRound(registry.replay(late.pins),late));
  assert.throws(()=>buildThemeRound(b,{seed:8,loadoutIds:[first.id,changed.id+'@2',...other.slice(0,2)]}),/distinct/);
});

test('every halfway card in a visitor-choice commission acts on the same committed opening',()=>{
  const b=resolveThemeBundle('after-the-last-ferry');
  const opts={seed:147,briefId:b.theme.briefs[0].id,editionIds:familyEditions};
  const papers=room=>room.entries.map(({seat,draft})=>({seat,draft}));
  const original=papers(buildThemeRound(b,opts,'draft')),outcomes=new Set();
  for(const rule of b.theme.rules){
    const r=buildThemeRound(b,{...opts,ruleId:rule.id});
    assert.deepEqual(papers(r),original);
    outcomes.add(r.entries.map(e=>e.recipe).join(','));
  }
  assert.equal(outcomes.size,b.theme.rules.length);
});
