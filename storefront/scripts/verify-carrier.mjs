import test from 'node:test';
import assert from 'node:assert/strict';
import {carrierQuery,validateRegistration,boundedBytes} from '../public/carrier-player.mjs';
const asset={chainId:31337,address:'0x'+'1'.repeat(40),tokenId:81,kind:'trench',paired:{address:'0x'+'2'.repeat(40),tokenId:81}};
const response={state:'registered',trust:'operator-registered',onchainBindingVerified:false,manifest:{profile:'strata/0x-carrier/design/2',identity:{chainId:'31337',collection:asset.address,tokenId:'81',kind:'trench',state:'0',pairedCollection:asset.paired.address,pairedTokenId:'81'},wavSha256:'1'.repeat(64),artworkSha256:'2'.repeat(64),descriptorSha256:'3'.repeat(64),transport:{decodedBytes:200000}}};
test('portfolio binds returned carrier to actual requested asset and pair',()=>{
 assert.equal(carrierQuery(asset,'https://field.example').pathname,'/api/ecosystem/carrier');assert.equal(validateRegistration(response,asset),response.manifest);
 for(const patch of [{chainId:'1'},{tokenId:'82'},{collection:asset.paired.address},{pairedTokenId:'82'},{kind:'resident'},{state:'1'}])assert.throws(()=>validateRegistration({...response,manifest:{...response.manifest,identity:{...response.manifest.identity,...patch}}},asset));
 assert.throws(()=>validateRegistration({...response,onchainBindingVerified:true},asset));
 assert.throws(()=>validateRegistration({...response,manifest:{...response.manifest,transport:{decodedBytes:1e9}}},asset));
});
test('streaming download respects bounds even without length header',async()=>{
 await assert.rejects(boundedBytes(new Response(new Uint8Array(100)),99));
 await assert.rejects(boundedBytes(new Response(new Uint8Array(100),{headers:{'content-length':'101'}}),100));
 assert.equal((await boundedBytes(new Response(new Uint8Array(100)),100)).length,100);
});
