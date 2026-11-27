import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {BrowserProvider,ContractFactory,toUtf8String} from 'ethers';
import ganache from 'ganache';
import {compile} from '../scripts/compile.mjs';
import {cuts,papers,inks} from '../../field/web/original-kit.mjs';
import {renderRecipe,encodeRecipe,decodeRecipe} from '../../field/web/original-press.mjs';
import {originalBriefs,originalRules,originalRoles,originalRound,originalResult} from '../../field/web/original-game.mjs';

const variants=['bowl','radio','chair','banner',null];
function scenario(i) {
  return {seed:i,brief:originalBriefs[i%6],rule:originalRules[Math.floor(i/6)%4],
    motif:variants[Math.floor(i/24)%5],editionIds:[1,2,3,4].map((n)=>((i*137+n*563)%1000)*4+n)};
}
function countBoxContacts(print) {
  const {layers}=decodeRecipe(print);
  let contacts=0;
  for(const [i,a] of layers.entries())for(const b of layers.slice(i+1)){
    if(a.kind!== 'text'&&b.kind!=='text')continue;
    const h=l=>l.kind==='text'?l.size+3:l.height;
    if(a.x<b.x+b.width && b.x<a.x+a.width && a.y<b.y+h(b) && b.y<a.y+h(a))contacts++;
  }
  return contacts;
}

test('a quarter-thousand rooms generate readable anonymous prints; taste and inheritance vary',()=>{
  const seen=new Set(), picks=Object.fromEntries(originalRoles.map(r=>[r,new Set()]));
  const carries=Object.fromEntries(originalRoles.map(r=>[r,new Set()]));
  const guestChanges=new Set();
  for(let i=0;i<256;i++){
    const options=scenario(i), round=originalRound(options), result=originalResult(round);
    assert.deepEqual(round,originalRound(options));
    assert.equal(new Set(round.entries.map(e=>e.revision)).size,4);
    for(const e of round.entries){
      assert.equal(e.scores[e.selected],Math.max(...e.scores));
      picks[e.role].add(e.selected);
      if(options.motif)carries[e.role].add(e.carried);
      else assert.equal(e.carried,false);
      const opening=decodeRecipe(e.draft),final=decodeRecipe(e.recipe);
      const inheritedSize=l=>l.kind==='cut'&&l.width===35&&l.height===31;
      assert.equal(opening.layers.some(inheritedSize),e.carried);
      assert.equal(final.layers.some(inheritedSize),e.carried);
      assert.notEqual(e.draft,e.otherDraft);
      assert.notEqual(e.draft,e.recipe);
      for(const hex of [e.draft,e.otherDraft,e.recipe]){
        assert.equal(encodeRecipe(decodeRecipe(hex)),hex);
        assert.equal(countBoxContacts(hex),0);
      }
      assert.doesNotMatch(renderRecipe(e.recipe),/BILLPOSTER|SPLICER|VANDAL|CAPTIONIST/i);
      seen.add(e.recipe);
    }
    assert.deepEqual(result,originalResult(originalRound(options)));
    assert.equal(result.ranking.reduce((n,e)=>n+e.points,0),24);
    for(const v of result.votes){
      assert.equal(new Set(v.picks).size,3);
      assert.ok(!v.picks.includes(v.seat));
    }
    const guest=originalResult(round,['A','B','C']);
    assert.equal(guest.ranking.reduce((n,e)=>n+e.points,0),30);
    guestChanges.add(guest.winners.join()!==result.winners.join());
  }
  for(const role of originalRoles){
    assert.equal(picks[role].size,2,role+' never changed draft');
    assert.equal(carries[role].size,2,role+' never varied inheritance');
  }
  assert.equal(guestChanges.size,2);
  assert.equal(seen.size,1024);
  const round=originalRound(scenario(0));
  assert.throws(()=>originalResult(round,['C','C','A']));
  assert.throws(()=>originalResult(round,['A','B','Z']));
  assert.throws(()=>originalRound({...scenario(0),rule:'ignore the round'}));
  assert.throws(()=>originalRound({...scenario(0),editionIds:[4,3,2,1]}));
  assert.throws(()=>originalRound({...scenario(0),editionIds:[1,1,3,4]}));
});

