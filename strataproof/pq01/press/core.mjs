import {
  AbiCoder, Interface, concat, getAddress, getBytes, getCreateAddress, hexlify, id,
  keccak256, toQuantity, ZeroAddress
} from 'ethers';
import {pqCrypto} from '../host/crypto/vendor.mjs';

export const chainId = 46630;
export const edition = id('strata.synthetic-press.pq01.inaugural.v1');
export const release = id('strata.pq01.expiring-press.v1');
export const creationCodeHash = '0xf213c3141be26dcaae083e51b348bbc1786b2da43fefccdeb8de260a44ca3cae';
export const runtimeCodeHash = '0x295295c89155f3829deabdf58e75b5af2af7db537e063077883486ee02d48fdb';
const abi = AbiCoder.defaultAbiCoder();
const header = 'tuple(uint64 epoch,uint64 nonce,uint48 validAfter,uint48 expiresAt,uint8 count,bytes32 root)';
const ctor = ['bytes32','uint16','bytes','uint48','uint48','uint64','address','bytes'];
const logs = new Interface([
  'event Opened(uint64 indexed epoch,uint64 indexed nonce,bytes32 indexed root,bytes32 signedDigest,uint48 validAfter,uint48 expiresAt,uint8 count)',
  'event Impression(uint64 indexed epoch,uint64 indexed nonce,uint16 indexed number,uint8 index,address recipient)',
  'function recipientOf(uint16) view returns (address)','function cap() view returns (uint16)',
  'function issued() view returns (uint16)','function controllerKeyHash() view returns (bytes32)',
  'function batches(uint64,uint64) view returns (bytes32 root,uint48 validAfter,uint48 expiresAt,uint8 count,uint32 used)'
]);
const hash = (types,values) => keccak256(abi.encode(types,values));
function check(value,msg) { if(!value) throw new Error(msg); }
export function leaf(index,number,recipient) {
  return hash(['bytes32','uint8','uint16','address'],[id('StrataPressIssueV1'),index,number,recipient]);
}
export function node(left,right) {
  return hash(['bytes32','bytes32','bytes32'],[id('StrataPressNodeV1'),left,right]);
}
function scope(tag,address,keyHash,cap,editionId=edition) {
  return [id(tag),release,chainId,getAddress(address),editionId,keyHash,cap];
}
const scopeTypes=['bytes32','bytes32','uint256','address','bytes32','bytes32','uint16'];
export function openingDigest(address,keyHash,cap,h,editionId=edition) {
  return hash([...scopeTypes,header],[...scope('StrataPressOpenV1',address,keyHash,cap,editionId),h]);
}
export function revocationDigest(address,keyHash,cap,epoch,expiresAt,editionId=edition) {
  return hash([...scopeTypes,'uint64','uint48'],[...scope('StrataPressRevokeEpochV1',address,keyHash,cap,editionId),epoch,expiresAt]);
}
export function prepareIssue({sender,nonce,timestamp,seed,bytecode}) {
  check(keccak256(bytecode)===creationCodeHash,'Unexpected press creation bytecode');
  const owner=getAddress(sender);
  check(owner!==ZeroAddress,'A funded testnet sender is required');
  const address=getCreateAddress({from:owner,nonce});
  const now=Number(timestamp);
  check(Number.isSafeInteger(now)&&now>60,'Invalid latest block timestamp');
  const validAfter=now-60, expiresAt=now+3600;
  const privateSeed=seed ? Uint8Array.from(getBytes(seed)) : crypto.getRandomValues(new Uint8Array(32));
  check(privateSeed.length===32,'Expected 32-byte research seed');
  const {publicKey,secretKey}=pqCrypto.keygen(privateSeed);
  let signature;
  try {
    const key=hexlify(publicKey), keyHash=keccak256(key);
    const root=node(leaf(0,1,owner),leaf(1,2,owner));
    const h={epoch:1,nonce:1,validAfter,expiresAt,count:2,root};
    const message=openingDigest(address,keyHash,2,h);
    signature=pqCrypto.sign(getBytes(message),secretKey);
    check(pqCrypto.verify(signature,getBytes(message),publicKey),'Local ML-DSA verification failed');
    const data=concat([bytecode,abi.encode(ctor,[edition,2,key,validAfter,expiresAt,1,owner,signature])]);
    const expected={address,sender:owner,nonce:toQuantity(nonce),edition,cap:2,epoch:1,batchNonce:1,
      validAfter,expiresAt,root,signedDigest:message,controllerKeyHash:keyHash,initCodeHash:keccak256(data)};
    return {transaction:{from:owner,nonce:toQuantity(nonce),data,value:'0x0'},expected,
      publicEvidence:{schema:'strata.finite-press-intent/1',chainId,publicKey:key,signature:hexlify(signature),...expected}};
  } finally {privateSeed.fill(0);secretKey.fill(0);}
}

export function addressAtNonce(sender,nonce) {
  return getCreateAddress({from:getAddress(sender),nonce});
}
export function isPressRuntime(code) {
  return keccak256(code)===runtimeCodeHash;
}

