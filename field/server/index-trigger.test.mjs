import test from 'node:test';
import assert from 'node:assert/strict';
import {allowedIndexTrigger} from './index-trigger.mjs';
import {configuredOwnership} from './ownership-http.mjs';

test('the production index fetches GitHub signing keys using a Worker-supported mode and binds signatures to the payload',async t=>{
  const pair=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
  const publicKey={...await crypto.subtle.exportKey('jwk',pair.publicKey),kid:'fixture'};
  const digest='a'.repeat(64),now=Math.floor(Date.now()/1000);
  const encode=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
  const header=encode({alg:'RS256',kid:publicKey.kid});
  const payload=encode({iss:'https://token.actions.githubusercontent.com',aud:'trenches-field-genesis-index:'+digest,ref:'refs/heads/main',workflow_ref:'introducingai/trenches/.github/workflows/refresh-genesis.yml@refs/heads/main',repository_id:'1472634772',event_name:'schedule',nbf:now-5,exp:now+60});
  const message=header+'.'+payload;
  const signature=await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pair.privateKey,new TextEncoder().encode(message));
  const req=new Request('https://field.example/api/ecosystem/ownership/refresh',{headers:{'x-strata-identity':'Bearer '+message+'.'+Buffer.from(signature).toString('base64url')}});
  let keyReads=0;
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,'https://token.actions.githubusercontent.com/.well-known/jwks');
    assert.equal(options.redirect,'manual');keyReads++;
    return Response.json({keys:[publicKey]});
  });
  assert.equal(await allowedIndexTrigger(req,digest),true);
  assert.equal(await allowedIndexTrigger(req,'b'.repeat(64)),false);
  assert.equal(keyReads,1);
});

test('a live chain tip and a stored checkpoint carry separate observation times',async()=>{
  const registry={STRATA_INDEX_ENABLED:'true',STRATA_GENESIS_TRENCH:'0x'+'1'.repeat(40),STRATA_GENESIS_DEPLOYMENT_BLOCK:'80',STRATA_GENESIS_RPC_URL:'https://rpc.example'};
  const store={load:async()=>({index:{state:'projected',block:'100',observedAt:10,proof:{block:'112'}}})};
  const read=async(_url,options)=>{
    assert.equal(options.redirect,'manual');return Response.json({jsonrpc:'2.0',id:1,result:'0x78'});
  };
  const [health]=await configuredOwnership(registry,store,read).health();
  assert.equal(health.lag,'20');assert.equal(health.indexedAt,10);assert.ok(health.observedAt>10);
  const [offline]=await configuredOwnership(registry,store,async()=>Response.redirect('https://other.example')).health();
  assert.equal(offline.lag,'12');assert.equal(offline.indexedAt,10);assert.equal(offline.observedAt,10);
});
