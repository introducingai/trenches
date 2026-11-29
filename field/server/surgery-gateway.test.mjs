import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import assert from 'node:assert/strict';

const gateway = readFileSync(new URL('../web/surgery.mjs',import.meta.url),'utf8');
const battleId = '04b4ef46-477e-4801-9602-8ffc49fcdb98';
const game = 'https://meme-surgery-workflow.z3c4.chatgpt.site';
function browser(fetch) {
  const nodes = new Map();
  const events = {};
  const stored = new Map();
  const element = id => {
    if (!nodes.has(id)) nodes.set(id,{events:{},addEventListener(n,f){this.events[n]=f;},focus(){}});
    return nodes.get(id);
  };
  vm.runInNewContext(gateway,{
    document:{hidden:false,getElementById:element,addEventListener(){}},
    location:{search:'?character=captionist&fit=tailored'},window:{addEventListener(n,f){events[n]=f;}},
    localStorage:{getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v),removeItem:k=>stored.delete(k)},
    URL,URLSearchParams,fetch,clearTimeout(){},setTimeout(){return 1;}
  });
  return {element,events,stored};
}
for (const previousWork of [null,83]) {
  test(previousWork ? 'a tracked round mounted elsewhere recovers its wall link after a rematch' : 'a missed rematch cannot silently mount the next round', async () => {
    let round = 'original-round';
    const statusQueries = [], postings = [];
    const {element,events,stored}=browser(async (url,init)=>{
      if (url.startsWith('/api/surgery/room?code=')) {
        statusQueries.push(url.split('=')[1]);
        return Response.json({roomCode:'DRY246',roundId:round,roundNumber:1,phase:'waiting',outcome:null});
      }
      assert.equal(url,'/api/wall');postings.push(JSON.parse(init.body));
      return previousWork ? Response.json({work:{id:previousWork}}) : Response.json({error:'The room has moved to a different round.'},{status:409});
    });
    const submit=()=>element('room-form').events.submit({preventDefault(){}});
    element('room-code').value='https://wrong.invalid/battle/'+battleId;
    await submit();
    assert.equal(statusQueries.length,0);
    element('room-code').value=game+'/battle/'+battleId+'/results';
    await submit();
    assert.equal(JSON.parse([...stored.values()][0]).code,'DRY246');
    round='new-round';
    await events.focus();
    assert.deepEqual(statusQueries,[battleId,'DRY246']);
    assert.deepEqual(postings,[{roomCode:'DRY246',roundId:'original-round',character:'captionist',fit:'tailored'}]);
    if (previousWork) assert.equal(element('visit-wall').href,'/field#chamber-wall/83');
    else assert.match(element('track-status').textContent,/before this work reached the wall/);
    await events.focus();
    assert.equal(postings.length,1);
  });
}
