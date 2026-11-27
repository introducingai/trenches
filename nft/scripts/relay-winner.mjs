import {Contract,JsonRpcProvider,Wallet} from 'ethers';
import {signWinner} from './settled-winner.mjs';

const archive='https://the-trenches-field-rehearsal.z3c4.chatgpt.site/api/press/results/';
const id=process.argv[2];
if(!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id??''))throw Error('Pass the UUID of a settled original press round');
const result=await fetch(archive+id,{redirect:'error'});
if(!result.ok)throw Error('The field archive has no settled round at that address');
const envelope=await result.json();
if(envelope.record?.id!==id)throw Error('Archive ID mismatch');
const rpc=new JsonRpcProvider(process.env.RPC_URL);
if((await rpc.getNetwork()).chainId!==46630n)throw Error('Select Robinhood testnet');
const runner=new Wallet(process.env.RUNNER_KEY,rpc);
const pair=new Contract(process.env.PRESS_PAIR,[
  'function fieldAttester() view returns(address)',
  'function checkpoint((uint64 fieldRound,uint32 hostEdition,uint32 originEdition,uint8 role,bytes32 receiptHash,bytes32 recipeHash),bytes,bytes)'
],runner);
const {winner,recipe,signature}=await signWinner(pair,envelope,new Wallet(process.env.FIELD_ATTESTER_KEY));
await pair.checkpoint.staticCall(winner,recipe,signature);
if(process.argv.includes('--broadcast')){
  const receipt=await (await pair.checkpoint(winner,recipe,signature)).wait();
  console.log('Checkpoint confirmed',receipt.hash);
}else console.log('Checkpoint simulation passed',id,winner.recipeHash);
