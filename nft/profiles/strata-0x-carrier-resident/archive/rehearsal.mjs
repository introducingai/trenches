import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {AbiCoder,TypedDataEncoder,id,keccak256,sha256} from 'ethers';
import {snapshot} from './snapshot.mjs';
import {birthInputs} from './birth.mjs';
import {verifyArchive} from './reader.mjs';

export async function rehearse({deploy,ledger,resident,mark,winner,signers,receiptKey,chainId}){
  const json=readFileSync(new URL('definition.json',import.meta.url));
  const rules=readFileSync(new URL('rules.txt',import.meta.url));
  const pages=[];
  for(const bytes of [json.subarray(0,16000),json.subarray(16000),rules]){
    pages.push((await deploy('ArtworkBytes',bytes)).target);
  }
  const definition=sha256(json);
  const matrix=await deploy('ResidentPracticeStudy',ledger.target,resident.target,1,birthInputs(),definition,pages);
  const types={Credit:[
    ['assetKey','bytes32'],['parent','bytes32'],['receiptKey','bytes32'],
    ['markDigest','bytes32'],['maker','bytes32'],['epoch','uint64']
  ].map(([name,type])=>({name,type}))};
  const domain={name:'CSC Resident Practice',version:'1',chainId,verifyingContract:matrix.target};
  const credit={assetKey:await matrix.assetKey(),parent:await matrix.ground(),receiptKey,
    markDigest:await ledger.markDigest(mark),maker:id(winner.resident),epoch:mark.epoch};
  const approvals=await Promise.all(signers.map(async w=>({signer:w.address,signature:await w.signTypedData(domain,types,credit)})));
  await assert.rejects(matrix.headAt(1));
  await assert.rejects(matrix.credit.staticCall(mark,credit.maker,mark.epoch,approvals.slice(1)),/quorum/);
  await assert.rejects(matrix.credit.staticCall(mark,id('another-maker'),mark.epoch,approvals),/signature/);
  await assert.rejects(matrix.credit.staticCall({...mark,imageSha256:id('unrecorded')},credit.maker,mark.epoch,approvals),/unverified print/);
  const receipt=await (await matrix.credit(mark,credit.maker,mark.epoch,approvals)).wait();
  await assert.rejects(matrix.credit.staticCall(mark,credit.maker,mark.epoch,approvals),/round credited/);
  const at={blockTag:receipt.blockNumber};
  assert.equal(await matrix.depth(at),1n);
  const layer=await matrix.layerAt(1,at);
  assert.equal(layer.receiptKey,receiptKey);
  assert.equal(layer.markDigest,await ledger.receipt(receiptKey,at));
  assert.equal(layer.maker,id(winner.resident));
  assert.equal(layer.head,keccak256(AbiCoder.defaultAbiCoder().encode(['bytes32','uint256','bytes32'],
    [credit.parent,1,TypedDataEncoder.hash(domain,types,credit)])));
  const results=[];
  for(const depth of [0,1]){
    const s=await snapshot(matrix.runner.provider,matrix.target,depth,receipt.blockHash);
    if(depth===0)assert.equal(s.head,credit.parent);
    const py=spawnSync('python3',[fileURLToPath(new URL('encode.py',import.meta.url))],{input:JSON.stringify(s)});
    assert.equal(py.status,0,String(py.stderr));
    const digest=verifyArchive(py.stdout,s);
    const altered=Buffer.from(py.stdout);
    altered[altered.length-2]^=1;
    assert.throws(()=>verifyArchive(altered,s));
    assert.throws(()=>verifyArchive(py.stdout,{...s,head:id('wrong depth')}));
    results.push(digest);
    if(process.env.STRATA_0X_CARRIER_ARCHIVE_OUT){
      const dir=process.env.STRATA_0X_CARRIER_ARCHIVE_OUT;
      mkdirSync(dir,{recursive:true});
      const base=join(dir,'Billposter-'+(depth?'practice':'birth'));
      writeFileSync(base+'.wav',py.stdout);
      writeFileSync(base+'.json',JSON.stringify({...s,blockHash:receipt.blockHash,fileSha256:digest},null,2));
    }
  }
  assert.notEqual(results[0],results[1]);
}