test('independent resident ballots keep every role competitive across 400 original rooms',()=>{
  const wins=Object.fromEntries(originalRoles.map(role=>[role,0]));
  let ties=0;
  for(let i=0;i<400;i++){
    const round=originalRound(scenario(i)),{winners}=originalResult(round);
    if(winners.length>1)ties++;
    for(const seat of winners)wins[round.entries.find(e=>e.seat===seat).role]+=1/winners.length;
  }
  for(const share of Object.values(wins))assert.ok(share/400>.12 && share/400<.38);
  assert.ok(ties>0 && ties<100);
});

const cut={kind:'cut',asset:1,ink:0,x:8,y:10,width:45,height:45,flip:false};
const type={kind:'text',text:'WHY NOW?',size:12,ink:0,x:5,y:70,width:72};
function arbitrary(i) {
  const crop=[undefined,'left','right'][i%3], flip=Math.floor(i/3)%2===1;
  return encodeRecipe({paper:i%papers.length,layers:[{...cut,asset:i%cuts.length+1,ink:i%inks.length,crop,flip},
    {...type,text:'A "quote" / 9.'+i,width:136}]});
}
function invalidExamples() {
  // Start with a valid [header, 7-byte stamp, 7-byte type, ASCII] and change only the named field.
  const ref=Buffer.from(encodeRecipe({paper:0,layers:[cut,type]}).slice(2),'hex');
  const changed=(idx,value)=>{const buf=Buffer.from(ref);buf[idx]=value;return '0x'+buf.toString('hex');};
  const hex='0x'+ref.toString('hex');
  return [
    ['wrong version',changed(0,2)],['unknown stock',changed(1,255)],['empty',changed(2,0)],
    ['unknown tag',changed(3,8)],['unknown stamp',changed(4,0)],['unknown pigment',changed(5,255)],
    ['off paper',changed(6,239)],['zero-width block',changed(8,0)],['zero-height block',changed(9,0)],
    ['type too small',changed(11,6)],['ink covers lettering',changed(14,11)],['type too narrow',changed(15,2)],
    ['markup',changed(17,60)],['non-ASCII',changed(17,128)],['truncated',hex.slice(0,-4)],
    ['trailing',hex+'00'],['no lettering','0x010001'+ref.subarray(3,10).toString('hex')],
    ['only lettering','0x010001'+ref.subarray(10).toString('hex')],
  ];
}

test('deployed, immutable press reproduces SVG bytes of the four residents and the whole original kit',async t=>{
  execFileSync(process.execPath,[fileURLToPath(new URL('../scripts/build-recipe-kit.mjs',import.meta.url)),'--check']);
  const compiled=compile().RecipePress, runtimeBytes=compiled.evm.deployedBytecode.object.length/2;
  assert.ok(runtimeBytes<=24576);
  const chain=ganache.provider({wallet:{deterministic:true},chain:{hardfork:'shanghai'},logging:{quiet:true}});
  t.after(()=>chain.disconnect());
  const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
  const factory=new ContractFactory(compiled.abi,'0x'+compiled.evm.bytecode.object,await rpc.getSigner());
  const contract=await factory.deploy();
  await contract.waitForDeployment();
  const real=Array.from({length:4},(_,i)=>originalRound(scenario(i*6)).entries.map(e=>e.recipe)).flat();
  const samples=[...real,...cuts.map((_,i)=>arbitrary(i))];
  for(const hex of samples)assert.equal(toUtf8String(await contract.render(hex)),renderRecipe(hex));
  for(const [reason,hex] of invalidExamples()){
    assert.throws(()=>renderRecipe(hex),Error,reason);
    await assert.rejects(contract.render(hex),/revert/i,reason);
  }
  t.diagnostic(samples.length+' byte-identical EVM/browser SVGs; '+runtimeBytes+' deployed bytes');
});
