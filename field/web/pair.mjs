import {encodeHang,decodeString} from './pair-codec.mjs';
const $=id=>document.getElementById(id);
const fetchJSON=async url=>{const r=await fetch(url);if(!r.ok)throw Error('Could not load '+url);return r.json();};
const uri=m=>'data:application/json;charset=utf-8,'+encodeURIComponent(JSON.stringify(m,null,2));
function describe(list,rows){
  list.replaceChildren(...rows.flatMap(([label,value])=>{
    const dt=document.createElement('dt'),dd=document.createElement('dd');
    dt.textContent=label;dd.textContent=value;return [dt,dd];
  }));
}
async function replay(){
  const proof=await fetchJSON('/pair-proof.json');
  const buttons=[...document.querySelectorAll('[data-state]')];
  const captions=[
    'The collector opens the cut. Billposter is already seated at the trench’s account.',
    'Billposter pastes a notice on the wall. The first collector authorizes the print and its maker signs the credit.',
    'The new collector authorizes a second print. The same resident stays in the trench. Return to the first print to inspect its original credit.'
  ];
  function select(i){
    const s=proof.states[i],credit=s.credit;
    $('art').src=s.metadata.image;$('title').textContent=s.label;$('caption').textContent=captions[i];
    for(const b of buttons)b.setAttribute('aria-pressed',String(Number(b.dataset.state)===i));
    const who=a=>a===proof.firstOwner?'First collector':a===proof.nextOwner?'Second collector':'Printmaker';
    describe($('credit'),[['Trench holder',i===2?'Second collector':'First collector'],['Resident custody','Billposter · trench account'],...(credit?[['Authorizing owner',who(credit.authorizedBy)],['Maker',who(credit.maker)+' · field round '+credit.fieldRound]]:[])]);
    describe($('hashes'),[['Artwork · SHA-256',s.renderSha256],['State commitment',credit?.commitment??proof.birth],['Resident account',proof.desk],...(credit?[['Maker address',credit.maker],['Authorizing address',credit.authorizedBy]]:[])]);
    $('download').href=uri(s.metadata);
  }
  for(const b of buttons)b.addEventListener('click',()=>select(Number(b.dataset.state)));
  select(0);
}
replay().catch(e=>$('caption').textContent=e.message);

