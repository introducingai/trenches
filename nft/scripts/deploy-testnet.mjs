import {Contract, JsonRpcProvider, NonceManager, Wallet} from 'ethers';
import {compile} from './compile.mjs';
import {registry,registryCode} from './registry.mjs';
import {deployArguments,factory,printAction,paperTrials,types} from './specimen.mjs';

const rpc=new JsonRpcProvider(process.env.TRENCH_TEST_RPC??'https://rpc.testnet.chain.robinhood.com',undefined,{batchMaxCount:1});
if((await rpc.getNetwork()).chainId!==46630n)throw Error('Select Robinhood testnet 46630.');
if((await rpc.getCode(registry)).toLowerCase()!==registryCode)throw Error('Canonical ERC-6551 registry absent or different on this RPC. Deployment stopped before signing.');
if(!process.env.TRENCH_TEST_SIGNER)throw Error('Set TRENCH_TEST_SIGNER to a funded test-only signer.');
const compiled=compile(), holder=new Wallet(process.env.TRENCH_TEST_SIGNER,rpc);
const sender=new NonceManager(holder);
const maker=process.env.TRENCH_TEST_MAKER ? new Wallet(process.env.TRENCH_TEST_MAKER) : holder;
let pair;
if(process.env.TRENCH_TEST_PAIR){
  pair=new Contract(process.env.TRENCH_TEST_PAIR,compiled.TrenchPair.abi,sender);
}else{
  pair=await factory(compiled,sender).deploy(...deployArguments());
  console.log('Deployment sent',pair.deploymentTransaction().hash,'pair',await pair.getAddress());
  await pair.waitForDeployment();
}
console.log('Pair',await pair.getAddress(),'desk',await pair.desk());
if(await pair.birth()==='0x'+'0'.repeat(64))await (await pair.openCut()).wait();
for(const trial of paperTrials){
  if(await pair.stateCount(1)>BigInt(trial.fieldRound))continue;
  const {a,domain}=await printAction(pair,maker.address,trial,(await rpc.getBlock('latest')).timestamp);
  const ownerSig=await holder.signTypedData(domain,types,a);
  const makerSig=maker.address===holder.address?'0x':await maker.signTypedData(domain,types,a);
  const receipt=await (await pair.hang(a,ownerSig,makerSig)).wait();
  console.log('Wall',trial.fieldRound,receipt.hash);
}
console.log('Public-testnet states',String(await pair.stateCount(1)),'at https://explorer.testnet.chain.robinhood.com/address/'+await pair.getAddress());
