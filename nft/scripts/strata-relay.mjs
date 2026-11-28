import {readFileSync} from 'node:fs';
import {Contract,JsonRpcProvider,TypedDataEncoder,Wallet,getAddress,id} from 'ethers';
import {prepareStrataWinner,prepareTextWinner,sponsorshipVerifier,strataTypes,textWinnerTypes} from './settled-winner.mjs';

const [mode,round,proofFile]=process.argv.slice(2);
if(!['prepare','witness','simulate','submit'].includes(mode)||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(round??''))
  throw Error('Use prepare|witness|simulate|submit ROUND_UUID [approvals.json]');
const rpc=new JsonRpcProvider(process.env.RPC_URL??'https://rpc.testnet.chain.robinhood.com');
if((await rpc.getNetwork()).chainId!==46630n)throw Error('Robinhood testnet 46630 required');
const tuple='(uint64 fieldRound,uint32 hostEdition,uint32 originEdition,uint8 role,uint8 makerKind,address maker,bytes16 roundId,bytes32 briefHash,bytes32 receiptHash,bytes32 recipeHash,bytes32 sponsorHash,uint64 epoch,uint256 nonce,bytes32 previous)';
const pair=new Contract(getAddress(process.env.STRATA_PAIR),[
  'function checkpointContext() view returns(uint64,uint256,bytes32)','function council() view returns(address)',
  'function checkpoint('+tuple+' winner,bytes recipe,(address signer,bytes signature)[] approvals,bytes makerSig)',
  'function supportsInterface(bytes4) view returns(bool)',
  'function checkpointText('+tuple+' winner,bytes recipe,(bytes brief,bytes rule) text,(address signer,bytes signature)[] approvals,bytes makerSig)',
],rpc);
const endpoint=new URL('/api/press/results/'+round,process.env.TRENCH_FIELD_ORIGIN??'https://the-trenches-field-rehearsal.z3c4.chatgpt.site');
if(endpoint.protocol!=='https:')throw Error('Select the HTTPS origin of the trusted field');
const response=await fetch(endpoint,{redirect:'error'});
if(!response.ok)throw Error('No settled result at '+endpoint.href);
const envelope=await response.json();
if(envelope.record?.id!==round)throw Error('Field returned a different round');
let checkSponsor;
if(envelope.record.sponsorship){
  if(!process.env.SUPPLY_RPC_URL||!process.env.SUPPLY_CHAIN_ID||!process.env.SUPPLY_STUDY_ADDRESS||!process.env.SUPPLY_CODE_HASH)
    throw Error('Sponsored receipts require independent Supply RPC and deployment pins');
  checkSponsor=sponsorshipVerifier(new JsonRpcProvider(process.env.SUPPLY_RPC_URL),{
    chainId:process.env.SUPPLY_CHAIN_ID,contract:getAddress(process.env.SUPPLY_STUDY_ADDRESS),codeHash:process.env.SUPPLY_CODE_HASH,
    confirmations:Number(process.env.SUPPLY_CONFIRMATIONS??2),
  },envelope);
}
const textPair=await pair.supportsInterface(id('instructionsOf(uint256,uint256)').slice(0,10));
const prepare=textPair?prepareTextWinner:prepareStrataWinner;
const {winner,recipe,brief,rule,ruleHash,domain}=await prepare(pair,envelope,checkSponsor);
const types=textPair?textWinnerTypes:strataTypes;
const message=textPair?{result:winner,ruleHash}:winner;
const digest=TypedDataEncoder.hash(domain,types,message);
const serialize=v=>JSON.stringify(v,(_,x)=>typeof x==='bigint'?x.toString():x,2);
if(mode==='prepare'){
  const prepared=textPair?{domain,types,message,recipe,brief,rule,briefText:envelope.record.brief,ruleText:envelope.record.rule,digest}:
    {domain,types,winner,recipe,digest};
  console.log(serialize(prepared));
}else if(mode==='witness'){
  const wallet=new Wallet(process.env.FIELD_WITNESS_KEY);
  const council=new Contract(await pair.council(),['function isWitness(address) view returns(bool)'],rpc);
  if(!await council.isWitness(wallet.address))throw Error('Signing address is outside the active witness set');
  console.log(serialize({signer:wallet.address,signature:await wallet.signTypedData(domain,types,message),digest}));
}else{
  const approvals=JSON.parse(readFileSync(proofFile,'utf8')).map(a=>{
    if(a.digest!==digest)throw Error('Approval is for a different state or result');
    return {signer:getAddress(a.signer),signature:a.signature};
  }).sort((a,b)=>a.signer.toLowerCase().localeCompare(b.signer.toLowerCase()));
  const caller=mode==='submit'?new Wallet(process.env.TRENCH_RUNNER_KEY,rpc):null;
  const address=mode==='submit'?caller.address:getAddress(process.env.TRENCH_RUNNER_ADDRESS);
  const method=textPair?'checkpointText':'checkpoint';
  const args=textPair?[winner,recipe,{brief,rule},approvals,'0x']:[winner,recipe,approvals,'0x'];
  await pair[method].staticCall(...args,{from:address});
  if(mode==='submit'){
    const tx=await pair.connect(caller)[method](...args);
    console.log('Submitted',tx.hash);await tx.wait();
  }else console.log('Simulation passed',digest);
}
