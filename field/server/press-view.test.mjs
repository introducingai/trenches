import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {edition,planSvg} from '../web/edition.mjs';
import {originalRound,originalResult} from '../web/original-game-v3.mjs';
import {originalResult as replayJury} from '../web/press-jury-v4.mjs';
import {renderRecipe,decodeRecipe} from '../web/original-press-v2.mjs';

const readView=async file=>(await readFile(new URL('../web/'+file,import.meta.url),'utf8')).replace(/^import .*;$/gm,'').replace(/^export /gm,'');
const [view,decisions]=await Promise.all([readView('press-view.mjs'),readView('press-decisions.mjs')]);
class Element {
  constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.textContent='';}
  append(...children){this.children.push(...children);}
  replaceChildren(...children){this.children=children;}
  setAttribute(k,v){this.attrs[k]=v;}
  focus(){this.focused=true;}
  scrollIntoView(){this.scrolled=true;}
}
function descendants(el){return el?[el,...el.children.flatMap(c=>c instanceof Element?descendants(c):[])]:[];}
function findText(el,text){return descendants(el).find(e=>e.textContent===text);}
function fixture(){
  const round=originalRound({brief:'Give a rumor somewhere to sleep.',seed:82});
  // The component consumes the settled contract directly; the engine and API tests validate its production.
  round.entries=round.entries.map(e=>({...e,halfway:{selected:1,alternatives:[
    {id:'first',recipe:e.otherDraft,label:'First cut',closing:'First ending',score:3,grade:1,preference:2,reason:'Recorded first reason.'},
    {id:'second',recipe:e.recipe,label:'Second cut',closing:'Second ending',score:7,grade:3,preference:4,reason:'Recorded selection reason.'},
    {id:'third',recipe:e.draft,label:'Third cut',closing:'Third ending',score:5,grade:1,preference:4,reason:'Recorded third reason.'}
  ]}}));
  const id='12345678-1234-1234-1234-123456789012';
  const final={record:{...round,...originalResult(round,['A','B','D']),id,schema:'trenches/press-result/4',fieldRound:1}};
  const drafts={brief:round.brief,rule:round.rule,motif:round.motif,id,key:'session',phase:'draft',entries:round.entries.map(({seat,draft})=>({seat,draft}))};
  const revised={phase:'revised',entries:round.entries.map(({seat,draft,recipe})=>({seat,draft,recipe}))};
  return {final,drafts,revised};
}
async function browser({page='/press',cache,final,drafts,revised}){
  const nodes=new Map(),calls=[];
  const el=id=>{if(!nodes.has(id))nodes.set(id,new Element('section'));return nodes.get(id);};
  el('decision').hidden=true;el('brief').value=drafts.brief;
  const sessionStorage=cache??new Map();
  const sandbox={document:{getElementById:el,createElement:t=>new Element(t)},Image:class extends Element{constructor(){super('img');}},
    Option:class extends Element{constructor(s){super('option');this.textContent=s;}},
    location:new URL(page,'http://field.test'),URL,history:{replaceState(){}},
    sessionStorage:{getItem:k=>sessionStorage.get(k),setItem:(k,v)=>sessionStorage.set(k,v),removeItem:k=>sessionStorage.delete(k)},
    resultVersion:schema=>Number(schema.split('/').at(-1)),edition,planSvg,renderRecipe,decodeRecipe,originalResult:replayJury,
    fetch:async(path,opts={})=>{
      const body=opts.body?JSON.parse(opts.body):null;calls.push({path,body});
      const data=path==='/api/press'?{briefs:[drafts.brief]}:path==='/api/press/start'?drafts:path==='/api/press/revise'?revised:final;
      return {ok:true,json:async()=>data};
    }};
  await runInNewContext('const {showDecision}=(()=>{'+decisions+';return {showDecision};})();\n'+view,sandbox);
  return {el,calls,sessionStorage};
}
test('staged opening, anonymous revision, resume and post-vote inspection use recorded alternatives',async()=>{
  const f=fixture(),b=await browser(f);
  await b.el('start').onclick();
  assert.deepEqual(b.calls.at(-1),{path:'/api/press/start',body:{brief:f.drafts.brief,staged:true}});
  assert.equal(b.el('decision').hidden,true);
  assert.equal(descendants(b.el('papers')).filter(n=>n.tag==='img').length,4);
  assert(!descendants(b.el('papers')).some(n=>n.textContent.includes('inspect')||n.alt?.includes(' by ')));
  await findText(b.el('actions'),'Reveal halfway rule and revisions').onclick();
  assert.deepEqual(b.calls.at(-1),{path:'/api/press/revise',body:{id:f.drafts.id,key:'session'}});
  assert.equal(b.el('decision').hidden,true);
  const resumed=await browser({...f,cache:b.sessionStorage});
  assert.equal(resumed.calls.length,0);
  assert(findText(resumed.el('papers'),'Rank paper'));
  await findText(resumed.el('actions'),'See opening drafts').onclick();
  await findText(resumed.el('actions'),'Reveal halfway rule and revisions').onclick();
  assert.equal(resumed.calls.length,0);
  for(let i=0;i<3;i++)await findText(resumed.el('papers'),'Rank paper').onclick();
  await findText(resumed.el('actions'),'Cast ballot and reveal makers').onclick();
  assert.equal(resumed.calls.at(-1).path,'/api/press/vote');
  const panel=resumed.el('decision');assert.equal(panel.hidden,false);
  assert(findText(panel,'Second cut'));assert(findText(panel,'Recorded selection reason.'));
  assert.equal(descendants(panel).filter(x=>x.textContent==='Rejected revision').length,2);
  const entry=f.final.record.entries.find(e=>!f.final.record.winners.includes(e.seat))??f.final.record.entries[0];
  await findText(resumed.el('papers'),'Inspect '+entry.role+'’s revision').onclick();
  assert(panel.scrolled);
  const imgs=descendants(panel).filter(x=>x.tag==='img').map(x=>decodeURIComponent(x.src.slice(x.src.indexOf(',')+1)));
  assert.deepEqual(imgs,[entry.draft,entry.recipe,entry.halfway.alternatives[0].recipe,entry.halfway.alternatives[2].recipe].map(renderRecipe));
  const option=descendants(panel).find(x=>x.tag==='article');
  assert(option.children.some(x=>x.children.includes('“First ending”')));
  assert(!descendants(panel).some(x=>x.textContent==='[object Object]'));
  const replay=descendants(option).find(x=>x.className==='ending-replay');
  assert(replay);const network=resumed.calls.length,before=JSON.stringify(f.final.record);
  replay.open=true;replay.ontoggle();
  assert(findText(replay,'Replayed with the visitor’s ranking held fixed. Only Paper '+entry.seat+' uses a different revision.'));
  assert.equal(JSON.stringify(f.final.record),before);
  assert.equal(resumed.calls.length,network);
  const expected=replayJury({...f.final.record,entries:f.final.record.entries.map(e=>e.seat===entry.seat?{...e,recipe:entry.halfway.alternatives[0].recipe}:e)},
    f.final.record.votes.find(v=>v.seat==='guest').picks);
  const tbody=descendants(replay).find(x=>x.tag==='tbody');
  assert.deepEqual(Array.from(tbody.children,tr=>[tr.children[0].textContent,Number(tr.children[2].textContent)]),
    expected.ranking.map(r=>[r.seat,r.points]));
});
test('studio specimen stays read-only and saved legacy receipts replay without decision controls',async()=>{
  const f=fixture();
  const proof=await browser({...f,page:'/press-proof'});
  assert.deepEqual(proof.calls,[{path:'/press-proof-v4.json',body:null}]);
  assert.match(proof.el('instruction').textContent,/Studio demonstration/);
  assert.equal(findText(proof.el('actions'),'Read the demonstration record').href,'/press-proof-v4.json');
  assert.equal(proof.el('decision').hidden,false);assert(!findText(proof.el('actions'),'Cast ballot and reveal makers'));
  const old=structuredClone(f.final);old.record.schema='trenches/press-result/3';
  old.record.entries.forEach(e=>delete e.halfway);
  const archive=await browser({...f,final:old,page:'/press?round='+old.record.id});
  assert.equal(archive.calls[0].path,'/api/press/results/'+old.record.id);
  assert.equal(archive.el('decision').hidden,true);
  assert.equal(descendants(archive.el('papers')).filter(x=>x.textContent==='Read the room and drafts').length,4);
});
