import test from 'node:test';
import assert from 'node:assert/strict';
import {genesisArchiveHttp,genesisArchivePath} from './genesis-archive-http.mjs';
const contract='0x'+'1'.repeat(40),hash='0x'+'a'.repeat(64);
const env={GENESIS_ARCHIVE_ENABLED:'true',GENESIS_ARCHIVE_CONTRACT:contract,GENESIS_ARCHIVE_CODE_HASH:hash,GENESIS_ARCHIVE_RPC_URL:'https://example.invalid'};
const req=(id='3',method='GET')=>new Request('https://field.example'+genesisArchivePath+'?tokenId='+id,{method});
test('archive endpoint is read only and disabled by default',async()=>{
 const never=()=>assert.fail('RPC must not run');
 assert.equal((await genesisArchiveHttp(req(),{},never)).status,503);
 assert.equal((await genesisArchiveHttp(req('3','POST'),env,never)).status,405);
 for(const id of ['0','01','4001','abc'])assert.equal((await genesisArchiveHttp(req(id),env,never)).status,400);
 assert.equal((await genesisArchiveHttp(req(),{...env,GENESIS_ARCHIVE_CODE_HASH:'bad'},never)).status,503);
});
test('archive endpoint accepts only matching observed identity',async()=>{
 const profile={schema:'strata/genesis-archive-prototype/1',identity:{chainId:'46630',contract,tokenId:'3'},observation:{blockHash:hash},layers:[]};
 const result=await genesisArchiveHttp(req(),env,pins=>{assert.equal(pins.codeHash,hash);return profile;});
 assert.equal(result.status,200);assert.deepEqual(await result.json(),profile);
 assert.equal((await genesisArchiveHttp(req(),env,()=>({...profile,identity:{...profile.identity,tokenId:'4'}}))).status,503);
 assert.equal((await genesisArchiveHttp(req(),env,()=>{throw Error('offline')})).status,503);
});
