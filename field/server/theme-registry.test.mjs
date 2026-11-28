import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cuts} from '../web/original-kit-v2.mjs';
import {fingerprint,canonicalJSON,makeThemeRegistry} from '../web/theme-registry.mjs';
import {proposalRegistry,themeRegistry} from '../web/theme-catalogue.mjs';
import {stageRequest,authorCommand} from '../scripts/theme-author.mjs';

const archive=authorCommand(['archive','after-the-last-ferry']);
const copy=x=>structuredClone(x);
const key=o=>o.kind+'/'+o.id+'@'+o.version;
const draftTheme=()=>({...copy(themeRegistry.get('theme','after-the-last-ferry')),id:'local-window',author:'Test author'});

test('identity binds canonical authored UTF-8 and all 64 original plate drawings',()=>{
  for(const n of [0,1,50,55,56,57,63,64,65,128,729,8000]){
    const data={é:'A'.repeat(n),arr:[2,' café 🌊',null]},native=createHash('sha256').update(canonicalJSON(data)).digest('hex');
    assert.equal(fingerprint(data),native);
    assert.equal(fingerprint({arr:data.arr,é:data.é}),native);
  }
  assert.equal(fingerprint(cuts),themeRegistry.get('kit','market-64').artSha256);
  assert.throws(()=>fingerprint({n:Infinity}));
  assert.throws(()=>fingerprint(JSON.parse('{"__proto__":0}')));
});

test('archived receipts pin every named dependency and survive retirement and later versions',()=>{
  const theme=themeRegistry.get('theme','after-the-last-ferry'),old=themeRegistry.bundle(theme.id);
  assert.equal(old.pins.length,26);assert.equal(old.loadouts.length,5);
  const states=Object.fromEntries(archive.objects.map(o=>[key(o),'retired']));
  const next={...copy(theme),version:2,author:'Another author'};states[key(next)]='trial';
  const later=makeThemeRegistry({objects:[...archive.objects,next],states});
  assert.deepEqual(later.list('theme').map(o=>o.version),[2]);
  assert.deepEqual(later.replay(archive.pins),old);
  const changed=copy(archive.objects);changed.find(o=>o.kind==='tool').title+='?';
  const changedRegistry=makeThemeRegistry({objects:changed});
  assert.throws(()=>changedRegistry.replay(archive.pins),/Fingerprint mismatch/);
  assert.throws(()=>later.replay(archive.pins.slice(1)),/closure|theme/);
  assert.throws(()=>later.replay([...archive.pins,archive.pins[0]]),/closure|theme/);
  assert.throws(()=>later.replay(archive.pins.toReversed()),/closure/);
  assert.throws(()=>{old.kit.blocks[0].label='altered';},TypeError);
});

test('drafts link new component revisions without silently upgrading older references',()=>{
  const v1=themeRegistry.get('tool','post-notice');
  const v2={...copy(v1),version:2,block:12};
  const resident={...copy(themeRegistry.get('loadout','billposter')),id:'counter-clerk',tools:['post-notice@2','paste-label','split-bill']};
  const theme=draftTheme();theme.loadouts[0]='counter-clerk';
  const r=proposalRegistry([v2,resident,theme]),b=r.bundle(theme.id);
  assert.equal(r.stage(theme),'draft');assert(!r.list('theme').some(o=>o.id===theme.id));
  assert(b.tools.some(t=>t.id==='post-notice'&&t.version===1));
  assert(b.tools.some(t=>t.id==='post-notice'&&t.version===2));
  assert(!r.bundle('founding-season').tools.some(t=>t.version===2));
  assert.throws(()=>proposalRegistry({...v1,block:12}),/already exists/);
  assert.equal(proposalRegistry(copy(v1)).pin(v1).sha256,themeRegistry.pin(v1).sha256);
});

test('registry rejects undeclared executable fields, bad references and contradictory operations',()=>{
  const theme=draftTheme();
  const badRule=(effects)=>({...theme,interaction:{halfway:'draw'},rules:[{id:'custom',text:'Apply the rule.',effects}]});
  const tool={kind:'tool',id:'compound',version:1,title:'Compound',author:'Visitor',
    steps:[{operation:'mark',target:'actor',block:8},{operation:'paste',target:'prop',block:6}]};
  assert.equal(proposalRegistry(tool).get('tool','compound').steps.length,2);
  assert.throws(()=>proposalRegistry({...tool,operation:'mark'}),/Unknown field/);
  assert.throws(()=>proposalRegistry({...tool,steps:[...Array(2)].map(()=>({operation:'splice',target:'actor',block:7}))}),/splice/);
  assert.throws(()=>proposalRegistry({...theme,script:'alert(1)'}),/Unknown field/);
  assert.throws(()=>proposalRegistry({...theme,kit:'lost-kit'}),/Unknown revision/);
  assert.throws(()=>proposalRegistry(badRule([{op:'forbid',target:'block',value:theme.briefs[0].scenes[0].actor}])),/required/);
  assert.throws(()=>proposalRegistry(badRule([{op:'rename',target:'actor',value:'flip'}])),/Unknown/);
  assert.throws(()=>proposalRegistry({...theme,briefs:[{...theme.briefs[0],scenes:[]}]}),/Expected array/);
});

test('stage changes keep identities fixed and require a matching technical report for live',()=>{
  const theme=draftTheme(),r=proposalRegistry(theme);
  const base={curator:'Field editor',theme,registry:r},pins=r.bundle(theme.id).pins;
  const trial=stageRequest({...base,current:'draft',next:'trial'});
  assert.equal(trial.sha256,r.pin(theme).sha256);assert.equal(trial.bundleSha256,fingerprint(pins));
  assert.throws(()=>stageRequest({...base,current:'draft',next:'live'}),/transition/);
  assert.throws(()=>stageRequest({...base,current:'trial',next:'live'}),/report/);
  const identity={runtimeSha256:'a'.repeat(64),auditorSha256:'b'.repeat(64)};
  const report={runtimeSha256:identity.runtimeSha256,auditSha256:identity.auditorSha256,schema:'trenches/theme-audit/1',eligibleForLive:true,bundleSha256:fingerprint(pins),pins,holdout:{balanced:{passes:true},live:{passes:true}}};
  const live=stageRequest({...base,current:'trial',next:'live',report,reportText:JSON.stringify(report),identity});
  assert.throws(()=>stageRequest({...base,current:'trial',next:'live',report,reportText:JSON.stringify(report),identity:{...identity,runtimeSha256:'c'.repeat(64)}}),/report/);
  const court=copy(themeRegistry.get('template','notice'));court.id='another-notice';court.rooms.court.drop++;
  const changed=draftTheme();changed.templates.push(court.id);
  const r2=proposalRegistry(court,changed);
  assert.throws(()=>stageRequest({...base,theme:changed,registry:r2,current:'trial',next:'live',report,reportText:JSON.stringify(report),identity}),/report/);
  const resident=r.get('loadout','night-clerk');
  const component=stageRequest({...base,subject:resident,current:'trial',next:'retired'});
  assert.equal(component.id,'night-clerk');assert.equal(component.context.id,theme.id);
  assert.throws(()=>stageRequest({...base,subject:r.get('theme','founding-season'),current:'trial',next:'retired'}),/subject/);
  assert.equal(live.stage,'live');assert.equal(live.auditSha256.length,64);
  assert.throws(()=>stageRequest({...base,current:'trial',next:'live',report:{...report,pins:pins.slice(1)}}),/report/);
  assert.throws(()=>stageRequest({...base,current:'retired',next:'trial'}),/transition/);
});
