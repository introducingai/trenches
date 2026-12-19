import assert from 'node:assert/strict';
import {randomBytes} from 'node:crypto';
import {lstat,mkdir,readFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {getAddress,getCreateAddress,keccak256,Wallet} from 'ethers';
import {prepareRecurring,checkRecurringReceipts,verifier,verifierRuntimeHash} from '../core.mjs';
import {chainId,payer,budget,executePlan,makeRPC,readJSON,saveOnce} from './execute.mjs';

const endpoint='https://rpc.testnet.chain.robinhood.com';
const directory=fileURLToPath(new URL('./',import.meta.url));
const rpc=makeRPC(endpoint);
const command=process.argv[2]??'status';
const address=getCreateAddress({from:payer,nonce:0});
const runtime='0x295295c89155f3829deabdf58e75b5af2af7db537e063077883486ee02d48fdb';
const artifact=JSON.parse(await readFile(new URL('../contracts/artifact.json',import.meta.url)));
assert.equal(keccak256(artifact.bytecode),'0x7b770502d0031a6d0eaf84cdee3b7f4c3d993bf86d169d6262e153d628f97fe8');
assert.equal(artifact.runtimeCodeHash,runtime);

async function assertPrivate(path,kind) {
  const info=await lstat(path);
  assert(kind==='file'?info.isFile():info.isDirectory(),'Expected a private '+kind);
  assert.equal(info.uid,process.getuid(),'Unexpected owner of '+kind);
  assert.equal(info.mode&0o077,0,'Permissions must exclude all other accounts');
}
async function networkStatus() {
  assert.equal(Number(BigInt(await rpc('eth_chainId',[]))),chainId);
  const [balance,latest,pending,head,price,code]=await Promise.all([
    rpc('eth_getBalance',[payer,'latest']),rpc('eth_getTransactionCount',[payer,'latest']),
    rpc('eth_getTransactionCount',[payer,'pending']),rpc('eth_getBlockByNumber',['latest',false]),
    rpc('eth_gasPrice',[]),rpc('eth_getCode',[verifier,'latest'])]);
  assert.equal(keccak256(code),verifierRuntimeHash,'Incorrect deployed post-quantum verifier');
  return {chainId,payer,address,balanceWei:BigInt(balance).toString(),
    minedNonce:Number(BigInt(latest)),pendingNonce:Number(BigInt(pending)),
    block:Number(BigInt(head.number)),timestamp:Number(BigInt(head.timestamp)),gasPriceWei:BigInt(price).toString(),
    feeCeilingWei:budget.toString()};
}
if(command==='status') {
  console.log(JSON.stringify(await networkStatus(),null,2));
} else if(command==='run'&&process.argv.length===5) {
  const privateFile=resolve(process.argv[3]),dir=resolve(process.argv[4]);
  const sourceRoot=resolve(directory,'../../..');
  assert(dir!==sourceRoot&&!dir.startsWith(sourceRoot+'/')&&!privateFile.startsWith(sourceRoot+'/'),'Operator state must be outside the release repository');
  await mkdir(dir,{recursive:true,mode:0o700});
  await Promise.all([assertPrivate(dir,'directory'),assertPrivate(privateFile,'file')]);
  const text=(await readFile(privateFile,'utf8')).trim();
  assert(/^(?:0x)?[a-f0-9]{64}$/i.test(text),'Invalid private key file encoding');
  const wallet=new Wallet(text.startsWith('0x')?text:'0x'+text);
  assert.equal(getAddress(wallet.address),getAddress(payer),'Unexpected research payer');
  const state=await networkStatus();
  assert(BigInt(state.balanceWei)>0n,'Dedicated research payer is awaiting test ETH');
  const planPath=join(dir,'intent.json');
  const secret=await saveOnce(join(dir,'controller.json'),{seed:'0x'+randomBytes(32).toString('hex')});
  assert(/^0x[a-f0-9]{64}$/.test(secret.seed),'Invalid controller key file');
  const prior=await readJSON(planPath);
  if(!prior)assert(state.minedNonce===0&&state.pendingNonce===0,'Payer has prior transactions without a matching journal');
  // Only the authorization time comes from a prior intent. Regenerate all calldata independently.
  const initialTime=prior?prior.validAfter+60:state.timestamp;
  const prepared=prepareRecurring({artifact,sender:payer,nonce:0,timestamp:initialTime,seed:secret.seed});
  const plan=await saveOnce(planPath,prepared);
  const check=prepareRecurring({artifact,sender:payer,nonce:0,timestamp:plan.validAfter+60,seed:secret.seed});
  assert.deepEqual(plan,check,'Existing public intent does not match the protected controller and commission');
  const {hashes,feeWei}=await executePlan({rpc,wallet,dir,plan,expectedRuntime:runtime,
    onReceipt:row=>console.log(JSON.stringify(row))});
  const receipt=await checkRecurringReceipts({rpc,plan,hashes});
  await saveOnce(join(dir,'verified.json'),{...receipt,payer,totalFeeWei:feeWei,publicRPC:endpoint});
  console.log(JSON.stringify({status:'verified',payer,address,transactions:hashes.length,totalFeeWei:feeWei,gas:receipt.gas}));
} else {
  throw Error('Usage: node run.mjs status | node run.mjs run PRIVATE_PAYER_FILE PRIVATE_JOURNAL_DIRECTORY');
}
