import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {BrowserProvider,ContractFactory,toUtf8String} from 'ethers';
import ganache from 'ganache';
import {compile} from '../scripts/compile.mjs';
import {cuts} from '../../field/web/original-kit-v2.mjs';
import {decodeRecipe,encodeRecipe,renderStudyPrint} from '../../field/web/original-press-v2.mjs';
import {originalGameRound,originalBriefs,originalRules,originalRoles,originalResult,renderRecipe} from '../../field/web/press-versions.mjs';
import {edition} from '../../field/web/edition.mjs';

const path=s=>fileURLToPath(new URL(s,import.meta.url));
const hexDigest=s=>'0x'+createHash('sha256').update(s).digest('hex');
const options=i=>({seed:i,brief:originalBriefs[i%6],rule:originalRules[Math.floor(i/6)%4],
  motif:['bowl','radio','chair','banner',null][Math.floor(i/24)%5],editionIds:[1,2,3,4].map(n=>((i*137+n*563)%1000)*4+n)});
// Keep this v2 baseline pinned when the current public game advances.
const originalRound=options=>originalGameRound(2,options);
const fixture=JSON.parse(readFileSync(path('fixtures/field-round-1.json'),'utf8')).record;

test('archived v1 prints and still-open old ballots replay without new rules or art',()=>{
  const legacy=originalGameRound(1,fixture);
  assert.ok(!Object.hasOwn(legacy,'version'));
  assert.deepEqual(legacy.entries.map(e=>[e.draft,e.otherDraft,e.recipe]),fixture.entries.map(e=>[e.draft,e.otherDraft,e.recipe]));
  for(const e of fixture.entries)assert.equal(hexDigest(renderRecipe(e.recipe)),e.svgSha256);
  const picks=fixture.votes.find(v=>v.seat==='guest').picks;
  for(const key of ['votes','ranking','winners'])assert.deepEqual(originalResult(legacy,picks)[key],fixture[key]);
  assert.throws(()=>originalGameRound(7,fixture));
  const current=originalRound(options(1)),{version,...body}=current;
  assert.deepEqual(originalResult({...body,schema:'trenches/press-result/2'},picks),originalResult(current,picks));
  assert.throws(()=>originalResult({...current,schema:'trenches/press-result/1'},picks));
});

test('400 eligible rooms stage 48 market subjects while preserving legibility and anonymous draft selection',t=>{
  const solids=new Set(),ink=new Set(),sizes=[],wins=Object.fromEntries(originalRoles.map(r=>[r,0]));
  const carry=Object.fromEntries(originalRoles.map(r=>[r,new Set()]));
  const selected=Object.fromEntries(originalRoles.map(r=>[r,new Set()]));
  let tied=0;
  for(let i=0;i<400;i++){
    const room=originalRound(options(i)),jury=originalResult(room);
    assert.equal(room.version,2);
    assert.equal(new Set(room.entries.map(e=>decodeRecipe(e.recipe).layers.filter(l=>l.kind==='text')[0].text)).size,4);
    for(const e of room.entries){
      const {layers}=decodeRecipe(e.recipe);
      ink.add(e.recipe); sizes.push((e.recipe.length-2)/2); selected[e.role].add(e.selected);carry[e.role].add(e.carried);
      assert.equal(layers.some(l=>l.kind==='cut'&&[2,3,4,11].includes(l.asset)),e.carried);
      assert.equal(e.scores[e.selected],Math.max(...e.scores));
      for(const h of [e.draft,e.otherDraft,e.recipe]){
        const p=decodeRecipe(h);
        assert.equal(encodeRecipe(p),h);
        for(const [j,a] of p.layers.entries())for(const b of p.layers.slice(j+1)){
          if(a.kind==='cut'&&b.kind==='cut')continue;
          const h=l=>l.kind==='cut'?l.height:l.size+3;
          assert.ok(a.x+a.width<=b.x||b.x+b.width<=a.x||a.y+h(a)<=b.y||b.y+h(b)<=a.y);
        }
      }
      for(const l of layers)if(l.kind==='cut'&&l.asset>=17)solids.add(l.asset);
    }
    if(jury.winners.length>1)tied++;
    for(const seat of jury.winners)wins[room.entries.find(e=>e.seat===seat).role]+=1/jury.winners.length;
  }
  assert.equal(solids.size,48);assert.equal(ink.size,1600);
  for(const r of originalRoles){assert.equal(carry[r].size,2);assert.equal(selected[r].size,2);assert.ok(wins[r]/400>.12&&wins[r]/400<.38);}
  t.diagnostic('1600 unique finals, '+Math.min(...sizes)+'–'+Math.max(...sizes)+' bytes; '+JSON.stringify(wins)+' tied '+tied);
});

