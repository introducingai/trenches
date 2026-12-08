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

const {validateMintRegistration,discoverMintPairs,readMintPair}=await import('../public/public-mint-portfolio.mjs');
const shipped=JSON.parse(await readFile(new URL('../public/trenches-public-mint.json',import.meta.url),'utf8'));
const hash=digit=>'0x'+digit.repeat(64);
const mintRegistration={id:'trenches-public-mint',chainId:46630,address:addr(3),resident:addr(4),
  catalogue:addr(6),deploymentBlock:'12',deploymentTx:hash('1'),blockHash:hash('2'),
  codeHash:hash('3'),residentCodeHash:hash('4'),catalogueHash:hash('5'),creationDataSha256:hash('6')};
assert.equal(await discoverMintPairs(null,holder,origin,()=>assert.fail('Unconfigured collection must not fetch candidates')),null);
validateMintRegistration(shipped);
for(const bad of [{chainId:1},{deploymentBlock:'01'},{creationDataSha256:hash('0')},{resident:mintRegistration.address}]){
  assert.throws(()=>validateMintRegistration({...mintRegistration,...bad}));
}
const listed={state:'candidate-only',chainId:46630,contract:mintRegistration.address,block:'42',blockHash:hash('a'),
  assets:['10','2'].map(tokenId=>({state:'candidate',owner:holder,chainId:46630,contract:mintRegistration.address,block:'42',tokenId}))};
const discover=body=>discoverMintPairs(mintRegistration,holder,origin,async input=>{
  const url=new URL(input);
  assert.equal(url.origin,origin);
  assert.equal(url.pathname,'/api/ecosystem/ownership');
  assert.equal(url.searchParams.get('collection'),mintRegistration.id);
  assert.equal(url.searchParams.get('holder'),holder);
  return body;
});
for(const bad of [{contract:addr(9)},{state:'projected'},{block:'11'},{blockHash:hash('0')},
  {assets:[listed.assets[0],listed.assets[0]]},{assets:[{...listed.assets[0],owner:addr(2)}]},
  {assets:[{...listed.assets[0],block:'43'}]}])await assert.rejects(discover({...listed,...bad}));
assert.deepEqual((await discover({...listed,assets:[]})).ids,[]);
const snapshot=await discover(listed);
assert.deepEqual(snapshot.ids,['2','10']);
const pairRead={state:'verified-pair',chainId:46630,contract:mintRegistration.address,residentContract:mintRegistration.resident,
  tokenId:'2',residentId:'2',owner:holder,desk:addr(5),deskController:holder,residentOwner:addr(5),locked:true,
  mintKeyCommitment:hash('0'),currentKeyCommitment:hash('e'),block:'42',blockHash:hash('a')};
const confirmPair=body=>readMintPair(snapshot,'2',async input=>{
  const url=new URL(input);
  assert.equal(url.pathname,'/api/ecosystem/ownership/pair');
  assert.equal(url.searchParams.get('block'),'42');
  assert.equal(url.searchParams.get('tokenId'),'2');
  return body;
});
const recovered=await confirmPair(pairRead);
assert.equal(recovered.id,'2');
assert.equal(recovered.birthKey,hash('0'));
assert.equal(recovered.currentKey,hash('e'));
assert.equal((await confirmPair({...pairRead,currentKeyCommitment:hash('0')})).currentKey,hash('0'));
for(const bad of [{chainId:1},{contract:addr(9)},{tokenId:'10'},{residentId:'10'},{state:'candidate-only'},
  {residentContract:addr(9)},{deskController:addr(9)},{residentOwner:holder},{desk:addr(6)},
  {owner:addr(9)},{blockHash:hash('b')},{block:'43'},{locked:false},{mintKeyCommitment:'0x0'}]){
  await assert.rejects(confirmPair({...pairRead,...bad}));
}
await assert.rejects(readMintPair(snapshot,'99',()=>assert.fail('Unlisted candidate must not fetch')));
console.log('Public mint registration, candidate enumeration and pinned pair readback checks passed.');
