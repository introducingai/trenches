import {recognitionMaterials} from './recognition-materials.mjs';

const familyOrders=[[0,1,2],[1,2,0],[2,0,1],[0,2,1],[1,0,2]];
const names=['Billposter','Captionist','Splicer','Vandal'];
const rotate=(items,offset)=>items.map((_,i)=>items[(i+offset)%items.length]);

export async function recognitionOrder(key,slot){
  // A single secret cohort draw picks the starting rotations and sides. Five occupied
  // places expose each family once or twice per ordinal position and split its sides 3/2.
  // Every individual reader has targets on both sides. A replacement retains the schedule.
  const bits=new Uint8Array(await crypto.subtle.sign('HMAC',key,new TextEncoder().encode('recognition/schedule/3')));
  const pairs=rotate(recognitionMaterials.pairs,bits[0]%3);
  const trials=familyOrders[slot].map(index=>{
    const pair=pairs[index];
    const target=((slot>>1)+index+bits[1])%2;
    const correctSide=(slot+index+bits[4])%2;
    return {family:pair.family,brief:pair.brief,plans:rotate(pair.rooms,target),
      prints:rotate(pair.rooms,(target+correctSide)%2)};
  });
  return {trials,makers:rotate(recognitionMaterials.makers,slot+bits[7]),names:[...names]};
}
export function recognitionQuestions(order){
  return {trials:order.trials.map(t=>({brief:t.brief,plans:t.plans.map(r=>r.plan),prints:t.prints.map(r=>r.print)})),
    makerBrief:recognitionMaterials.makerBrief,midpoint:recognitionMaterials.rule,
    makerPrints:order.makers.map(m=>m.print),names:order.names};
}
export function scoreRecognition(order,input){
  if(!Array.isArray(input?.trials)||input.trials.length!==order.trials.length||
     !Array.isArray(input.guesses)||input.guesses.length!==4||!input.guesses.every(r=>names.includes(r)))return null;
  const trials=[];
  for(const [i,t] of order.trials.entries()){
    const a=input.trials[i],cue=typeof a?.cue==='string'?a.cue.trim():'';
    if(![0,1].includes(a?.choice)||typeof a.guessed!=='boolean'||cue.length>180||
       (!a.guessed&&!cue)|| (a.guessed&&cue))return null;
    const plan=t.plans[0],print=t.prints[a.choice];
    trials.push({family:t.family,plan:plan.plan,otherPlan:t.plans[1].plan,print:print.print,otherPrint:t.prints[1-a.choice].print,
      match:plan.plan===print.plan,cue,guessed:a.guessed});
  }
  return {trials,guesses:order.makers.map((m,i)=>({maker:m.role,guess:input.guesses[i]}))};
}
export function recognitionReport(rows){
  const responses=rows.map(r=>JSON.parse(r.value));
  const cueReview=[],choices=[],guesses=[];
  for(const [i,r] of responses.entries()){
    const reader='R'+(i+1);
    for(const [j,t] of r.trials.entries()){
      const item=reader+'-'+(j+1);
      cueReview.push({item,reader,family:t.family,plan:t.plan,otherPlan:t.otherPlan,print:t.print,otherPrint:t.otherPrint,cue:t.cue,guessed:t.guessed});
      choices.push({item,reader,family:t.family,match:t.match});
    }
    guesses.push({reader,guesses:r.guesses});
  }
  return {rubricVersion:'production-rooms-3',cueReview,choices,guesses,
    families:recognitionMaterials.pairs.map(p=>({family:p.family,
      rawMatches:choices.filter(c=>c.family===p.family&&c.match).length,trials:responses.length})),
    residents:names.map(role=>({role,correct:responses.filter(r=>r.guesses.some(g=>g.maker===role&&g.guess===role)).length})),
    makerMatches:responses.flatMap(r=>r.guesses).filter(g=>g.guess===g.maker).length,
    makerTrials:responses.length*4};
}
