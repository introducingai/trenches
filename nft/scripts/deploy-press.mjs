import {Contract,ContractFactory,JsonRpcProvider,NonceManager,Wallet,getAddress} from 'ethers';
import {compile} from './compile.mjs';
import {deployArguments} from './specimen.mjs';
import {registry,registryCode} from './registry.mjs';

const rpc=new JsonRpcProvider(process.env.RPC_URL??'https://rpc.testnet.chain.robinhood.com');
if((await rpc.getNetwork()).chainId!==46630n)throw Error('Select Robinhood testnet 46630');
if((await rpc.getCode(registry)).toLowerCase()!==registryCode)throw Error('Canonical ERC-6551 registry unavailable');
const attester=getAddress(process.env.FIELD_ATTESTER_ADDRESS),compiled=compile();
const signer=new NonceManager(new Wallet(process.env.TRENCH_TEST_SIGNER,rpc));
const deploy=async(name,args)=>{
  const factory=new ContractFactory(compiled[name].abi,compiled[name].evm.bytecode.object,signer);
  const data=(await factory.getDeployTransaction(...args)).data;
  if((data.length-2)/2>49152)throw Error(name+' exceeds init size');
  const contract=await factory.deploy(...args);console.log(name,await contract.getAddress(),'transaction',contract.deploymentTransaction().hash);
  return contract.waitForDeployment();
};
if(!process.argv.includes('--broadcast'))throw Error('Deploying a new test specimen requires --broadcast');
const press=process.env.RECIPE_PRESS?new Contract(getAddress(process.env.RECIPE_PRESS),compiled.RecipePress.abi,rpc):await deploy('RecipePress',[]);
if((await rpc.getCode(await press.getAddress())).toLowerCase()!=='0x'+compiled.RecipePress.evm.deployedBytecode.object)throw Error('Unexpected press runtime');
const pair=process.env.PRESS_PAIR?new Contract(getAddress(process.env.PRESS_PAIR),compiled.PressPair.abi,signer):await deploy('PressPair',[...deployArguments(),await press.getAddress(),attester]);
if(await pair.fieldAttester()!==attester||await pair.press()!==await press.getAddress())throw Error('Pair configuration mismatch');
if(BigInt(await pair.birth())===0n){const tx=await pair.openCut();console.log('Opening',tx.hash);await tx.wait();}
console.log('Opened specimen',await pair.getAddress(),'holder',await pair.ownerOf(1));