const explorer='https://explorer.testnet.chain.robinhood.com/address/';
let provider,account,kit,record,key,next,busy=false;
const request=(method,params=[])=>provider.request({method,params});
const save=()=>localStorage.setItem(key,JSON.stringify(record));
const call=(data)=>request('eth_call',[{to:record.pair,data},'latest']);
const wallets=()=>globalThis.ethereum?.providers?.find(p=>p.isRabby)??globalThis.ethereum;
const stage=(text,mode)=>{next=mode;$('act').textContent=text;$('act').hidden=!mode;};
const note=text=>$('status').textContent=text;
const guard=async()=>{
  if(BigInt(await request('eth_chainId'))!==46630n)throw Error('Select Robinhood Chain Testnet (46630) in your wallet.');
  const [current]=await request('eth_accounts');if(current?.toLowerCase()!==account.toLowerCase())throw Error('The selected wallet changed. Connect again.');
};
async function refresh(){
  stage('',null);$('retry').hidden=false;$('explorer').hidden=true;$('live-record').hidden=true;
  await guard();
  if(record.pending){
    const receipt=await request('eth_getTransactionReceipt',[record.pending.hash]);
    if(!receipt){note('Transaction pending. Refresh its receipt to continue. '+record.pending.hash);return;}
    if(BigInt(receipt.status)===0n){record.pending=null;save();note('The test transaction reverted. Refresh to retry.');return;}
    if(record.pending.deploy)record.pair=receipt.contractAddress;
    record.pending=null;save();
  }
  if(!record.pair){
    const code=await request('eth_getCode',[kit.registry,'latest']);
    if(code.toLowerCase()!==kit.registryCode){note('This RPC did not return the canonical ERC-6551 registry code. A pair cannot be deployed through this RPC yet.');return;}
    note('Ready on Robinhood testnet. Deployment and opening are separate wallet confirmations.');stage('Deploy test pair','deploy');return;
  }
  $('explorer').href=explorer+record.pair;$('explorer').hidden=false;
  if(BigInt(await call(kit.birthSelector))===0n){note('Deployed. Open the cut to mint both NFTs.');stage('Mint the pair','mint');return;}
  const count=Number(BigInt(await call(kit.stateSelector)));
  const metadata=decodeString(await call(kit.tokenURI));
  if(metadata.startsWith('data:application/json;base64,')){$('live-record').href=metadata;$('live-record').hidden=false;}
  const owns=(await call(kit.ownerSelector)).slice(-40).toLowerCase()===account.slice(2).toLowerCase();
  if(count>=3||!owns){note(count+' onchain wall states. '+(owns?'Both rehearsal prints have settled.':'The current trench holder controls future prints.'));return;}
  note('Pair minted. '+count+' wall state'+(count===1?'':'s')+'. Sign the next print as both maker and owner, then confirm its test transaction.');
  stage('Hang “'+kit.trials[count-1].caption+'”','print');
}
async function run(fn){
  if(busy)return;
  busy=true;for(const el of [$('connect'),$('act'),$('retry')])el.disabled=true;
  try{await fn();}catch(e){note(e.code===4001?'Wallet request cancelled.':e.shortMessage??e.message??'Wallet unavailable.');}
  finally{busy=false;for(const el of [$('connect'),$('act'),$('retry')])el.disabled=false;}
}
$('connect').onclick=()=>run(async()=>{
  provider=wallets();if(!provider)throw Error('Open this page in a browser with an EVM wallet to use the testnet.');
  kit??=await fetchJSON('/pair-deploy.json');
  [account]=await request('eth_requestAccounts');if(!account)throw Error('No wallet account selected.');
  if(BigInt(await request('eth_chainId'))!==46630n){
    try{await request('wallet_switchEthereumChain',[{chainId:'0xb626'}]);}
    catch(e){if(e.code!==4902)throw e;await request('wallet_addEthereumChain',[{chainId:'0xb626',chainName:'Robinhood Chain Testnet',nativeCurrency:{name:'Test ETH',symbol:'ETH',decimals:18},rpcUrls:['https://rpc.testnet.chain.robinhood.com'],blockExplorerUrls:['https://explorer.testnet.chain.robinhood.com']}]);}
  }
  key='trenches/pair-proof/v1/46630/'+account.toLowerCase();
  record=JSON.parse(localStorage.getItem(key)??'{}');await refresh();
});
$('retry').onclick=()=>run(refresh);
$('act').onclick=()=>run(async()=>{
  await guard();const selected=next;await refresh();if(!selected||selected!==next)return;
  let data,to;
  if(selected==='deploy')data=kit.deployData;
  else if(selected==='mint'){to=record.pair;data=kit.openCut;}
  else{
    to=record.pair;
    const [head,nonce,cnt,block]=await Promise.all([call(kit.headSelector),call(kit.nonceSelector),call(kit.stateSelector),request('eth_getBlockByNumber',['latest',false])]);
    const trial=kit.trials[Number(BigInt(cnt))-1];if(!trial)return refresh();
    const a={tokenId:1,policyVersion:1,previous:head,nonce:BigInt(nonce).toString(),deadline:Number(BigInt(block.timestamp))+3600,maker:account,fieldRound:trial.fieldRound,gesture:trial.gesture,ink:trial.ink,evidence:trial.evidence};
    const domain={name:'CSC Trench Wall',version:'1',chainId:46630,verifyingContract:to};
    const typed={domain,primaryType:'Hang',types:{EIP712Domain:[{name:'name',type:'string'},{name:'version',type:'string'},{name:'chainId',type:'uint256'},{name:'verifyingContract',type:'address'}],Hang:kit.types},message:a};
    const sig=await request('eth_signTypedData_v4',[account,JSON.stringify(typed)]);data=encodeHang(kit.hangSelector,a,sig);
  }
  await guard();const tx={from:account,data,...(to?{to}:{})};
  await request('eth_estimateGas',[tx]);
  const hash=await request('eth_sendTransaction',[{...tx,chainId:'0xb626'}]);
  record.pending={hash,deploy:selected==='deploy'};save();await refresh();
});
