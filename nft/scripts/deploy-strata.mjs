import {ContractFactory,JsonRpcProvider,NonceManager,Wallet,getAddress} from 'ethers';
import {compile} from './compile.mjs';
import {verifyTarget} from './audit-target.mjs';
import {deployArguments} from './specimen.mjs';
import {registry,registryCode} from './registry.mjs';

const flags=process.argv.slice(2);
if(flags.some(flag=>!['--broadcast','--legacy-v2'].includes(flag)))throw Error('Unknown deployment option');
if(!flags.includes('--broadcast'))throw Error('Add --broadcast to deploy a free Robinhood testnet specimen');
const members=(process.env.STRATA_WITNESSES??'').split(',').filter(Boolean).map(s=>getAddress(s.trim()))
  .sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase()));
const threshold=Number(process.env.STRATA_THRESHOLD??2);
if(!Number.isInteger(threshold)||threshold<2||threshold>members.length||members.length>8||new Set(members).size!==members.length)
  throw Error('Specify two to eight distinct witness addresses and a threshold of at least two');
const rpc=new JsonRpcProvider(process.env.RPC_URL??'https://rpc.testnet.chain.robinhood.com');
if((await rpc.getNetwork()).chainId!==46630n)throw Error('Robinhood testnet 46630 required');
if((await rpc.getCode(registry)).toLowerCase()!==registryCode)throw Error('Canonical ERC-6551 registry unavailable');
const legacy=flags.includes('--legacy-v2');
const signer=new NonceManager(new Wallet(process.env.TRENCH_TEST_SIGNER,rpc));
const artifacts=legacy?compile():verifyTarget().artifacts;
async function deploy(name,args=[]){
  const artifact=artifacts[name],factory=new ContractFactory(artifact.abi,artifact.evm.bytecode.object,signer);
  const {data}=await factory.getDeployTransaction(...args);
  if((data.length-2)/2>49152||artifact.evm.deployedBytecode.object.length/2>24576)throw Error(name+' exceeds EVM size limits');
  const contract=await factory.deploy(...args);
  console.log(name,await contract.getAddress(),'deployment',contract.deploymentTransaction().hash);
  return contract.waitForDeployment();
}
const council=await deploy('FieldWitnesses',[members,threshold]);
const press=await deploy('RecipePressV2');
const pair=await deploy(legacy?'StrataPair':'StrataTextPair',[...deployArguments(),await press.getAddress(),await council.getAddress()]);
const tx=await pair.openCut();
await tx.wait();
console.log('Free test specimen',await pair.getAddress(),'opening',tx.hash,'owner',await pair.ownerOf(1),'paired resident',await pair.resident());
