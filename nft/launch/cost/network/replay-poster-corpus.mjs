// Replay Nitro's estimate for gasEstimateL1Component when the eth_call sets from/to/input and zero value.
// Run: node replay-poster-corpus.mjs REPO_ROOT TX_JOURNAL.jsonl.gz QUOTE.json OUTPUT.json
import assert from 'node:assert/strict';
import {createReadStream} from 'node:fs';
import {readFile,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {brotliCompressSync,constants,createGunzip} from 'node:zlib';

const [repo,journal,quotePath,output]=process.argv.slice(2);
assert(repo&&journal&&quotePath&&output,'Pass the checkout, gzip journal, chain-fee-evidence.json, and output file.');
const require=createRequire(resolve(repo,'nft/package.json'));
const {id,encodeRlp}=require('ethers');
const evidence=JSON.parse(await readFile(quotePath,'utf8'));
const quote=evidence.additionalPrimaryGen0Samples;
const {baseFeeWei,l1BaseFeeEstimateWei}=quote.rows[0];
const base=BigInt(baseFeeWei),poster=BigInt(l1BaseFeeEstimateWei);
assert(base>0n&&poster>0n);
const randomWord=(label,bytes)=>id(label).slice(0,2+2*bytes);
const randomV='0x'+(42161*3).toString(16).padStart(6,'0');
const compressionParams={[constants.BROTLI_PARAM_QUALITY]:1,[constants.BROTLI_PARAM_LGWIN]:22};

// Nitro makeFakeTxForMessage uses an empty chain-id field, deterministic nonce, priority and fee caps,
// gas limit and signature stand-ins. The Arbitrum One number in V belongs to Nitro's synthetic message.
const fields=['0x',randomWord('Nonce',8),randomWord('GasTipCap',4),randomWord('GasFeeCap',4),
  randomWord('Gas',4),null,'0x',null,[],randomV,id('R'),id('S')];
const items=createInterface({input:createReadStream(journal).pipe(createGunzip()),crlfDelay:Infinity});
const categories={},observedMatches=[];
let n=0,totalGas=0,postingGas=0,compressedBytes=0;
for await(const line of items){
  const tx=JSON.parse(line);
  assert.equal(tx.nonce,n++);
  fields[5]=tx.to?.toLowerCase()||'0x';
  fields[7]=tx.data;
  const bytes=Buffer.from('02'+encodeRlp(fields).slice(2),'hex');
  const size=brotliCompressSync(bytes,{params:compressionParams}).length;
  const units=(BigInt(size)*16n+256n)*10100n/10000n;
  const gas=Number((units*poster*11000n/10000n)/base);
  compressedBytes+=size;postingGas+=gas;totalGas+=tx.gasUsed;
  const key=[tx.action,tx.kind].filter(Boolean).join('/');
  const category=categories[key]??={transactions:0,executionGas:0,postingGas:0};
  category.transactions++;category.executionGas+=tx.gasUsed;category.postingGas+=gas;
  const sample=quote.rows.find(r=>r.row===tx.nonce);
  if(sample){
    const {createHash}=await import('node:crypto');
    const digest='0x'+createHash('sha256').update(Buffer.from(tx.data.slice(2),'hex')).digest('hex');
    if(digest===sample.calldataSha256){
      assert.equal(sample.gasEstimateForL1,gas,'Estimator disagrees with the public node');
      observedMatches.push(tx.nonce);
    }
  }
}
const result={transactions:n,chainId:quote.chainId,block:quote.block,blockHash:quote.blockHash,timeUTC:quote.timeUTC,
  baseFeeWei,l1BaseFeeEstimateWei,compressionQuality:1,compressedEnvelopeBytes:compressedBytes,
  executionGas:totalGas,postingGas,allInGas:totalGas+postingGas,allInWei:((BigInt(totalGas)+BigInt(postingGas))*base).toString(),
  matchedLiveQuoteRows:observedMatches,categories,sourceReference:'https://github.com/OffchainLabs/nitro/tree/ccc5c828d9ea22f161efc784bac4d4a6559b7e59'};
await writeFile(output,JSON.stringify(result,null,2)+'\n');
console.log(output,JSON.stringify({transactions:n,executionGas:totalGas,postingGas,allInWei:result.allInWei}));
