import assert from 'node:assert/strict';
import {getBytes,hexlify,keccak256,ZeroAddress} from 'ethers';
import {leaf,openingDigest,runtimeCodeHash} from './core.mjs';
import {pqCrypto} from '../host/crypto/vendor.mjs';

// The public batch has no unused positions. Open an additional genuinely signed
// batch on the already full local two-print edition to reach its number guard.
export async function checkLocalCap({rpc,send,iface,owner,signerSeed,stored}) {
  const key=pqCrypto.keygen(signerSeed);
  try {
    const address=stored.contractAddress,ownerKey=hexlify(key.publicKey);
    assert.equal(keccak256(ownerKey),stored.controllerKeyHash);
    assert.equal(keccak256(await rpc('eth_getCode',[address,'latest'])),runtimeCodeHash);
    const h={epoch:1,nonce:2,validAfter:stored.validAfter,expiresAt:stored.expiresAt,count:1,root:leaf(0,3,owner)};
    const digest=openingDigest(address,stored.controllerKeyHash,2,h);
    const sig=pqCrypto.sign(getBytes(digest),key.secretKey);
    assert(pqCrypto.verify(sig,getBytes(digest),key.publicKey));
    const opening=await send({to:address,data:iface.encodeFunctionData('open',[h,ownerKey,hexlify(sig)])});
    const call=(name,args=[])=>rpc('eth_call',[{from:owner,to:address,data:iface.encodeFunctionData(name,args)},'latest']);
    const read=async(name,args=[])=>iface.decodeFunctionResult(name,await call(name,args));
    const b=await read('batches',[1,2]);
    assert.equal(b.root,h.root);assert.equal(b.count,1n);assert.equal(b.used,0n);
    assert.equal((await read('cap'))[0],2n);assert.equal((await read('issued'))[0],2n);
    assert.equal((await read('recipientOf',[3]))[0],ZeroAddress);
    await assert.rejects(()=>call('issue',[1,2,0,3,owner,[]]),/revert.*impression/);
    assert.equal((await read('issued'))[0],2n);
    return {schema:'strata.finite-press-local-cap-control/1',venue:'private loopback Anvil',publicNetworkTransaction:false,
      runtimeKeccak256:runtimeCodeHash,cap:2,issuedBefore:2,issuedAfter:2,attemptedNumber:3,recipientBefore:ZeroAddress,recipientRequested:owner,
      localOpeningTransactionHash:opening,epoch:1,batchNonce:2,signedRoot:h.root,unusedPosition:0,usedMaskBefore:0,merklePath:[],
      matchingControllerSignatureVerified:true,returnedReason:'impression',
      claim:'A correctly signed one-leaf batch for the third number opened. Its first and only issue call reverted on the numbered-impression guard. The recipient was nonzero and the requested number had no prior recipient.'};
  } finally {key.secretKey.fill(0);}
}
