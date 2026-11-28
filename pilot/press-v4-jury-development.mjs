// Development diagnostics only. The independent holdout audit owns release conclusions.
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {performance} from 'node:perf_hooks';
import * as v3 from '../field/web/original-game-v3.mjs';
import {revisionGrade,originalResult} from '../field/web/press-jury-v4.mjs';
import {decodeRecipe} from '../field/web/original-press-v2.mjs';
import {edition} from '../field/web/edition.mjs';
import {printSite} from '../field/web/print-room.mjs';
import {playbills} from '../field/web/original-playbills.mjs';

const [version,out]=process.argv.slice(2);
if(!['3','4'].includes(version)||!out)throw Error('Usage: node pilot/press-v4-jury-development.mjs 3|4 output.json');
const game=version==='3'?v3:await import('../field/web/original-game-v4.mjs');
const seed='trenches-v4/midpoint-jury/development/1',count=384;
let state=createHash('sha256').update(seed).digest().readUInt32BE();
function draw(n){
  state=(state+0x9e3779b9)>>>0;
  let z=Math.imul(state^(state>>>16),0x21f0aaad);
  z=Math.imul(z^(z>>>15),0x735a2d97);
  return Math.floor(((z^(z>>>15))>>>0)*n/0x100000000);
}
const roles=v3.originalRoles,families=['line','court','return','slots'];
const cells=()=>({n:0,win:0});
const groups={families:{},roles:{},scenes:{}},evidence={};
for(const role of roles)evidence[role]={prints:0,peerJudgments:0,positiveVsNoEdit:0,equalToNoEdit:0,
  pairedPeerGrades:0,chosenBeatsAlternative:0,chosenEqualsAlternative:0,peersDisagreeOnAlternative:0,alternativePairs:0,
  replacementNoEditChangesWinners:0,replacementAlternativeChangesWinners:0};
const times=[];
for(let i=0;i<count;i++){
  const brief=v3.originalBriefs[draw(6)],rule=v3.originalRules[draw(4)],motif=['chair','bowl','radio','banner'][draw(4)];
  const editionIds=roles.map((_,r)=>r+1+4*draw(1000)),seed=draw(0x100000000)*1048576+draw(1048576);
  const room=game.originalRound({editionIds,seed,brief,rule,motif});
  const start=performance.now(),result=originalResult(room);
  times.push(performance.now()-start);
  const outcome=result.winners.join();
  for(const [j,e] of room.entries.entries()){
    const draft=decodeRecipe(e.draft),final=decodeRecipe(e.recipe),roomEdition=edition(e.editionId,2),site=printSite(roomEdition);
    const plate=draft.layers.find(l=>l.kind==='cut'&&l.asset>=17).asset;
    const bi=v3.originalBriefs.indexOf(brief),si=playbills[bi].findIndex(s=>s[0]===plate);
    if(si<0)throw Error('Unrecognized dealt scene');
    const weight=result.winners.includes(e.seat)?1/result.winners.length:0;
    for(const [group,k] of [['families',families[roomEdition.family]],['roles',e.role],['scenes',bi+'/'+si]]){
      const cell=groups[group][k]??=cells();
      cell.n++;cell.win+=weight;
    }
    const metrics=evidence[e.role],peers=roles.filter(r=>r!==e.role);
    metrics.prints++;
    const peerGrades=peers.map(role=>revisionGrade(role,draft,final,site));
    for(const g of peerGrades){metrics.peerJudgments++;metrics.positiveVsNoEdit+=Number(g>0);metrics.equalToNoEdit+=Number(g===0);}
    const replace=recipe=>originalResult({...room,entries:room.entries.map((x,k)=>k===j?{...x,recipe}:x)}).winners.join()!==outcome;
    metrics.replacementNoEditChangesWinners+=Number(replace(e.draft));
    for(const a of e.halfway?.alternatives??[]){
      if(a.recipe===e.recipe)continue;
      const alt=decodeRecipe(a.recipe),diff=peers.map((role,k)=>peerGrades[k]-revisionGrade(role,draft,alt,site));
      for(const d of diff){
        metrics.pairedPeerGrades++;
        metrics.chosenBeatsAlternative+=Number(d>0);
        metrics.chosenEqualsAlternative+=Number(d===0);
      }
      metrics.peersDisagreeOnAlternative+=Number(diff.some(d=>d>0)&&diff.some(d=>d<0));
      metrics.alternativePairs++;
      metrics.replacementAlternativeChangesWinners+=Number(replace(a.recipe));
    }
  }
}
times.sort((a,b)=>a-b);
writeFileSync(out,JSON.stringify({seed,rooms:count,drawMakerVersion:Number(version),juryVersion:4,groups,evidence,
  nativeBallotMilliseconds:{median:times[Math.floor(count/2)],p95:times[Math.floor(count*.95)]}},null,2)+'\n');
