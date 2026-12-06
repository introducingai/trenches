import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {validateHolding,verifyCanaryImage,resolvePair,registerProfiles,readProfile} from '../public/portfolio-policy.mjs';
import {canaries} from '../public/market-data.mjs';
const holder='0x'+'1'.repeat(40);
for(const item of canaries){
 const bytes=await readFile(new URL('../public/'+item.imageUrl,import.meta.url));
 const record={chainId:item.chainId,contract:item.address,tokenId:'1',owner:holder,block:'123',locked:!item.transferable,image:'data:image/svg+xml;base64,'+bytes.toString('base64')};
 assert.equal(validateHolding(record,item,holder),true);
 assert.equal(validateHolding(record,item,'0x'+'2'.repeat(40)),false);
 for(const bad of [{chainId:1},{contract:holder},{tokenId:'2'},{owner:'bad'},{block:'bad'},{locked:item.transferable}])assert.throws(()=>validateHolding({...record,...bad},item,holder));
 await verifyCanaryImage(record,item);
 await assert.rejects(()=>verifyCanaryImage({...record,image:'data:image/svg+xml;base64,'+Buffer.from('<svg/>').toString('base64')},item));
}
console.log('Portfolio identity, ownership, lock and artwork tampering checks passed.');

const addr=n=>'0x'+String(n).repeat(40);
const trench={chainId:46630,address:addr(3),tokenId:1,transferable:true};
const resident={chainId:46630,address:addr(4),tokenId:1,transferable:false};
const profile={id:'fixture',custody:'trench',trench,resident,readUrl:'https://example.invalid/pair'};
const record=(registration,owner)=>({chainId:registration.chainId,contract:registration.address,tokenId:1,owner,block:123,locked:!registration.transferable});
const proof={blockHash:'0x'+'a'.repeat(64),pairContract:trench.address,residentContract:resident.address,desk:addr(5),holder,block:123,trench:record(trench,holder),resident:record(resident,addr(5))};
assert.equal(resolvePair(profile,proof,holder).state,'confirmed');
assert.equal(resolvePair(profile,proof,addr(2)).state,'not-owned');
const sold={...proof,holder:addr(2),trench:{...proof.trench,owner:addr(2)}};
assert.equal(resolvePair(profile,sold,holder).state,'not-owned');
assert.equal(resolvePair(profile,sold,addr(2)).state,'confirmed');
for(const bad of [{blockHash:'bad'},{desk:holder},{residentContract:addr(6)},{block:124},{resident:{...proof.resident,locked:false}},{resident:{...proof.resident,owner:holder}},{trench:{...proof.trench,chainId:4663}}])assert.equal(resolvePair(profile,{...proof,...bad},holder).state,'invalid');
assert.equal((await readProfile({id:'genesis',custody:'trench'},holder,()=>assert.fail('must not fetch'))).state,'not-configured');
assert.equal((await readProfile(profile,holder,()=>{throw Error('offline')})).state,'unavailable');
assert.equal((await readProfile(profile,holder,()=>proof)).state,'confirmed');
assert.equal(registerProfiles(canaries,[profile]).length,3);
assert.throws(()=>registerProfiles(canaries,[profile,profile]));
console.log('Paired custody and verification state checks passed.');

const {genesisProfiles}=await import('../public/deployment-registry.mjs');
const origin='https://field.example.invalid';
assert.equal(genesisProfiles(origin,[])[0].trench,undefined);
const deployment={chainId:46630,trench:addr(3),resident:addr(4),deploymentTx:'0x'+'a'.repeat(64)};
const [registered]=genesisProfiles(origin,[deployment]);
assert.equal(registered.readUrl,origin+'/api/ecosystem/genesis');
assert.equal(registered.resident.transferable,false);
assert.equal(registered.trench.transferable,true);
for(const bad of [{chainId:4663},{resident:deployment.trench},{deploymentTx:'bad'},{trench:addr(0)}])assert.throws(()=>genesisProfiles(origin,[{...deployment,...bad}]));
assert.throws(()=>genesisProfiles(origin,[deployment,deployment]));
console.log('Independent deployment registry checks passed.');

const {resolveDiscoveredPairs}=await import('../public/portfolio-policy.mjs');
const candidate=id=>({state:'candidate',chainId:46630,contract:trench.address,owner:holder,tokenId:id,block:'123'});
const snapshot={state:'candidate-only',block:'123',blockHash:proof.blockHash,assets:[candidate('1'),candidate('2')]};
const adapter=id=>id==='1'?profile:null;
const discovered=await resolveDiscoveredPairs(snapshot,trench,holder,adapter,()=>proof);
assert.deepEqual(discovered.map(r=>r.state),['confirmed','not-configured']);
await assert.rejects(()=>resolveDiscoveredPairs({...snapshot,assets:[candidate('1'),candidate('1')]},trench,holder,adapter,()=>proof),/Duplicate/);
await assert.rejects(()=>resolveDiscoveredPairs({...snapshot,assets:[{...candidate('1'),chainId:4663}]},trench,holder,adapter,()=>proof),/Invalid candidate/);
assert.equal((await resolveDiscoveredPairs({...snapshot,assets:[candidate('1')]},trench,holder,adapter,()=>sold))[0].state,'not-owned');
console.log('Discovery adapter and candidate identity checks passed.');

const {discoveredGenesisProfile}=await import('../public/deployment-registry.mjs');
const collectionBase={...genesisProfiles('https://field.example')[0],custody:'trench'};
assert.equal(discoveredGenesisProfile(collectionBase,'2'),null);
const second=discoveredGenesisProfile({...collectionBase,custodyProfile:'collection'},'2');
assert.equal(second.trench.tokenId,'2');
assert.equal(second.resident.tokenId,'2');
assert.equal(new URL(second.readUrl).searchParams.get('tokenId'),'2');
