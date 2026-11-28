import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync} from 'node:fs';
import {edition} from '../field/web/edition.mjs';
import * as v2 from '../field/web/original-game-v2.mjs';

const families=['line','court','return','slots'];
const roles=v2.originalRoles;
const motifs=['bowl','chair','radio','banner'];
const seats=['A','B','C','D'];
const options=process.argv.slice(2);
const stage=options[0],version=options[1],path=options[2];
if(!['development','holdout'].includes(stage)||!['2','3'].includes(version)||!path)
  throw Error('Usage: node pilot/press-jury-audit.mjs development|holdout 2|3 output.json');
const game=version==='2'?v2:await import('../field/web/original-game-v3.mjs');
const count=stage==='development'?1024:2048;

const catalogue=Array.from({length:4},()=>families.map(()=>[]));
const familyFor=[null];
for(let id=1;id<=4000;id++){
  const family=edition(id,version==='2'?1:2).family;
  familyFor[id]=families[family];
  catalogue[(id-1)%4][family].push(id);
}
function drawing(panel){
  const seed='trenches-press-v3/2026-11-28/'+stage+'/'+panel;
  let state=createHash('sha256').update(seed).digest().readUInt32BE(0);
  function next(){
    state=(state+0x9e3779b9)>>>0;
    let v=Math.imul(state^(state>>>16),0x21f0aaad);
    v=Math.imul(v^(v>>>15),0x735a2d97);
    return (v^(v>>>15))>>>0;
  }
  const index=n=>{
    const limit=0x100000000-0x100000000%n;
    let v;do{v=next();}while(v>=limit);
    return v%n;
  };
  const pick=values=>values[index(values.length)];
  const lineups=Array.from({length:256},(_,i)=>i);
  return i=>{
    if(panel==='balanced'&&i%256===0){
      for(let j=255;j>0;j--){const k=index(j+1);[lineups[j],lineups[k]]=[lineups[k],lineups[j]];}
    }
    const assignment=lineups[i%256];
    const editionIds=roles.map((role,j)=>panel==='balanced'?pick(catalogue[j][(assignment>>(2*j))&3]):
      role==='billposter'?3:j+1+4*index(1000));
    return {editionIds,seed:next()*1048576+(next()>>>12),brief:pick(v2.originalBriefs),rule:pick(v2.originalRules),motif:pick(motifs)};
  };
}
const guestRanks=seats.flatMap(a=>seats.filter(b=>b!==a).flatMap(b=>seats.filter(c=>c!==a&&c!==b).map(c=>[a,b,c])));
const order=(a,b)=>b.points-a.points||b.gold-a.gold||b.silver-a.silver||b.bronze-a.bronze;
function guestWinners(native,picks){
  const rows=native.ranking.map(r=>({...r}));
  for(const [place,seat] of picks.entries()){
    const row=rows.find(r=>r.seat===seat);
    row.points+=3-place;
    row[['gold','silver','bronze'][place]]++;
  }
  rows.sort(order);
  return rows.filter(row=>order(row,rows[0])===0).map(r=>r.seat);
}
const groupNames=[...families,...roles,...roles.flatMap(r=>families.map(f=>r+'/'+f)),'hostEdition3'];
function panelAccumulator(){
  const cells=new Map(groupNames.map(k=>[k,{x:0,y:0,xx:0,xy:0,yy:0,roomCount:0}]));
  let ties=0;
  return {
    add(entries,credit,tie){
      ties+=tie;
      const room=new Map();
      for(const e of entries){
        const family=familyFor[e.editionId];
        const keys=[family,e.role,e.role+'/'+family];
        if(e.role==='billposter'&&e.editionId===3)keys.push('hostEdition3');
        for(const key of keys){
          const v=room.get(key)??[0,0];
          v[0]++;v[1]+=credit.get(e.seat)??0;room.set(key,v);
        }
      }
      for(const [k,[x,y]] of room){
        const c=cells.get(k);
        c.roomCount++;c.x+=x;c.y+=y;c.xx+=x*x;c.xy+=x*y;c.yy+=y*y;
      }
    },
    result(){
      const cellsOut={};
      for(const [k,c] of cells){
        const p=c.x?c.y/c.x:null;
        const se=c.x?Math.sqrt(Math.max(0,c.yy-2*p*c.xy+p*p*c.xx)*count/(count-1))/c.x:null;
        const round=v=>Number(v.toFixed(5));
        cellsOut[k]={appearances:c.x,roomsWithAnySeat:c.roomCount,winCredit:round(c.y),winsPerAppearance:p===null?null:round(p),
          winsPerRoomWithAnySeat:c.roomCount?round(c.y/c.roomCount):null,
          shareOfAllWins:round(c.y/count),clustered95:p===null?null:[round(Math.max(0,p-1.96*se)),round(Math.min(1,p+1.96*se))]};
      }
      return {tiedFraction:ties/count,cells:cellsOut};
    }
  };
}
const files=['edition.mjs','print-room.mjs','original-game-v'+version+'.mjs','original-playbills.mjs','original-press-v2.mjs'];
if(version==='3')files.push('press-jury-v3.mjs');
const sourceSha256=Object.fromEntries(files.map(name=>[name,createHash('sha256').update(readFileSync(new URL('../field/web/'+name,import.meta.url))).digest('hex')]));
const result={version:Number(version),stage,roomsPerPanel:count,sourceSha256,panels:{}};
for(const panel of ['balanced','live']){
  const nativeAcc=panelAccumulator(),guestAcc=panelAccumulator(),draw=drawing(panel);
  const inputDigest=createHash('sha256');
  for(let i=0;i<count;i++){
    const input=draw(i);
    inputDigest.update(JSON.stringify(input)+'\n');
    let room;
    try { room=game.originalRound(input); }
    catch(cause){throw Error('Unable to print '+panel+' room '+i+' '+JSON.stringify(input),{cause});}
    const ballot=game.originalResult(room);
    nativeAcc.add(room.entries,new Map(ballot.winners.map(s=>[s,1/ballot.winners.length])),Number(ballot.winners.length>1));
    const credits=new Map();
    let guestTies=0;
    for(const picks of guestRanks){
      const w=guestWinners(ballot,picks);
      if(i===0){
        const actual=game.originalResult(room,picks).winners;
        if([...actual].sort().join()!==w.sort().join())throw Error('Guest tally differs from the native game');
      }
      for(const s of w)credits.set(s,(credits.get(s)??0)+1/(24*w.length));
      if(w.length>1)guestTies+=1/24;
    }
    guestAcc.add(room.entries,credits,guestTies);
  }
  result.panels[panel]={inputSha256:inputDigest.digest('hex'),residents:nativeAcc.result(),neutralGuest:guestAcc.result()};
}
writeFileSync(path,JSON.stringify(result,null,2)+'\n');