test('the same-family counterfactual moves subjects and type with all guide ink stripped',t=>{
  const families=Array.from({length:4},()=>[[],[],[],[]]);
  for(let id=1;id<=4000;id++)families[edition(id).family][(id-1)%4].push(id);
  const shifts=[],textShifts=[];
  for(let family=0;family<4;family++)for(let i=0;i<32;i++){
    const role=i%4,pool=families[family][role],o=options(i),inputs=pool.slice(i,i+2);
    const views=inputs.map(id=>{
      const editionIds=[...o.editionIds];editionIds[role]=id;
      const e=originalRound({...o,editionIds}).entries.find(e=>e.role===originalRoles[role]);
      const hex=e.selected===0?e.draft:e.otherDraft,raw=decodeRecipe(hex);
      const clean={...raw,layers:raw.layers.filter(l=>l.kind==='text'||l.asset<13||l.asset>16)};
      assert.equal(renderStudyPrint(hex,{guides:false}),renderRecipe(encodeRecipe(clean)));
      return clean.layers;
    });
    const [a,b]=views;
    assert.deepEqual(a.map(l=>l.kind==='text'?l.text:l.asset),b.map(l=>l.kind==='text'?l.text:l.asset));
    const move=(a,b)=>Math.hypot(a.x+a.width/2-b.x-b.width/2,a.y-b.y);
    const plates=a.map((l,i)=>l.kind==='cut'&&l.asset>=17?move(l,b[i]):0);
    const type=a.map((l,i)=>l.kind==='text'?move(l,b[i]):0);
    shifts.push(Math.max(...plates));textShifts.push(Math.max(...type));
  }
  const median=a=>a.sort((a,b)=>a-b)[Math.floor(a.length/2)];
  const word=median(textShifts),subject=median(shifts);
  assert.ok(subject>25);assert.ok(word>25);
  t.diagnostic('128 same-family, same-resident, fixed-lane pairs; median subject shift '+subject.toFixed(1)+'/240, text shift '+word.toFixed(1)+'/240');
});

test('deployed v2 press rebuilds all 64 blocks and twelve actual originals from bounded code',async t=>{
  execFileSync(process.execPath,[path('../scripts/build-market-page.mjs'),'--check']);
  const c=compile().RecipePressV2;
  const initBytes=c.evm.bytecode.object.length/2,runtimeBytes=c.evm.deployedBytecode.object.length/2;
  assert.ok(initBytes<=49152 && runtimeBytes<=24576);
  const chain=ganache.provider({wallet:{deterministic:true},chain:{hardfork:'shanghai'},logging:{quiet:true}});
  t.after(()=>chain.disconnect());
  const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
  const press=await new ContractFactory(c.abi,'0x'+c.evm.bytecode.object,await rpc.getSigner()).deploy();
  await press.waitForDeployment();
  const bank=(await rpc.getCode(await press.marketPage())).slice(2);
  assert.equal(bank.slice(0,2),'00');assert.equal(bank.length/2,21205);
  const bytes=Buffer.from(bank,'hex');
  for(let i=16;i<64;i++){
    const offset=1+(i-16)*2;
    assert.equal(bytes.subarray(bytes.readUInt16BE(offset),bytes.readUInt16BE(offset+2)).toString('utf8'),cuts[i].svg);
  }
  const gas=[];
  for(let i=0;i<3;i++)for(const e of originalRound(options(i+64)).entries){
    assert.equal(toUtf8String(await press.render(e.recipe)),renderRecipe(e.recipe));
    gas.push(Number(await press.render.estimateGas(e.recipe)));
  }
  const previousLocal=JSON.parse(readFileSync(path('fixtures/field-round-v2.json'),'utf8')).record;
  const third=originalGameRound(3,previousLocal);
  for(const entry of third.entries){
    assert.ok(entry.recipe.startsWith('0x02'));
    assert.equal(toUtf8String(await press.render(entry.recipe)),renderRecipe(entry.recipe));
  }
  t.diagnostic('All four v3 same-seed revisions matched the unchanged RecipePressV2 on the local EVM');
  const fourth=originalGameRound(4,previousLocal);
  for(const entry of fourth.entries)for(const offer of entry.halfway.alternatives){
    assert.equal(toUtf8String(await press.render(offer.recipe)),renderRecipe(offer.recipe));
  }
  t.diagnostic('All twelve v4 halfway choices for that commission matched RecipePressV2 on the local EVM');
  for(let i=1;i<=64;i+=8){
    const layers=Array.from({length:8},(_,j)=>({kind:'cut',asset:i+j,ink:j%5,flip:j%2===0,
      x:5+j*27,y:30,width:24,height:60,crop:[undefined,'left','right'][j%3]}));
    layers.push({kind:'text',text:'CATALOGUE / '+i,ink:1,x:7,y:99,width:130,size:12});
    const hex=encodeRecipe({paper:i%4,layers});
    assert.equal(toUtf8String(await press.render(hex)),renderRecipe(hex));
  }
  await assert.rejects(press.render(fixture.entries[0].recipe),/revert/i);
  const valid=originalRound().entries[0].recipe;
  for(const bad of [valid.slice(0,-2),valid+'00','0x02010101ff000a0a0a0a'])await assert.rejects(press.render(bad),/revert/i);
  t.diagnostic('runtime '+runtimeBytes+', creation '+initBytes+', market page '+bank.length/2+', render gas '+Math.min(...gas)+'–'+Math.max(...gas));
});
