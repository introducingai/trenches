import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {originalBriefs,originalRules} from '../web/original-game.mjs';
import {playbills} from '../web/original-playbills.mjs';
import {originalStudyEntry} from '../web/original-game-v4.mjs';

const read=name=>JSON.parse(readFileSync(new URL('../web/'+name,import.meta.url),'utf8'));
const founding=read('theme-founding.json'),ferry=read('theme-ferry.json');

test('the Founding Season pack carries every published opening, alternative and voice into data',()=>{
  assert.deepEqual(founding.briefs.map(b=>b.text),originalBriefs);
  assert.deepEqual(founding.rules.map(r=>r.text),originalRules);
  for(const [i,b] of founding.briefs.entries()){
    assert.equal(b.scenes.length,playbills[i].length);
    for(const [j,scene] of b.scenes.entries()){
      const [actor,prop,setup,draft]=playbills[i][j];
      assert.deepEqual([scene.actor,scene.prop,scene.setup,scene.draft],[actor,prop,setup,draft]);
      const archived=originalStudyEntry({brief:b.text,seed:37},{role:'captionist',roomId:4,storyIndex:j});
      assert.deepEqual(scene.endings,archived.halfway.alternatives.map(option=>option.closing));
      assert.deepEqual(scene.voices,archived.halfway.alternatives.map(option=>option.voice));
    }
  }
});

test('the guest pack brings three commissions, printable alternatives, and a separate credited author',()=>{
  assert.equal(ferry.origin,'ai');
  assert.equal(ferry.interaction.halfway,'visitor-choice');
  assert.equal(ferry.editor,undefined);
  assert.notEqual(ferry.author,founding.author);
  assert.equal(ferry.briefs.length,3);
  assert.ok(ferry.loadouts.includes('night-clerk'));
  const seen=new Set();
  for(const b of ferry.briefs){
    assert.equal(b.scenes.length,4);
    for(const scene of b.scenes){
      assert.ok(!seen.has(scene.id));
      seen.add(scene.id);
      assert.equal(new Set([scene.draft,...scene.endings]).size,4);
      assert.equal(scene.cues.length,3);
      for(const line of [scene.setup,scene.draft,...scene.endings,...scene.voices]){
        assert.match(line,/^[ -~]+$/);
        assert.doesNotMatch(line,/[<>&]/);
        assert.ok(line.length<=32,line);
      }
    }
  }
  const ops=ferry.rules.flatMap(rule=>rule.effects.map(e=>e.op));
  assert.deepEqual(new Set(ops),new Set(['add','require','transform','forbid']));
});
