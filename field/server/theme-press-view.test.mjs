import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {localPress} from './press.mjs';
import {themeRequest} from './theme-service.mjs';
import {themeRegistry,resolveThemeBundle} from '../web/theme-catalogue.mjs';
import {makeThemeRegistry,fingerprint} from '../web/theme-registry.mjs';
import {buildThemeRound,judgeThemeRound} from '../web/theme-game.mjs';
import {renderRecipe,decodeRecipe} from '../web/original-press-v2.mjs';
import {edition} from '../web/edition.mjs';

const code=(await readFile(new URL('../web/theme-press-view.mjs',import.meta.url),'utf8')).replace(/^import .*;$/gm,'');
class Node{
  constructor(tag,text=''){this.tag=tag;this.textContent=text;this.children=[];this.attrs={};}
  append(...items){this.children.push(...items);}
  replaceChildren(...items){this.children=items;if(this.tag==='select')this.value=items[0]?.value??'';}
  setAttribute(name,val){this.attrs[name]=val;}
  focus(){} scrollIntoView(){} querySelector(){return null;}
}
function nodes(n){return [n,...n.children.flatMap(c=>c instanceof Node?nodes(c):[])];}
function find(n,text){return nodes(n).find(c=>c.textContent===text);}
async function browser(db,{cache=new Map(),href='http://field.test/theme-press',localRegistry=themeRegistry}={}){
  const ids=new Map(),calls=[];
  function id(key){
    if(!ids.has(key))ids.set(key,new Node(['brief','format','chair'].includes(key)?'select':'section'));
    return ids.get(key);
  }
  const storage={getItem:key=>cache.get(key),setItem:(k,v)=>cache.set(k,v),removeItem:k=>cache.delete(k)};
  const location=new URL(href),history={replaceState:(_s,_t,u)=>{location.href=u;}};
  const ctx={document:{getElementById:id,createElement:t=>new Node(t)},Image:class extends Node{constructor(){super('img');}},
    Option:class extends Node{constructor(t,v){super('option',t);this.value=v;}},
    sessionStorage:storage,location,history,crypto,URL,JSON,makeThemeRegistry,fingerprint,themeRegistry:localRegistry,
    resolveThemeBundle,buildThemeRound,judgeThemeRound,renderRecipe,decodeRecipe,edition,
    fetch:async(path,options={})=>{
      const body=options.body;calls.push({path,body:body?JSON.parse(body):null});
      return themeRequest(new Request(new URL(path,location),options),db);
    }};
  runInNewContext(code,ctx);
  await new Promise(resolve=>setImmediate(resolve));
  return {id,cache,calls,location};
}

test('theme press keeps the halfway decision and ballot across reloads and inspects the archived edits',async t=>{
  const sqlite=new DatabaseSync(':memory:');t.after(()=>sqlite.close());
  const db=localPress(sqlite),page=await browser(db);
  const choices=nodes(page.id('theme-options')).filter(n=>n.tag==='input');
  assert.equal(choices.length,2);assert.equal(page.id('chair-field').hidden,true);
  choices[1].checked=true;await choices[1].onchange();
  assert.equal(page.id('chair-field').hidden,false);
  page.id('chair').value='night-clerk';await page.id('chair').onchange();
  assert.match(page.id('sample-format').textContent,/Night Clerk/);
  page.id('format').value='strip';await page.id('format').onchange();
  assert.match(page.id('sample-format').textContent,/Strip/);
  assert.match(page.id('format-note').textContent,/format|strip|three/i);
  await page.id('start').onclick();
  const start=page.calls.find(c=>c.path.endsWith('/start')).body;
  assert.equal(start.templateId,'strip');
  assert.deepEqual(start.loadoutIds,['vandal','splicer','billposter','night-clerk']);
  assert.equal(nodes(page.id('papers')).filter(n=>n.tag==='img').length,4);
  assert.equal(nodes(page.id('papers')).some(n=>n.tag==='button'),false);
  const options=nodes(page.id('actions')).filter(n=>n.name==='rule');
  assert.equal(options.length,2);const apply=find(page.id('actions'),'Give this instruction to all four');
  assert.equal(apply.disabled,true);options[1].checked=true;options[1].onchange();assert.equal(apply.disabled,false);
  const back=await browser(db,{cache:page.cache});
  assert.equal(nodes(back.id('actions')).find(n=>n.value===options[1].value).checked,true);
  await find(back.id('actions'),'Give this instruction to all four').onclick();
  assert.equal(back.calls.find(c=>c.path.endsWith('/revise')).body.ruleId,options[1].value);
  for(const seat of ['D','B','A'])find(back.id('papers'),'Rank paper '+seat).onclick();
  const refreshed=await browser(db,{cache:page.cache});
  assert(find(refreshed.id('papers'),'Gold · Remove D'));
  await find(refreshed.id('actions'),'Cast ballot and hang winners').onclick();
  assert.match(refreshed.location.href,/\?round=/);
  assert(find(refreshed.id('papers'),'Inspect Night Clerk'));
  assert.equal(refreshed.id('decision').hidden,false);assert.equal(page.cache.size,0);
  assert.equal(nodes(refreshed.id('decision')).filter(n=>n.tag==='tr').length,4);
  const metadata=nodes(refreshed.id('archive')).filter(n=>n.tag==='small').map(n=>n.textContent);
  assert(metadata.some(x=>x.includes('Scene by')));
  // Simulate a future curated catalogue that no longer contains this pack.
  const past=await browser(db,{href:refreshed.location.href,localRegistry:{replay(){throw Error('retired');}}});
  assert(past.calls.some(c=>c.path.startsWith('/api/themes/bundles/')));
  const replay=nodes(past.id('decision')).find(n=>n.className==='replay');
  replay.open=true;replay.ontoggle();
  assert(nodes(replay).some(n=>n.textContent.includes('Substitute winner')));
  assert.equal(past.calls.filter(c=>c.body).length,0);
});
