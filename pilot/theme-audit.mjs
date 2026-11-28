// Run from any directory. No wallet or network required.
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {fingerprint} from '../field/web/theme-registry.mjs';
import {themeRegistry,proposalRegistry} from '../field/web/theme-catalogue.mjs';
import {buildThemeRound,judgeThemeRound} from '../field/web/theme-game.mjs';
import {themeRoom,composeThemePrint,validateThemeEffects} from '../field/web/theme-print.mjs';
import {themeGrades} from '../field/web/theme-jury.mjs';
import {edition} from '../field/web/edition.mjs';
import {encodeRecipe,decodeRecipe,renderRecipe} from '../field/web/original-press-v2.mjs';

const sum=s=>createHash('sha256').update(s).digest('hex');
const familyNames=['Folded traverse','Sounding court','Returned enclosure','Evaluation comb'];
const family=[],stock=Array.from({length:4},()=>Array.from({length:4},()=>[]));
for(let id=1;id<=4000;id++){const k=edition(id,2).family;family[id]=k;stock[(id-1)%4][k].push(id);}
const exact=x=>x.includes('@')?x:x+'@1';
const refFor=x=>x.version===1?x.id:x.id+'@'+x.version;
const match=(rows,ref)=>rows.find(x=>x.id+'@'+x.version===exact(ref));
const rate=(n,d)=>d===0?null:Math.round(n/d*1e6)/1e6;
function drawSource(domain){
  let counter=0,bytes=Buffer.alloc(0),cursor=0;
  return size=>{
    if(!Number.isSafeInteger(size)||size<=0)throw Error('Empty audit draw');
    const limit=2**32-(2**32%size);
    let n;
    do{
      if(cursor===bytes.length){bytes=createHash('sha256').update(domain+'/'+counter++).digest();cursor=0;}
      n=bytes.readUInt32BE(cursor);cursor+=4;
    }while(n>=limit);
    return n%size;
  };
}
function credit(result,seat){return result.winners.includes(seat)?1/result.winners.length:0;}
function mutate(room,seat,recipe){return {...room,entries:room.entries.map(e=>e.seat===seat?{...e,recipe}:e)};}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function reletter(recipe,change){
  const p=decodeRecipe(recipe);
  let typeIndex=0;
  return encodeRecipe({...p,layers:p.layers.map(l=>l.kind==='text'?{...l,text:change(l,typeIndex++)}:l)});
}
function tally(cells,k,won){
  const cell=cells[k]??={wins:0,appearances:0};
  cell.wins+=won;cell.appearances++;
}
function summarize(cells){
  return Object.fromEntries(Object.entries(cells).map(([k,c])=>[k,{...c,wins:rate(c.wins,1),rate:rate(c.wins,c.appearances)}]));
}
function measuredPair(s,original,substitute){
  const diff=original-substitute;
  s.n++;s.gain+=diff;
  if(diff>0)s.preferOriginal++;
  else if(diff===0)s.ties++;
}
const paired=()=>({n:0,gain:0,preferOriginal:0,ties:0});
const closePair=s=>({...s,averageGain:rate(s.gain,s.n),originalPreference:rate(s.preferOriginal,s.n),tieRate:rate(s.ties,s.n)});
function materialProof(bundle){
  const seen=new Set(),digest=createHash('sha256');
  let rooms=0,recipes=0,materialCells=0,matrixRecipes=0;
  function inspect(recipe){
    const svg=renderRecipe(recipe);
    if(!svg.includes('<text')||!svg.includes('<svg'))throw Error('Missing impression');
    digest.update(svg);seen.add(recipe);recipes++;
  }
  for(const brief of bundle.theme.briefs)for(const rule of bundle.theme.rules)
    for(const template of bundle.templates)for(let f=0;f<4;f++){
      const editionIds=stock.map(line=>line[f][0]);
      const room=buildThemeRound(bundle,{seed:rooms+1,briefId:brief.id,ruleId:rule.id,editionIds,templateId:refFor(template)});
      rooms++;
      for(const e of room.entries)for(const recipe of [e.draft,...e.halfway.alternatives.map(x=>x.recipe)])inspect(recipe);
      // A four-seat game cannot cover optional makers or a brief with >4 scenes
      // in one deal. Exercise every legal offer for each authorable combination.
      for(const scene of brief.scenes)for(const [i,loadout] of bundle.loadouts.entries()){
        const site=themeRoom(editionIds[i%4]);
        for(const variant of [0,1]){
          const drawing={scene,template,kit:bundle.kit,site,variant,ink:1+(i%4),paper:f};
          const draft=composeThemePrint(drawing);
          inspect(draft);matrixRecipes++;
          for(const [endingIndex,id] of loadout.tools.entries()){
            const recipe=composeThemePrint({...drawing,rule,tool:match(bundle.tools,id),endingIndex});
            validateThemeEffects(rule,scene,draft,recipe);
            inspect(recipe);matrixRecipes++;
          }
        }
        materialCells++;
      }
    }
  return {rooms,rendered:recipes,matrixRecipes,sceneLoadoutRuleTemplateFamilyCells:materialCells,
    sceneRuleTemplateFamilyCells:materialCells/bundle.loadouts.length,distinctRecipes:seen.size,sha256:digest.digest('hex')};
}
function compareControls(bundle,room,main,ctx,s){
  const profiles=room.entries.map(e=>match(bundle.jurors,match(bundle.loadouts,e.loadoutId).juror));
  const wrong=ctx.wrong;
  const masked=room.entries.map(e=>({...e,recipe:reletter(e.recipe,l=>l.text.replace(/[a-z]/gi,'X'))}));
  const blank=judgeThemeRound(bundle,{...room,entries:masked});
  s.maskedBallots+=Number(!same(main.votes,blank.votes));s.maskedWinners+=Number(!same(main.winners,blank.winners));
  for(const [i,e] of room.entries.entries()){
    const scene=ctx.brief.scenes.find(o=>o.id===e.sceneId);
    const peers=profiles.filter((_,j)=>j!==i);
    const reading=recipe=>themeGrades(peers,{draft:e.draft,recipe,scene,brief:ctx.brief,rule:ctx.rule}).reduce((a,b)=>a+b,0)/peers.length;
    const chosen=reading(e.recipe),l=decodeRecipe(e.recipe).layers.filter(l=>l.kind==='text')[1];
    const words=l.text.split(/\s+/),reverse=words.toReversed().join(' ');
    if(reverse!==l.text){
      const recipe=reletter(e.recipe,(old,j)=>j===1?reverse:old.text);
      measuredPair(s.reversed,chosen,reading(recipe));
    }
    // Of the legally sized alternatives, use the closest length. This avoids a
    // reward caused by setting the replacement in smaller type or moving ink.
    const alien=wrong.filter(text=>text!==l.text&&l.width*5>=2*l.size*text.length)
      .sort((a,b)=>Math.abs(a.length-l.text.length)-Math.abs(b.length-l.text.length)||a.localeCompare(b))[0];
    if(alien){
      const recipe=reletter(e.recipe,(old,j)=>j===1?alien:old.text);
      measuredPair(s.offBrief,chosen,reading(recipe));
    }
    const original=credit(main,e.seat);
    const variants=e.halfway.alternatives.filter((_,j)=>j!==e.halfway.selected);
    for(const alt of variants){
      const next=judgeThemeRound(bundle,mutate(room,e.seat,alt.recipe));
      measuredPair(s.other,original,credit(next,e.seat));s.changedWinners+=Number(!same(next.winners,main.winners));
    }
    const no=judgeThemeRound(bundle,mutate(room,e.seat,e.draft));
    measuredPair(s.noEdit,original,credit(no,e.seat));
  }
}
function panel(bundle,name,stage,training,guestChair){
  const {theme}=bundle;
  const domain=['trenches/theme-audit/1',theme.id,theme.version,name,stage];
  if(guestChair)domain.push('guest-chair',guestChair);
  const random=drawSource(domain.join('/'));
  const inp=createHash('sha256'),stats={scenes:{},families:{},loadouts:{},templates:{}};
  const s={maskedBallots:0,maskedWinners:0,reversed:paired(),offBrief:paired(),other:paired(),noEdit:paired(),changedWinners:0};
  let rooms=0,ties=0,hits=0;
  for(const brief of theme.briefs){
    const wrong=theme.briefs.filter(b=>b!==brief).flatMap(b=>b.scenes.flatMap(o=>o.endings));
    for(let assignment=0;assignment<256;assignment++){
      const editionIds=stock.map((row,i)=>{
        if(name==='live')return i===2?3:1+i+4*random(1000);
        const cell=row[(assignment>>(2*i))%4];return cell[random(cell.length)];
      });
      const rule=theme.rules[random(theme.rules.length)];
      const input={seed:random(2**26)*2**26+random(2**26),briefId:brief.id,ruleId:rule.id,editionIds};
      if(guestChair)input.loadoutIds=[...bundle.loadouts.slice(0,3).map(refFor),guestChair];
      inp.update(JSON.stringify(input)+'\n');
      const room=buildThemeRound(bundle,input),r=judgeThemeRound(bundle,room);
      rooms++;if(r.winners.length>1)ties++;
      for(const e of room.entries){
        const gain=credit(r,e.seat);
        tally(stats.scenes,brief.id+'/'+e.sceneId,gain);
        tally(stats.families,familyNames[family[e.editionId]],gain);
        tally(stats.loadouts,e.loadoutId,gain);tally(stats.templates,e.templateId,gain);
      }
      if(training){
        const weights=room.entries.map(e=>training.scenes[brief.id+'/'+e.sceneId]?.rate??.25);
        const top=Math.max(...weights),leaders=room.entries.filter((_,j)=>weights[j]===top);
        hits+=leaders.reduce((n,e)=>n+credit(r,e.seat),0)/leaders.length;
        compareControls(bundle,room,r,{brief,rule,wrong},s);
      }
    }
  }
  const cells=Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,summarize(v)]));
  const data={rooms,ties,inputSha256:inp.digest('hex'),...cells};
  if(training){
    const outside=(cell,lo,hi)=>Object.entries(cell).filter(([,c])=>c.rate<lo||c.rate>hi).map(([id])=>id);
    const prediction=rate(hits,rooms),masked=rate(s.maskedBallots,rooms);
    const reversed=closePair(s.reversed),offBrief=closePair(s.offBrief),other=closePair(s.other);
    data.tieRate=rate(ties,rooms);
    data.controls={sceneOnlyPrediction:prediction,maskBallotsChanged:masked,maskWinnersChanged:rate(s.maskedWinners,rooms),
      reverseWords:reversed,offBrief,otherEdit:other,otherEditWinnersChanged:rate(s.changedWinners,s.other.n),noEdit:closePair(s.noEdit)};
    const sceneMisses=outside(cells.scenes,.15,.35),familyMisses=outside(cells.families,.22,.28);
    for(const b of theme.briefs)for(const scene of b.scenes){
      const id=b.id+'/'+scene.id;
      if(!cells.scenes[id]||!training.scenes[id])if(!sceneMisses.includes(id))sceneMisses.push(id);
    }
    const rolesCovered=Object.values(cells.loadouts).length===4;
    data.roleReviewMisses=outside(cells.loadouts,.10,.40);
    data.gates={sceneMisses,familyMisses,deal:prediction<=.35,roleConcentration:rolesCovered&&!data.roleReviewMisses.length,competition:ties/rooms<.5,mask:masked>=.75,
      ordered:reversed.n>0&&reversed.originalPreference>=.7,context:offBrief.n>0&&offBrief.originalPreference>=.7,choice:other.averageGain>=0};
    data.passes=sceneMisses.length===0&&familyMisses.length===0&&Object.entries(data.gates).filter(([k])=>!k.endsWith('Misses')).every(([,x])=>x);
  }
  return data;
}
export function auditBundle(bundle,{trainOnly=false}={}){
  const projection=materialProof(bundle);
  const training={},holdout={};
  for(const name of ['balanced','live']){
    training[name]=panel(bundle,name,'train');
    if(!trainOnly)holdout[name]=panel(bundle,name,'holdout',training[name]);
  }
  const extra=bundle.loadouts.slice(4).map(refFor),chairPanels={};
  if(!trainOnly)for(const ref of extra){
    const train=panel(bundle,'live','train',undefined,ref);
    chairPanels[ref]={training:train,holdout:panel(bundle,'live','holdout',train,ref)};
  }
  const optionalRosters={scope:'field-fourth-chair',expected:extra,tested:Object.keys(chairPanels),panels:chairPanels,
    allPass:!trainOnly&&Object.keys(chairPanels).length===extra.length&&Object.values(chairPanels).every(p=>p.holdout.passes)};
  const sources=Object.fromEntries(['theme-game.mjs','theme-print.mjs','theme-jury.mjs','theme-registry.mjs','theme-catalogue.mjs']
    .map(n=>[n,sum(readFileSync(new URL('../field/web/'+n,import.meta.url)))]));
  const runtime=JSON.parse(readFileSync(new URL('../field/web/theme-runtime-v1.json',import.meta.url)));
  if(!trainOnly)for(const [file,hash] of Object.entries(runtime.sourceSha256)){
    if(sum(readFileSync(new URL('../field/web/'+file,import.meta.url)))!==hash)throw Error('Runtime pin differs for '+file);
  }
  return {runtimeSha256:fingerprint(runtime),engine:runtime.engine,schema:'trenches/theme-audit/1',theme:bundle.theme.id,pins:bundle.pins,bundleSha256:fingerprint(bundle.pins),sources,
    auditSha256:sum(readFileSync(fileURLToPath(import.meta.url))),projection,training,optionalRosters,eligibleForLive:!trainOnly&&Object.values(holdout).every(p=>p.passes)&&optionalRosters.allPass,...(trainOnly?{}:{holdout,allMeasuredGatesPass:Object.values(holdout).every(p=>p.passes)&&optionalRosters.allPass})};
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  const [name,...args]=process.argv.slice(2);
  if(!name)throw Error('Pass a theme ID or proposal JSON path, [output.json] [--train-only]');
  const flags=args.filter(a=>a.startsWith('--')),files=args.filter(a=>!flags.includes(a));
  if(flags.some(f=>f!=='--train-only')||files.length>1)throw Error('Expected [output.json] [--train-only]');
  let bundle;
  if(existsSync(name)){
    const file=JSON.parse(readFileSync(name,'utf8')),records=Array.isArray(file)?file:[file],themes=records.filter(r=>r.kind==='theme');
    if(themes.length!==1)throw Error('Expected one theme record in proposal');
    bundle=proposalRegistry(...records).bundle(themes[0].id,themes[0].version);
  }else bundle=themeRegistry.bundle(name,1);
  const report=auditBundle(bundle,{trainOnly:flags.includes('--train-only')});
  const body=JSON.stringify(report,null,2)+'\n';
  if(files[0])writeFileSync(files[0],body);else process.stdout.write(body);
}
