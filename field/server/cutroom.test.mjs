import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {DatabaseSync} from 'node:sqlite';
import {localPress} from './press.mjs';
import {broadcastRequest} from './cutroom.mjs';

test('broadcast publishes only observed snapshots, binds the reveal to the wall, and preserves retries',async()=>{
 const db=new DatabaseSync(':memory:');
 const auth='test-runner',start=1_000_000;
 const seats=[{creator:'private-x',resident:'captionist-jersey'},{creator:'private-y',resident:'vandal-native'}];
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jWZkAAAAASUVORK5CYII=','base64');
 const image='data:image/png;base64,'+png.toString('base64'), hash=createHash('sha256').update(png).digest('hex');
 const works={battleId:'battle',roundId:'round',id:1,commitment:'native-result',entries:seats.map((s,i)=>({id:'entry'+i,resident:s.resident,
    artist:'private-credit-'+i,selected:i===0,imageSha256:hash}))};
 const wall={commission:async()=>({seats}),work:async()=>works},driver=localPress(db);
 const call=(path,opt,now=start)=>broadcastRequest(new Request('http://localhost'+path,opt),driver,wall,auth,now);
 const get=async(now=start)=>(await (await call('/api/cutroom/latest',{},now)).json()).sheet;
 const base={battle:'battle',round:'round'};
 const send=(data,key=auth)=>call('/api/wall/commission?broadcast=1',{method:'POST',headers:{authorization:'Bearer '+key},body:JSON.stringify({...base,...data})});
 const makeScene=(x)=>({width:1080,height:1080,strokes:[],nodes:[{id:'role-vandal',type:'text',text:'private lettering',fontSize:24,x,y:100}]});
 const papers=seats.map((s,i)=>({paper:'AB'[i],creator:s.creator,image,scene:makeScene(100)}));
 const opening={phase:'opening',startsAt:start,halfwayAt:start+30_000,endsAt:start+60_000,brief:'Move the sign',papers};
 try{
  assert.equal((await send(opening,'wrong')).status,403);
  assert.equal((await send({phase:'vote',voteEndsAt:start+120_000})).status,409);
  assert.equal((await send(opening)).status,200);
  assert.equal((await send(opening)).status,200);
  assert.equal((await send({...opening,brief:'swapped'})).status,409);
  let sheet=await get();
  assert.equal(sheet.phase,'opening');assert.equal(sheet.mode,'live');assert.equal(sheet.voteEndsAt,null);
  assert.doesNotMatch(JSON.stringify(sheet),/private|vandal|captionist|creator|credit|decision|seat|role|winner/i);
  const art=await call(sheet.papers[0].opening.url,{});
  assert.equal(art.headers.get('etag'),'"'+hash+'"');assert.deepEqual(Buffer.from(await art.arrayBuffer()),png);
  assert.equal((await call(sheet.papers[0].opening.url.replace('opening','revision'),{})).status,404);
  const decision={layout:'B',action:'deface',scores:[.18,.27]};
  const reveal={phase:'reveal',wallId:1,commitment:'native-result',papers:papers.map((p,i)=>({paper:p.paper,entryId:'entry'+i,decision}))};
  assert.equal((await send(reveal)).status,409);
  const revision={phase:'revision',rule:'Move the reply',papers:papers.map(p=>({...p,scene:makeScene(800)}))};
  assert.equal((await send(revision)).status,200);sheet=await get();
  assert.equal(sheet.phase,'revision');assert.match(sheet.papers[0].diff.caption,/moved/i);
  assert.doesNotMatch(JSON.stringify(sheet),/private|creator|vandal|captionist|credit|decision/);
  assert.equal((await send({phase:'vote',voteEndsAt:start+120_000})).status,200);
  assert.equal((await get(start+65_000)).phase,'vote');
  assert.equal((await send({...reveal,commitment:'wrong'})).status,409);
  assert.equal((await send({...reveal,papers:reveal.papers.toReversed().map((p,i)=>({...p,paper:'AB'[i]}))})).status,409);
  assert.equal((await send(reveal)).status,200);assert.equal((await send(reveal)).status,200);
  sheet=await get(start+200_000);
  assert.equal(sheet.mode,'replay');assert.equal(sheet.papers[0].selected,true);assert.equal(sheet.papers[1].selected,false);
  assert.deepEqual(sheet.papers[0].decision,decision);
  assert.equal(sheet.wallPath,'/field#chamber-wall/1');
 }finally{db.close();}
});

test('the archived pilot replays the original anonymized canvases and opens the verified winning PNG',async()=>{
 const {readFile}=await import('node:fs/promises');
 const db=new DatabaseSync(':memory:'),driver=localPress(db);
 const api=path=>broadcastRequest(new Request('https://field.example'+path),driver,{});
 const hash=b=>createHash('sha256').update(b).digest('hex');
 try{
  const {sheet}=await (await api('/api/cutroom/latest')).json();
  assert.equal(sheet.mode,'replay');assert.equal(sheet.papers.length,4);
  const slug=sheet.wallPath.split('/').at(-1);
  const {work}=await (await api('/api/wall/'+slug)).json();
  assert.equal(work.commitment,sheet.commitment);assert.equal(work.id,slug);
  for(const paper of sheet.papers){
    for(const source of [paper.opening,paper.revision]){
      assert.match(source.url,/^\/cutroom-[0-9a-f]+\.png$/);
      assert.equal(hash(await readFile(new URL('../web'+source.url,import.meta.url))),source.sha256);
    }
    assert.ok(paper.diff.changes.length>0);
    const entry=work.entries.find(e=>e.imageSha256===paper.revision.sha256);
    assert.equal(entry.imageUrl,paper.revision.url);assert.equal(entry.selected,paper.selected);
    assert.equal(entry.artist,paper.credit);
    assert.equal(hash(await readFile(new URL('../web'+entry.recipeUrl,import.meta.url))),entry.recipeSha256);
  }
 }finally{db.close();}
});
