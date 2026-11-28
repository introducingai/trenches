// From the project directory: node pilot/scene-agency-audit.mjs VERSION train|holdout OUTPUT [TRAIN_JSON]
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {edition} from '../field/web/edition.mjs';
import {playbills} from '../field/web/original-playbills.mjs';
import {decodeRecipe} from '../field/web/original-press-v2.mjs';
import {originalRoles as roles,originalBriefs,originalRules} from '../field/web/original-game.mjs';

const [version,stage,output,trainingPath]=process.argv.slice(2);
if(!['3','4'].includes(version)||!['train','holdout'].includes(stage)||!output||(stage==='holdout'&&!trainingPath))
  throw Error('Usage: node pilot/scene-agency-audit.mjs 3|4 train|holdout OUTPUT [TRAIN_JSON]');
const root=new URL('../field/web/',import.meta.url);
const roomModule='original-game-v'+version+'.mjs',juryModule='press-jury-v'+version+'.mjs';
const game=await import(new URL(roomModule,root));
const digest=x=>createHash('sha256').update(x).digest('hex');
const sources={};
function pin(file){
  if(Object.hasOwn(sources,file))return;
  const body=readFileSync(new URL(file,root),'utf8');
  sources[file]=digest(body);
  for(const match of body.matchAll(/(?:from |import\()['"]\.\/([\w.-]+\.mjs)['"]/g))pin(match[1]);
}
for(const file of [roomModule,juryModule,'original-game.mjs','original-playbills.mjs','original-press-v2.mjs'])pin(file);
assert.equal(sources['press-jury-v3.mjs'],'8d311e01b4b486062ea04e150b0d59e54c15bcc16ed5a41f39c92ff1b7294ec3');
const training=trainingPath?JSON.parse(readFileSync(trainingPath,'utf8')):null;
if(training){
  assert.equal(training.version,Number(version));assert.equal(training.stage,'train');
  assert.deepEqual(training.sources,sources);
}
const N=stage==='train'?1536:3072;
const families=['traverse','court','return','comb'];
const pool=roles.map(()=>families.map(()=>[])), familyOf=[];
for(let id=1;id<=4000;id++){
  const family=edition(id,2).family;
  pool[(id-1)%4][family].push(id);
  familyOf[id]=families[family];
}
function sampler(panel){
  const domain='trenches/scene-agency/2026-11-28/1/'+panel+'/'+stage;
  let counter=0,block=Buffer.alloc(0),position=0,design=[];
  function word(){
    if(position===block.length){block=createHash('sha256').update(domain+'/'+counter++).digest();position=0;}
    const n=block.readUInt32BE(position);position+=4;return n;
  }
  function index(length){
    const limit=0x100000000-0x100000000%length;
    let n;do{n=word();}while(n>=limit);
    return n%length;
  }
  const pick=items=>items[index(items.length)];
  return i=>{
    if(i%1536===0){
      design=Array.from({length:1536},(_,k)=>k);
      for(let j=design.length-1;j>0;j--){const k=index(j+1);[design[j],design[k]]=[design[k],design[j]];}
    }
    const item=design[i%1536],bi=Math.floor(item/256),assignment=item%256;
    const editionIds=roles.map((role,j)=>panel==='balanced'?pick(pool[j][(assignment>>(j*2))&3]):
      role==='billposter'?3:j+1+4*index(1000));
    return {bi,input:{editionIds,brief:originalBriefs[bi],rule:pick(originalRules),motif:pick(['bowl','chair','radio','banner']),
      seed:word()*1048576+(word()>>>12)}};
  };
}
// Accumulate by room. Unexposed rooms contribute zero to numerator and denominator.
function cell(){return {x:0,y:0,xx:0,xy:0,yy:0,rooms:0};}
function add(c,x,y){
  c.x+=x;c.y+=y;c.xx+=x*x;c.xy+=x*y;c.yy+=y*y;if(x)c.rooms++;
}
const round=n=>Math.round(n*1e6)/1e6;
function report(c,clip=true){
  const p=c.y/c.x;
  if(!c.x)return {appearances:0,rooms:0,credit:0,perAppearance:null,clustered95:null};
  const se=Math.sqrt(Math.max(0,c.yy-2*p*c.xy+p*p*c.xx)*N/(N-1))/c.x;
  return {appearances:c.x,rooms:c.rooms,credit:round(c.y),perAppearance:round(p),
    clustered95:[round(clip?Math.max(0,p-1.96*se):p-1.96*se),round(clip?Math.min(1,p+1.96*se):p+1.96*se)]};
}
const idFor=(bi,si)=>'brief'+(bi+1)+'/scene'+(si+1);
const scenes=playbills.flatMap((stories,bi)=>stories.map((s,si)=>idFor(bi,si)));
const sceneNames=Object.fromEntries(playbills.flatMap((stories,bi)=>stories.map(([actor,object,setup],si)=>
  [idFor(bi,si),{brief:originalBriefs[bi],actor,object,setup}])));
function dealtScene(e,bi){
  const ids=new Set(decodeRecipe(e.draft).layers.filter(l=>l.kind==='cut'&&l.asset>=17).map(l=>l.asset));
  const matches=playbills[bi].map(([a,b],i)=>ids.has(a)&&ids.has(b)?i:-1).filter(n=>n>=0);
  assert.equal(matches.length,1,'Printed subject pair must identify one dealt scene');
  if(version==='4')assert.equal(e.storyIndex,matches[0]);
  return idFor(bi,matches[0]);
}
const keys=[...scenes,...families,...roles,...roles.flatMap(r=>families.map(f=>r+'/'+f)),'host3'];
const own=(w,seat)=>w.includes(seat)?1/w.length:0;
const same=(a,b)=>[...a].sort().join() === [...b].sort().join();
function changes(before,after,seat){
  const actual=own(before.winners,seat),alternative=own(after.winners,seat),delta=actual-alternative;
  const jurors=before.votes.filter(v=>v.seat!==seat);
  const changed=jurors.filter(v=>v.picks.join()!==after.votes.find(u=>u.seat===v.seat).picks.join()).length;
  return {actual,alternative,delta,actualBetter:+(delta>0),equal:+(delta===0),actualWorse:+(delta<0),
    changedWinners:+!same(before.winners,after.winners),changedPeerBallot:+(changed>0),shareChangedPeerBallots:changed/3};
}
function evaluate(panel){
  const draw=sampler(panel),inputs=createHash('sha256'),openings=createHash('sha256');
  const stats=new Map(keys.map(k=>[k,cell()])),predictor={},interventions={};
  let joint=0;
  for(let i=0;i<N;i++){
    const {bi,input}=draw(i);inputs.update(JSON.stringify(input)+'\n');
    const room=game.originalRound(input),ballot=game.originalResult(room);
    openings.update(JSON.stringify(room.entries.map(e=>[e.seat,e.role,e.editionId,e.draft]))+'\n');
    if(version==='4'&&i===0){
      const observable={...room,entries:room.entries.map(({seat,role,editionId,draft,recipe})=>
        ({seat,role,editionId,draft,recipe}))};
      assert.deepEqual(game.originalResult(observable),ballot,'The jury must replay from visible prints and room inputs.');
    }
    const credit=Object.fromEntries(room.entries.map(e=>[e.seat,own(ballot.winners,e.seat)]));
    const sceneOf=new Map(room.entries.map(e=>[e.seat,dealtScene(e,bi)]));
    assert.equal(new Set(sceneOf.values()).size,4);if(ballot.winners.length>1)joint++;
    const counts=new Map(),compared={},features=new Map();
    function observe(k,y){
      const values=counts.get(k)??[0,0];values[0]++;values[1]+=y;counts.set(k,values);
    }
    for(const e of room.entries){
      const scene=sceneOf.get(e.seat),family=familyOf[e.editionId],y=credit[e.seat];
      for(const k of [scene,e.role,family,e.role+'/'+family])observe(k,y);
      if(e.editionId===3&&e.role==='billposter')observe('host3',y);
      if(version!=='4')continue;
      const {alternatives,selected}=e.halfway,chosen=alternatives[selected];
      assert.equal(e.recipe,chosen.recipe);
      assert.equal(new Set(alternatives.map(a=>a.recipe)).size,alternatives.length);
      assert.ok(alternatives.length>=2);
      observe('offer/'+e.role+'/'+chosen.id,y);
      const selectedFeature='bySceneOffer/'+scene+'/'+e.role+'/'+chosen.id;
      const wording='byWording/brief'+(bi+1)+'/'+JSON.stringify(
        decodeRecipe(e.recipe).layers.filter(l=>l.kind==='text').map(l=>l.text));
      observe(selectedFeature,y);observe(wording,y);features.set(e.seat,{selectedFeature,wording});
      if(stage!=='holdout')continue;
      for(const [name,variants] of [['otherLegal',alternatives.filter((_,j)=>j!==selected)],
        ['noEdit',[{recipe:e.draft}]]]){
        const mean={};
        for(const variant of variants){
          const modified={...room,entries:room.entries.map(x=>x===e?{...e,recipe:variant.recipe}:x)};
          const after=game.originalResult(modified);
          const metrics=changes(ballot,after,e.seat);
          for(const [key,value] of Object.entries(metrics))mean[key]=(mean[key]??0)+value/variants.length;
        }
        for(const group of ['all',e.role]){
          const k=name+'/'+group,obj=compared[k]??={n:0,totals:{}};
          obj.n++;
          for(const [key,value] of Object.entries(mean))obj.totals[key]=(obj.totals[key]??0)+value;
        }
      }
    }
    for(const [k,[x,y]] of counts){
      if(!stats.has(k))stats.set(k,cell());
      add(stats.get(k),x,y);
    }
    for(const [group,{n,totals}] of Object.entries(compared)){
      const rows=interventions[group]??={};
      for(const [metric,y] of Object.entries(totals))add(rows[metric]??=cell(),n,y);
    }
    if(training){
      const scores=training.panels[panel].cells;
      const types=version==='4'?['scene','selectedFeature','wording']:['scene'];
      for(const type of types){
        let unseenSeats=0;
        const guide=room.entries.map(e=>{
          const base=scores[sceneOf.get(e.seat)];
          if(type==='scene')return base.credit/base.appearances;
          const feature=scores[features.get(e.seat)[type]];
          if(!feature)unseenSeats++;
          return ((feature?.credit??0)+4*base.credit/base.appearances)/((feature?.appearances??0)+4);
        });
        const max=Math.max(...guide),leaders=room.entries.filter((e,j)=>Math.abs(guide[j]-max)<1e-12);
        const prediction=leaders.reduce((n,e)=>n+credit[e.seat],0)/leaders.length;
        const hitAny=leaders.filter(e=>ballot.winners.includes(e.seat)).length/leaders.length;
        const prefix=type==='scene'?'':type+'/';
        for(const [metric,value] of Object.entries({fractional:prediction,hitAny,unseenFeatureShare:unseenSeats/4,
          uniformFractional:.25,uniformHitAny:ballot.winners.length/4}))
          add(predictor[prefix+metric]??=cell(),1,value);
      }
    }
  }
  const cells=Object.fromEntries([...stats].map(([k,c])=>[k,report(c)]));
  for(const s of scenes)assert.equal(cells[s].appearances,N/6);
  const prediction=Object.fromEntries(Object.entries(predictor).map(([k,c])=>[k,report(c)]));
  return {rooms:N,inputSha256:inputs.digest('hex'),openingDraftsSha256:openings.digest('hex'),jointWins:joint,cells,prediction,
    agency:Object.fromEntries(Object.entries(interventions).map(([group,metrics])=>[group,Object.fromEntries(
      Object.entries(metrics).map(([m,c])=>[m,report(c,m!=='delta')]))])),
    ...(training?{misses:{scenes:scenes.filter(k=>cells[k].perAppearance<.15||cells[k].perAppearance>.35),
      families:families.filter(k=>cells[k].perAppearance<.22||cells[k].perAppearance>.28),
      predictor:prediction.fractional.perAppearance>.35}}:{})};
}
const panels={};
for(const panel of ['balanced','live']){panels[panel]=evaluate(panel);console.error(version,stage,panel,'complete');}
writeFileSync(output,JSON.stringify({schema:'trenches/scene-agency/1',version:Number(version),stage,sources,sceneNames,
  trainingSha256:training?digest(readFileSync(trainingPath)):null,panels},null,2)+'\n');