// Recover the signed intent from public transaction bytes in a different browser or process.
export function identifyIssue(tx) {
  check(tx && tx.to===null && BigInt(tx.value)===0n,'Expected a zero-value research press creation');
  if(tx.chainId!=null) check(BigInt(tx.chainId)===BigInt(chainId),'Wrong network for this press');
  const sender=getAddress(tx.from), address=addressAtNonce(sender,tx.nonce);
  const input=getBytes(tx.input??tx.data);
  // The ABI tail has fixed size for the pinned ML-DSA-65 public key and signature lengths.
  const tailSize=32*ctor.length+32+32*Math.ceil(1952/32)+32+32*Math.ceil(3309/32);
  check(input.length>tailSize && keccak256(input.subarray(0,input.length-tailSize))===creationCodeHash,'Unknown press creation code');
  const tail=hexlify(input.subarray(input.length-tailSize));
  const args=abi.decode(ctor,tail);
  const [editionId,cap,key,start,end,nonce,recipient,signature]=args;
  check(abi.encode(ctor,args)===tail && editionId===edition && cap===2n && nonce===1n && recipient===sender,
    'Unexpected press edition, recipient, or encoding');
  check(getBytes(key).length===1952 && getBytes(signature).length===3309 && end>start && end-start<=7n*86400n,
    'Invalid certificate or activation window');
  const keyHash=keccak256(key), root=node(leaf(0,1,sender),leaf(1,2,sender));
  const validAfter=Number(start), expiresAt=Number(end);
  const message=openingDigest(address,keyHash,2,{epoch:1,nonce:1,validAfter,expiresAt,count:2,root});
  check(pqCrypto.verify(getBytes(signature),getBytes(message),getBytes(key)),'ML-DSA-65 signature mismatch');
  return {address,sender,nonce:toQuantity(tx.nonce),edition,cap:2,epoch:1,batchNonce:1,validAfter,expiresAt,
    root,signedDigest:message,controllerKeyHash:keyHash,initCodeHash:keccak256(input)};
}

export async function confirmReceipt(rpc,hash,expected) {
  check(/^0x[0-9a-fA-F]{64}$/.test(hash),'Invalid transaction hash');
  check(Number(BigInt(await rpc('eth_chainId',[])))===chainId,'Switch to Robinhood testnet (46630)');
  const receipt=await rpc('eth_getTransactionReceipt',[hash]);
  if(!receipt) return {state:'pending',hash};
  check(BigInt(receipt.status)===1n,'The transaction reverted');
  const sender=getAddress(expected.sender),address=getAddress(expected.address);
  check(expected.cap===2&&expected.epoch===1&&expected.batchNonce===1&&expected.edition===edition,'Unexpected research edition');
  check(getAddress(receipt.contractAddress)===address && getAddress(receipt.from)===sender && receipt.to==null,'Receipt is for a different press');
  const [tx,block,code]=await Promise.all([rpc('eth_getTransactionByHash',[hash]),
    rpc('eth_getBlockByNumber',[receipt.blockNumber,false]),rpc('eth_getCode',[address,'latest'])]);
  check(tx&&getAddress(tx.from)===sender&&tx.to===null&&BigInt(tx.value)===0n&&getCreateAddress({from:sender,nonce:tx.nonce})===address,'Unexpected deploying transaction');
  check(tx.hash.toLowerCase()===hash.toLowerCase()&&receipt.transactionHash.toLowerCase()===hash.toLowerCase()&&
    tx.blockHash===receipt.blockHash&&block?.hash===receipt.blockHash,'Noncanonical receipt');
  check(keccak256(tx.input)===expected.initCodeHash&&keccak256(code)===runtimeCodeHash,'Press bytecode or constructor data differs');
  const t=BigInt(block.timestamp);
  check(t>=BigInt(expected.validAfter)&&t<BigInt(expected.expiresAt),'Batch outside its authorization window');
  const events=receipt.logs.filter(e=>getAddress(e.address)===address).map(e=>logs.parseLog(e));
  check(events.length===3&&events.map(e=>e.name).join(',')==='Opened,Impression,Impression','Missing batch events');
  const opened=events[0].args;
  check(opened.epoch===1n&&opened.nonce===1n&&opened.root===expected.root&&opened.signedDigest===expected.signedDigest&&
    opened.count===2n&&opened.validAfter===BigInt(expected.validAfter)&&opened.expiresAt===BigInt(expected.expiresAt),'Mismatched batch certificate');
  const numbers=events.slice(1).map((e,i)=>{
    const a=e.args;
    check(a.epoch===1n&&a.nonce===1n&&a.index===BigInt(i)&&a.number===BigInt(i+1)&&a.recipient===sender,'Unexpected impression');
    return Number(a.number);
  });
  async function state(name,args=[]) {
    const data=logs.encodeFunctionData(name,args);
    return logs.decodeFunctionResult(name,await rpc('eth_call',[{to:address,data},'latest']));
  }
  const [cap,issued,one,two,key,batch]=await Promise.all([state('cap'),state('issued'),state('recipientOf',[1]),
    state('recipientOf',[2]),state('controllerKeyHash'),state('batches',[1,1])]);
  check(cap[0]===2n&&issued[0]===2n&&one[0]===sender&&two[0]===sender&&key[0]===expected.controllerKeyHash&&
    batch.root===expected.root&&batch.used===3n&&batch.count===2n,'Post-execution state differs from the two impressions');
  return {schema:'strata.finite-press-receipt/1',state:'confirmed',chainId,transactionHash:hash,contractAddress:address,
    blockNumber:Number(BigInt(block.number)),blockHash:block.hash,minedTimestamp:Number(t),sender,edition,gasUsed:BigInt(receipt.gasUsed).toString(),
    root:opened.root,signedDigest:opened.signedDigest,controllerKeyHash:key[0],issued:Number(issued[0]),impressions:numbers,
    mlDsa65Checks:1,cap:Number(cap[0]),usedMask:Number(batch.used),validAfter:expected.validAfter,expiresAt:expected.expiresAt};
}
