// Read-only verification of the Captionist v2 signed five-print action. Node 24 / OpenSSL 3.5.
import assert from 'node:assert/strict';
import {createHash, createPublicKey, verify} from 'node:crypto';

const chain = 46630;
const registry = '0x988261f3b9e2cf18eb1f6d7538b6a253f81cf8ac';
const anchor = '0x8083682a43ad5c2ae944a2a76890c41b729faa367fb86df9efb16aa8ca0e10a8';
const txHash = '0x200760939db8ccbd7cb9a375d66a44b7e7896618d3429acbb0705da2cff14069';
const batchTopic = '0x9016cf08392ee1c2292691800039179d902a8b55cab2fad927396df7a788ce1d';
const printTopic = '0x9c91866fe17d90fb2572080613221a0c429683cf4043374bda10eba008226fde';
const providers = ['https://rpc.testnet.chain.robinhood.com', 'https://robinhood-sepolia-rpc.publicnode.com'];
const hash = bytes => createHash('keccak-256').update(bytes).digest();
const hex = bytes => '0x' + bytes.toString('hex');
const buf = text => Buffer.from(text.slice(2), 'hex');
const word = n => Buffer.from(BigInt(n).toString(16).padStart(64, '0'), 'hex');
const digest = parts => hash(Buffer.concat(parts));
const number = bytes => Number(BigInt(hex(bytes)));
const splitWords = bytes => Array.from({length: bytes.length / 32}, (_, i) => bytes.subarray(32*i, 32*i+32));

function verifyAction(tx, receipt) {
  assert.equal(tx.to.toLowerCase(), registry);
  assert.equal(receipt.to.toLowerCase(), registry);
  assert.equal(receipt.contractAddress, null);
  assert.equal(BigInt(tx.value), 0n);
  assert.equal(tx.input.slice(0,10), '0x1f787ac5');
  const args = Buffer.from(tx.input.slice(10), 'hex');
  const [branch, head, sequence, revision, outputsOffset, keyOffset, signatureOffset] = splitWords(args).slice(0,7);
  assert.equal(number(outputsOffset), 7 * 32);
  const count = number(args.subarray(number(outputsOffset), number(outputsOffset)+32));
  assert.equal(count, 5);
  assert.equal(number(keyOffset), number(outputsOffset) + 32 + count*3*32);
  assert.equal(number(signatureOffset), number(keyOffset) + 32 + Math.ceil(1952 / 32)*32);
  function readDynamic(offset, length) {
    const start=number(offset);
    assert.equal(number(args.subarray(start, start+32)), length);
    return args.subarray(start+32, start+32+length);
  }
  const key = readDynamic(keyOffset, 1952);
  const signature = readDynamic(signatureOffset, 3309);
  assert.equal(args.length, number(signatureOffset) + 32 + Math.ceil(signature.length/32)*32);
  const domain = digest([hash('StrataPressDomainV1'), word(chain), word(registry), buf(anchor)]);
  const encodedOutputs = args.subarray(number(outputsOffset), number(keyOffset));
  const message = digest([hash('StrataPressPrintBatchV2'), domain, branch, head, sequence, revision, word(224), encodedOutputs]);
  const publicKey = createPublicKey({type:'spki', format:'der', key:Buffer.concat([
    Buffer.from('308207b2300b0609608648016503040312038207a100', 'hex'), key
  ])});
  assert(verify(null, message, publicKey, signature), 'Captionist ML-DSA-65 signature failed');
  assert.equal(receipt.logs.length, count+1);
  for (const log of receipt.logs) {
    assert.equal(log.address.toLowerCase(), registry);
    assert.equal(log.transactionHash, txHash);
    assert.equal(log.removed, false);
  }
  const batch = receipt.logs[0];
  assert.deepEqual(batch.topics, [batchTopic, hex(message), hex(branch)]);
  assert.equal(batch.data, hex(word(count)));
  let previousHead = head;
  const outputs=[];
  for (let i=0; i<count; i++) {
    const pos=32+i*96;
    const [id, outputRevision, recipient]=splitWords(encodedOutputs.subarray(pos, pos+96));
    const childHead=digest([hash('StrataPressPrintReceiptV2'), message, word(i), previousHead]);
    const log=receipt.logs[i+1];
    assert.deepEqual(log.topics, [printTopic, hex(childHead), hex(branch), hex(id)]);
    assert.equal(log.data, hex(Buffer.concat([word(2), previousHead, word(number(sequence)+i), revision, outputRevision, recipient, word(1)])));
    outputs.push({outputId:hex(id), revision:hex(outputRevision), recipientKeyHash:hex(recipient), logIndex:Number(BigInt(log.logIndex))});
    previousHead=childHead;
  }
  assert.equal(new Set(outputs.map(o=>o.outputId)).size, count);
  return {functionSelector:tx.input.slice(0,10), calldataBytes:4+args.length, batchSignatureCount:1, signatureSuite:'ML-DSA-65', signedDigest:hex(message), batchLogIndex:Number(BigInt(batch.logIndex)), outputs};
}

async function observe(endpoint) {
  async function rpc(method, params) {
    const response=await fetch(endpoint,{method:'POST', headers:{'content-type':'application/json'}, body:JSON.stringify({jsonrpc:'2.0',id:1,method,params}), signal:AbortSignal.timeout(30000)});
    if(!response.ok)throw Error(endpoint+' HTTP '+response.status);
    const body=await response.json();
    if(body.error || body.result==null)throw Error(method+' failed: '+JSON.stringify(body.error));
    return body.result;
  }
  const [network, tx, receipt] = await Promise.all([rpc('eth_chainId', []),rpc('eth_getTransactionByHash',[txHash]),rpc('eth_getTransactionReceipt',[txHash])]);
  const block=await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);
  assert.equal(Number(network), chain);
  assert.equal(tx.hash, txHash);
  assert.equal(receipt.transactionHash, txHash);
  assert.equal(receipt.status, '0x1');
  assert.equal(tx.blockHash, receipt.blockHash);
  assert.equal(block.hash, receipt.blockHash);
  assert.equal(block.transactions[Number(tx.transactionIndex)], txHash);
  assert.equal(receipt.transactionIndex, tx.transactionIndex);
  const facts=verifyAction(tx,receipt), gasUsed=Number(BigInt(receipt.gasUsed));
  return {
    schema:'strata.recurring-press.captionist-baseline/1', chainId:chain, transactionHash:txHash, blockNumber:Number(BigInt(block.number)), blockHash:block.hash,
    minedAt:new Date(Number(BigInt(block.timestamp))*1000).toISOString(), receiptStatus:1, registry, contractCreation:false, gasUsed, printCount:facts.outputs.length,
    averageGasPerPrint:gasUsed/facts.outputs.length, ...facts,
    coverage:'One successful transaction on a previously deployed registry. One controller signature, five distinct output IDs with revisions and recipient key hashes, and a chained per-print head for the parent branch. Deployment and earlier rights delegation are excluded.',
    comparison:'For the reusable press, add the successful batch-open gas to every successful claim receipt and divide by eight issued impressions. Report setup gas separately. The signed output semantics and settlement granularity differ.',
    explorer:'https://explorer.testnet.chain.robinhood.com/tx/'+txHash
  };
}
const [a,b]=await Promise.all(providers.map(observe));
assert.deepEqual(a,b,'RPC providers disagree on the mined baseline');
console.log(JSON.stringify({...a,verifiedThrough:providers},null,2));
