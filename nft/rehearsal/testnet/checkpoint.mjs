import {closeSync, fsyncSync, linkSync, mkdirSync, openSync, readFileSync, unlinkSync, writeFileSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {Transaction, getAddress} from 'ethers';

// Publish a completely written record once. Concurrent runners adopt the same winning intent.
export function writeOnce(path, value){
  const temp=path+'.'+randomUUID()+'.tmp';
  const fd=openSync(temp,'wx',0o600);
  try{
    try{writeFileSync(fd,JSON.stringify(value,null,2));fsyncSync(fd);}finally{closeSync(fd);}
    try{linkSync(temp,path);}catch(e){if(e.code!=='EEXIST')throw e;}
    // Windows may not allow directories to be opened for fsync.
    if(process.platform!=='win32'){
      const dir=openSync(dirname(path),'r');
      try{fsyncSync(dir);}finally{closeSync(dir);}
    }
    return JSON.parse(readFileSync(path,'utf8'));
  }finally{unlinkSync(temp);}
}

function load(path){
  try{return JSON.parse(readFileSync(path,'utf8'));}
  catch(e){if(e.code==='ENOENT')return null;throw e;}
}
const addr=x=>x==null?null:getAddress(x);
function sameCall(tx,request){
  return addr(tx.to)===addr(request.to) && tx.data.toLowerCase()===request.data.toLowerCase() && BigInt(tx.value??0)===BigInt(request.value??0);
}

// A sender's nonce after block N provides a searchable, monotonic transaction index.
export async function transactionAtNonce(rpc,issuer,nonce,firstBlock,tip){
  let low=firstBlock,high=tip;
  while(low<high){
    const middle=Math.floor((low+high)/2);
    if(await rpc.getTransactionCount(issuer,middle)>nonce)high=middle;else low=middle+1;
  }
  const block=await rpc.getBlock(low,true);
  if(!block)throw Error('Cannot recover historical block '+low);
  const found=block.prefetchedTransactions.find(tx=>addr(tx.from)===issuer && tx.nonce===nonce);
  if(!found)throw Error('Cannot recover issuer transaction at nonce '+nonce+'; an archive-capable RPC is required');
  return found;
}

export class TransactionJournal{
  constructor(file,rpc,signer,state){
    this.directory=file+'.transactions';
    mkdirSync(this.directory,{recursive:true,mode:0o700});
    this.rpc=rpc;this.signer=signer;this.state=state;
    this.nextNonce=state.nonce;this.firstBlock=state.startBlock??0;
  }
  async apply(step,request,alreadyApplied){
    const {rpc,signer,state}=this;
    const intentFile=join(this.directory,step+'.json');
    const receiptFile=join(this.directory,step+'.receipt.json');
    const intent=load(intentFile), prior=load(receiptFile);
    let tx,receipt;
    if(prior){
      receipt=await rpc.getTransactionReceipt(prior.hash);
      if(receipt){
        tx=await rpc.getTransaction(prior.hash);
        if(!tx || !sameCall(tx,request))throw Error('Checkpoint receipt mismatch at '+step);
      }
    }
    if(!receipt && intent){
      tx=Transaction.from(intent.serialized);
      if(!sameCall(tx,request) || tx.from!==signer.address || tx.chainId!==46630n || tx.nonce<this.nextNonce)throw Error('Checkpoint signature mismatch at '+step);
      receipt=await rpc.getTransactionReceipt(tx.hash);
      if(!receipt && await rpc.getTransactionCount(signer.address,'latest')<=tx.nonce){
        await this.submit(intent.serialized,tx.hash);
        receipt=await rpc.waitForTransaction(tx.hash,1,120000);
      }
    }
    if(!receipt && (alreadyApplied || intent || prior)){
      // Legacy state stores only deployment nonce/address. Reconstruct successful calls
      // from canonical blocks, including an issuer's unrelated interleaved transactions.
      const tip=await rpc.getBlockNumber(),end=await rpc.getTransactionCount(signer.address,tip);
      for(let n=this.nextNonce;n<end;n++){
        const candidate=await transactionAtNonce(rpc,signer.address,n,this.firstBlock,tip);
        if(!sameCall(candidate,request))continue;
        const mined=await rpc.getTransactionReceipt(candidate.hash);
        if(mined?.status===1){tx=candidate;receipt=mined;break;}
      }
      if(!receipt)throw Error('Cannot confirm the original '+step+' transaction; inspect the checkpoint before continuing');
    }
    if(!receipt){
      const latest=await rpc.getTransactionCount(signer.address,'latest');
      const pending=await rpc.getTransactionCount(signer.address,'pending');
      if(pending!==latest)throw Error('Issuer has an unconfirmed transaction. Wait for confirmation before retrying '+step);
      if(step==='deploy' && pending!==state.nonce)throw Error('The reserved deployment nonce has been used');
      const prepared=await signer.populateTransaction({...request,nonce:pending});
      if(prepared.chainId!==46630n)throw Error('Expected Robinhood testnet chain 46630');
      const winner=writeOnce(intentFile,{serialized:await signer.signTransaction(prepared)});
      // A parallel runner may have persisted this operation first. Always submit the winner.
      tx=Transaction.from(winner.serialized);
      if(!sameCall(tx,request) || tx.from!==signer.address || tx.chainId!==46630n || tx.nonce<this.nextNonce)throw Error('Invalid winning intent for '+step);
      await this.submit(winner.serialized,tx.hash);
      receipt=await rpc.waitForTransaction(tx.hash,1,120000);
    }
    if(!receipt || receipt.status!==1 || tx.from!==signer.address || tx.nonce<this.nextNonce || (step==='deploy' && tx.nonce!==state.nonce))throw Error('Unconfirmed or unsuccessful '+step+' transaction');
    writeOnce(receiptFile,{hash:receipt.hash,blockNumber:receipt.blockNumber,blockHash:receipt.blockHash});
    this.nextNonce=tx.nonce+1;this.firstBlock=receipt.blockNumber;
    return receipt;
  }
  async submit(serialized,hash){
    if(await this.rpc.getTransaction(hash))return;
    try{await this.rpc.broadcastTransaction(serialized);}
    catch(e){
      if(!await this.rpc.getTransaction(hash))throw Error('Submission unconfirmed for '+hash+'. Retry with the same checkpoint.',{cause:e});
    }
  }
}
