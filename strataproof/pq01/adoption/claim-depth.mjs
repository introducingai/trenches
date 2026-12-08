// Run through conformance/local.mjs --claim-depth to reuse the prepared fixture key.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const {Interface,keccak256}=createRequire(new URL('../press/package.json',import.meta.url))('ethers');

// Same committed recipient as the original eight Robinhood claims. Anvil pays the local transactions.
const recipient='0x6145eCa20AEd882F15b1138a6D06Be3716Bf9674';
const sizes=[[8,8],[16,8],[64,8],[16,16],[64,32]];

function tree(count,first,leaf,node) {
  const levels=[Array.from({length:count},(_,i)=>leaf(i,first+i,recipient))];
  while(levels.at(-1).length>1) {
    const previous=levels.at(-1);
    levels.push(Array.from({length:previous.length/2},(_,i)=>node(previous[2*i],previous[2*i+1])));
  }
  return {
    root:levels.at(-1)[0],
    paths:levels[0].map((_,i)=>levels.slice(0,-1).map((level,d)=>level[(i>>d)^1]))
  };
}

export async function measureClaimDepth({candidate,rpc,call,send,sign,keyHash,pk,edition,merkleLeaf,node}) {
  const api=new Interface(candidate.abi), fixtures=[];
  for(const [impressions,batchSize] of sizes) {
    const cap=Math.max(16,impressions);
    const creation=await send(null,candidate.bytecode+api.encodeDeploy([edition,keyHash,cap]).slice(2));
    const press=creation.contractAddress;
    assert.equal(keccak256(await rpc('eth_getCode',[press,'latest'])),candidate.runtimeCodeHash);
    const view=(fn,args=[])=>call(press,api,fn,args);
    assert.equal(Number((await view('issued'))[0]),0);
    const batches=[];
    for(let first=1;first<=impressions;first+=batchSize) {
      const nonce=batches.length+1;
      const {root,paths}=tree(batchSize,first,merkleLeaf,node);
      const now=Number(BigInt((await rpc('eth_getBlockByNumber',['latest',false])).timestamp));
      const header={epoch:1,nonce,validAfter:now-1,expiresAt:now+86400,count:batchSize,root};
      const signature=sign((await view('openingDigest',[header]))[0]);
      const opening=await send(press,api.encodeFunctionData('open',[header,pk,signature]));
      assert.equal(opening.logs.length,1);
      assert.equal(api.parseLog(opening.logs[0]).args.root,root);
      const claimGas=[];
      for(let i=0;i<batchSize;i++) {
        const number=first+i;
        const tx=await send(press,api.encodeFunctionData('issue',[1,nonce,i,number,recipient,paths[i]]));
        assert.equal(tx.status,'0x1');
        assert.equal(tx.logs.length,1);
        const event=api.parseLog(tx.logs[0]);
        assert.equal(event.name,'Impression');
        assert.equal(event.args.number,BigInt(number));
        assert.equal(event.args.recipient,recipient);
        assert.equal(event.args.nonce,BigInt(nonce));
        claimGas.push(Number(BigInt(tx.gasUsed)));
      }
      const batch=await view('batches',[1,nonce]);
      assert.equal(batch.root,root);
      assert.equal(batch.used,(1n<<BigInt(batchSize))-1n);
      batches.push({nonce,first,root,claimGas});
    }
    assert.equal(Number((await view('issued'))[0]),impressions);
    const claimGas=batches.flatMap(b=>b.claimGas);
    assert.equal(claimGas.length,impressions);
    fixtures.push({impressions,batchSize,depth:Math.log2(batchSize),editionCap:cap,batches,
      totalClaimGas:claimGas.reduce((sum,v)=>sum+v,0)});
  }
  return {
    schema:'strata.pq01.adoption.claim-depth/1',venue:'local Anvil, Osaka, chain ID 46630',
    runtimeKeccak256:candidate.runtimeCodeHash,recipient,
    method:'Each fixture starts with a new press and one already prepared local controller. The controller signs every batch. Every leaf is claimed once in its own transaction. Local receipt gasUsed includes intrinsic and calldata gas. The summary uses the change in total claim gas from the eight-leaf fixture. Public deployment and opening costs are supplied by the Robinhood receipts.',
    fixtures
  };
}
