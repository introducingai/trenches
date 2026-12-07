export const sender = '0x05e09b56ec91620f9bab354c573712e446f8eb11';
export const firstNonce = 31;
export const chainId = '0xb626';
export const explorer = 'https://explorer.testnet.chain.robinhood.com';
const hex = value => '0x'+BigInt(value).toString(16);
const sameAddress = (a,b) => typeof a==='string' && typeof b==='string' && a.toLowerCase()===b.toLowerCase();
const hold = message => { throw new Error(message); };
const number = x => Number(BigInt(x));

export async function checkNetwork(rpc) {
  if (BigInt(await rpc('eth_chainId',[]))!==46630n) hold('Switch the wallet to Robinhood Chain Testnet (46630).');
}
export async function connectNetwork(rpc) {
  try { await checkNetwork(rpc); return; } catch {}
  try {
    await rpc('wallet_switchEthereumChain',[{chainId}]);
  } catch (error) {
    if (error.code!==4902 && error.data?.originalError?.code!==4902) throw error;
    await rpc('wallet_addEthereumChain',[{chainId,chainName:'Robinhood Chain Testnet',nativeCurrency:{name:'Ether',symbol:'ETH',decimals:18},rpcUrls:['https://robinhood-sepolia-rpc.publicnode.com'],blockExplorerUrls:[explorer]}]);
    await rpc('wallet_switchEthereumChain',[{chainId}]);
  }
  await checkNetwork(rpc);
}
export async function activePayer(rpc,interactive=false) {
  const accounts=await rpc(interactive?'eth_requestAccounts':'eth_accounts',[]);
  if (!sameAddress(accounts[0],sender)) hold('Select the studio wallet shown above, then connect again.');
  return sender;
}
async function counts(rpc) {
  const [pending,mined]=await Promise.all(['pending','latest'].map(tag=>rpc('eth_getTransactionCount',[sender,tag])));
  return {pending:number(pending),mined:number(mined)};
}
// Pin the payer and check every CREATE address since this commission began, including other tabs/devices.
// A third-party or unrelated transaction at this account can advance the nonce without issuing a print.
export async function commissionNonce(rpc,core) {
  await checkNetwork(rpc);
  const {pending,mined}=await counts(rpc);
  if (pending!==mined) hold('The studio wallet has a pending transaction. Wait for its receipt, then preview.');
  if (mined<firstNonce) hold('The RPC is behind the studio wallet. Reconnect and retry.');
  for(let from=firstNonce;from<mined;from+=12) {
    const nonces=Array.from({length:Math.min(12,mined-from)},(_,i)=>from+i);
    const deployed=await Promise.all(nonces.map(async nonce=>{
      const address=core.addressAtNonce(sender,nonce);
      return core.isPressRuntime(await rpc('eth_getCode',[address,'latest']));
    }));
    const hit=deployed.indexOf(true);
    if (hit!==-1) return {priorNonce:nonces[hit]};
  }
  return {nonce:mined};
}
export async function transactionAtNonce(rpc,nonce) {
  // The account transaction count is monotonic; locate the block that mined this nonce.
  let lo=0,hi=number(await rpc('eth_blockNumber',[]));
  if(number(await rpc('eth_getTransactionCount',[sender,hex(hi)]))<=nonce) return null;
  while(lo<hi) {
    const mid=Math.floor((lo+hi)/2);
    const count=number(await rpc('eth_getTransactionCount',[sender,hex(mid)]));
    if(count<=nonce) lo=mid+1; else hi=mid;
  }
  const block=await rpc('eth_getBlockByNumber',[hex(lo),true]);
  return block?.transactions.find(tx=>sameAddress(tx.from,sender)&&number(tx.nonce)===nonce)?.hash??null;
}
export async function feeQuote(rpc,prepared,latest) {
  const [estimate,price,balance]=await Promise.all([
    rpc('eth_estimateGas',[prepared.transaction]),
    rpc('eth_gasPrice',[]),
    rpc('eth_getBalance',[sender,'pending'])
  ]);
  const estimated=BigInt(estimate);
  const padded=(estimated*12n+9n)/10n;
  // Keep estimate padding within the EIP-7825 envelope when the operation fits it.
  const cap=1n<<24n;
  const limit=estimated<=cap && padded>cap ? cap : padded;
  if(limit>BigInt(latest.gasLimit)) hold('The gas estimate exceeds the current block gas limit.');
  const priceWei=BigInt(price), fee=priceWei*limit;
  if(BigInt(balance)<fee) hold('The studio wallet has insufficient test ETH for this estimate.');
  return {gas:hex(limit),gasPrice:hex(priceWei),estimatedGas:BigInt(estimate).toString(),executionFeeWei:fee.toString()};
}
export async function checkBeforeSend(rpc,core,plan) {
  await activePayer(rpc);
  const commission=await commissionNonce(rpc,core);
  if(commission.nonce!==number(plan.expected.nonce)) hold('Wallet activity changed. Use Connect and preview to reconcile the transaction.');
  const block=await rpc('eth_getBlockByNumber',['latest',false]);
  if(number(block.timestamp)+60>=plan.expected.expiresAt) hold('The authorization window has nearly closed. Generate a fresh preview.');
  if(BigInt(await rpc('eth_gasPrice',[]))>BigInt(plan.fee.gasPrice)) hold('The network fee changed. Preview again before signing.');
  await checkNetwork(rpc);
}
