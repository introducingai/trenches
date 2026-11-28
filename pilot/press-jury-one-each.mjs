// Sensitivity panel: one of each family, distinct from the preregistered holdouts.
// Run: node pilot/press-jury-one-each.mjs > pilot/press-jury-one-each.json
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {edition} from '../field/web/edition.mjs';
import * as v2 from '../field/web/original-game-v2.mjs';
import * as v3 from '../field/web/original-game-v3.mjs';

const domain='trenches/press-jury/one-each/2026-11-28/1';
const families=['Folded traverse','Sounding court','Returned enclosure','Evaluation comb'];
const roles=v2.originalRoles, motifs=['bowl','chair','radio','banner'];
const rooms=2400;
const sum=data=>createHash('sha256').update(data).digest('hex');
const sources=Object.fromEntries(['edition.mjs','original-game-v2.mjs','original-game-v3.mjs','press-jury-v3.mjs',
  'print-room.mjs','original-playbills.mjs','original-press-v2.mjs'].map(file=>[
  file,sum(readFileSync(new URL('../field/web/'+file,import.meta.url)))
]));
assert.equal(sources['press-jury-v3.mjs'],'8d311e01b4b486062ea04e150b0d59e54c15bcc16ed5a41f39c92ff1b7294ec3');
const pools=roles.map(()=>families.map(()=>[]));
for(let id=1;id<=4000;id++) {
  const a=edition(id,1),b=edition(id,2);
  assert.equal(a.family,b.family); assert.equal(a.form,families[a.family]);
  pools[(id-1)%4][a.family].push(id);
}
function permutations(ids){
  if(!ids.length)return [[]];
  return ids.flatMap(i=>permutations(ids.filter(j=>j!==i)).map(tail=>[i,...tail]));
}
const assignments=permutations([0,1,2,3]);
let block=Buffer.alloc(0),offset=0,counter=0;
function word(){
  if(offset===block.length){
    block=createHash('sha256').update(domain+'/'+counter++).digest();offset=0;
  }
  const out=block.readUInt32BE(offset);offset+=4;return out;
}
function pick(xs){
  const size=xs.length,limit=0x100000000-(0x100000000%size);
  let n;do{n=word();}while(n>=limit);
  return xs[n%size];
}
function panel(){
  const matrix=roles.map(()=>families.map(()=>({appearances:0,twelfths:0})));
  let tiedRooms=0;
  return {
    add(game,input,assignment){
      const room=game.originalRound(input),{winners}=game.originalResult(room);
      assert.ok(winners.length>=1&&winners.length<=4);
      if(winners.length>1)tiedRooms++;
      for(const e of room.entries){
        const role=roles.indexOf(e.role);
        assert.equal(e.editionId,input.editionIds[role]);
        const cell=matrix[role][assignment[role]];
        cell.appearances++;
        if(winners.includes(e.seat))cell.twelfths+=12/winners.length;
      }
    },
    report(){
      const row=({appearances,twelfths})=>({appearances,winTwelfths:twelfths,
        fractionalWins:twelfths/12,winsPerAppearance:twelfths/(12*appearances)});
      const byRoleFamily=Object.fromEntries(matrix.map((line,i)=>[roles[i],
        Object.fromEntries(line.map((c,j)=>{assert.equal(c.appearances,600);return [families[j],row(c)];}))]));
      const byFamily=Object.fromEntries(families.map((family,j)=>{
        const twelfths=matrix.reduce((total,line)=>total+line[j].twelfths,0);
        return [family,row({appearances:rooms,twelfths})];
      }));
      assert.equal(Object.values(byFamily).reduce((n,c)=>n+c.winTwelfths,0),rooms*12);
      return {tiedRooms,byFamily,byRoleFamily};
    }
  };
}
const archived=panel(),founding=panel(),inputs=createHash('sha256');
for(let i=0;i<rooms;i++){
  const assignment=assignments[i%assignments.length];
  const editionIds=roles.map((_,j)=>pick(pools[j][assignment[j]]));
  const brief=pick(v2.originalBriefs),rule=pick(v2.originalRules),motif=pick(motifs);
  const seed=word()*1048576+(word()>>>12);
  const input={editionIds,brief,rule,motif,seed};
  inputs.update(JSON.stringify(input)+'\n');
  archived.add(v2,input,assignment);founding.add(v3,input,assignment);
}
console.log(JSON.stringify({schema:'trenches/one-each-jury-sensitivity/1',rooms,domain,
  sampling:'24 lexicographic permutations of four family codes in role order, each repeated 100 times. Uniform draws with replacement within compatible edition pools. One guest-free native jury per room; unresolved ties split evenly.',
  familyOrder:families,roleOrder:roles,inputSha256:inputs.digest('hex'),sources,
  v2:archived.report(),v3:founding.report()},null,2));
