import {
  Interface, decodeBase64, getAddress, getBytes, getCreateAddress, hexlify,
  isHexString, keccak256, sha256, toQuantity, toUtf8Bytes, ZeroAddress
} from 'ethers';

const CHAIN = 46630;
const SCHEMA = 'trenches/gen0-wallet-checkpoint/1';
const token = new Interface([
  'function ownerOf(uint256) view returns (address)',
  'function tokenURI(uint256) view returns (string)',
  'function locked(uint256) view returns (bool)',
  'function trench() view returns (address)',
  'function pairArt() view returns (uint16,uint16,uint8,uint8,bytes32,bytes32)',
  'error ERC721NonexistentToken(uint256)'
]);
const deskAbi = new Interface([
  'function owner() view returns (address)',
  'function token() view returns (uint256,address,uint256)'
]);
const notMinted = token.encodeErrorResult('ERC721NonexistentToken',[1]);
const address = value => getAddress(value);
const number = value => Number(BigInt(value));

function requireValue(value, message) {
  if (!value) throw new Error(message);
}

function normalizeRuntime(code, references) {
  const bytes = getBytes(code.startsWith('0x') ? code : '0x'+code).slice();
  for (const positions of Object.values(references)) {
    for (const {start,length} of positions) {
      requireValue(start >= 0 && start+length <= bytes.length,'Invalid deployed runtime size.');
      bytes.fill(0,start,start+length);
    }
  }
  return keccak256(bytes);
}

function transactionMatches(tx, state, request) {
  return tx && address(tx.from) === state.issuer &&
    number(tx.nonce) === request.nonce && BigInt(tx.value) === 0n &&
    (tx.to === null ? request.to === null : address(tx.to) === request.to) &&
    keccak256(tx.input ?? tx.data) === request.dataHash;
}

export function createCanaryController({wallet,manifest,storage}) {
  requireValue(manifest.chainId === CHAIN && manifest.pageSize === 16000 &&
    manifest.records.length === 2,'Unexpected testnet canary package.');
  const iface = new Interface(manifest.abi);
  const records = manifest.records.map(row => {
    const bytes = toUtf8Bytes(row.metadata);
    requireValue(bytes.length === row.size && sha256(bytes) === row.metadataHash,'Artwork package digest mismatch.');
    return {...row,bytes};
  });
  const creationHash = keccak256(manifest.deployData);
  const runtimeHash = normalizeRuntime(manifest.runtimeCode.object,manifest.runtimeCode.immutableReferences);
  const actions = [{id:'deploy',label:'Deploy pair contracts',data:manifest.deployData}];
  records.forEach((record,cabinet) => {
    for (let offset=0,index=0; offset<record.size; offset+=manifest.pageSize,index++) {
      const chunk = record.bytes.subarray(offset,offset+manifest.pageSize);
      actions.push({
        id:'page-'+cabinet+'-'+index,cabinet,page:index,chunk,
        label:'Store '+record.kind+' artwork · page '+(index+1)+' of '+Math.ceil(record.size/manifest.pageSize),
        data:iface.encodeFunctionData('append',[cabinet,index,chunk])
      });
    }
  });
  actions.push({id:'mint',label:'Mint the paired NFTs',data:iface.encodeFunctionData('mint')},
    {id:'transfer',label:'Transfer the Trench to the test recipient'});
  const total = actions.length;
  const pages = actions.filter(action=>action.chunk);
  const byId = new Map(actions.map(action=>[action.id,action]));
  let issuer, key, pageCache, historyAnchor, queue = Promise.resolve();
  const historyCache = new Map();
  const rpc = (method,params=[]) => wallet.request({method,params});
  const read = () => JSON.parse(storage.getItem(key) || 'null');
  const save = state => storage.setItem(key,JSON.stringify(state));
  const expectedAddress = state => getCreateAddress({from:state.issuer,nonce:state.startNonce});
  const dataFor = (action,state) => action.id==='transfer' ?
    iface.encodeFunctionData('transferFrom',[state.issuer,state.recipient,1]) : action.data;
  const toFor = (action,state) => action.id==='deploy' ? null : state.address;
  async function network() {
    const [chain,accounts] = await Promise.all([rpc('eth_chainId'),rpc('eth_accounts')]);
    requireValue(number(chain)===CHAIN,'Switch your wallet to Robinhood Chain testnet (46630).');
    requireValue(accounts[0],'Connect the test issuer in your wallet.');
    const account=address(accounts[0]);
    requireValue(!issuer || account===issuer,'The selected wallet account changed. Reconnect the original issuer.');
    issuer=account;
    key='trenches:gen0-wallet:'+CHAIN+':'+creationHash+':'+account;
  }
  const call = async (contract,to,name,args,block) => {
    const result=await rpc('eth_call',[{to,data:contract.encodeFunctionData(name,args)},block]);
    return contract.decodeFunctionResult(name,result);
  };
  const one = async (...args) => (await call(...args))[0];
  function validate(state) {
    requireValue(state?.schema===SCHEMA && state.chainId===CHAIN && state.creationHash===creationHash &&
      state.issuer===issuer && Number.isSafeInteger(state.startNonce) && state.startNonce>=0 &&
      address(state.recipient)===state.recipient && state.recipient!==issuer && state.recipient!==ZeroAddress &&
      state.address===expectedAddress(state) && state.address!==state.recipient,'Checkpoint identity does not match this wallet and release.');
    requireValue(Array.isArray(state.transactions) && state.transactions.length<=total*2 && state.transactions.every(t=>byId.has(t.id)&&isHexString(t.hash,32)),
      'Invalid checkpoint transaction history.');
    if (state.pending) {
      const p=state.pending, action=byId.get(p.id);
      requireValue(action && Number.isSafeInteger(p.nonce) && p.nonce>=state.startNonce &&
        Number.isSafeInteger(p.block) && p.block>=0 && (!p.hash || isHexString(p.hash,32)) &&
        p.to===toFor(action,state) && p.dataHash===keccak256(dataFor(action,state)),'Invalid pending wallet request.');
    }
    return state;
  }
  function view(state,phase,confirmed,extra={}) {
    return {phase,chainId:CHAIN,issuer,recipient:state?.recipient??null,address:state?.address??null,
      step:null,confirmed,total,transactions:state?.transactions??[],...extra};
  }
  function remember(state,entry) {
    // Keep the most recent success and unsuccessful submission for each
    // step. The checkpoint stays small even across repeated wallet retries.
    state.transactions=state.transactions.filter(t=>t.hash!==entry.hash &&
      (t.id!==entry.id || (t.outcome==='confirmed')!==(entry.outcome==='confirmed')));
    state.transactions.push(entry);
  }
  async function canonicalTransaction(hash,block) {
    const [tx,receipt]=await Promise.all([rpc('eth_getTransactionByHash',[hash]),rpc('eth_getTransactionReceipt',[hash])]);
    if(!tx || !receipt || !tx.blockHash || tx.hash!==hash || receipt.transactionHash!==hash ||
       tx.blockHash!==receipt.blockHash || tx.blockNumber!==receipt.blockNumber ||
       number(receipt.blockNumber)>number(block.number))return {tx};
    const canonical=block.number===receipt.blockNumber?block:await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);
    return canonical?.hash===receipt.blockHash?{tx,receipt}:{tx};
  }
  async function canonicalHistory(state,block) {
    if(!state.transactions.length)return;
    if(historyAnchor && block.hash!==historyAnchor.hash) {
      const canonical=number(block.number)>=number(historyAnchor.number) &&
        await rpc('eth_getBlockByNumber',[historyAnchor.number,false]);
      if(canonical?.hash!==historyAnchor.hash)historyCache.clear();
    }
    const entries=await Promise.all(state.transactions.map(async t=>{
      const cached=historyCache.get(t.hash);
      if(cached?.id===t.id)return cached;
      const {tx,receipt}=await canonicalTransaction(t.hash,block);
      if(!receipt || address(tx.from)!==issuer || number(tx.nonce)<state.startNonce)return null;
      const action=byId.get(t.id),nonce=number(tx.nonce);
      if(action.id==='deploy' && nonce!==state.startNonce)return null;
      const match=transactionMatches(tx,state,{nonce,to:toFor(action,state),dataHash:keccak256(dataFor(action,state))});
      // A replacement with unrelated calldata proves the nonce was spent,
      // but cannot independently prove this NFT action. Exclude it here.
      if(!match)return null;
      const entry={id:t.id,hash:tx.hash,outcome:number(receipt.status)===1?'confirmed':'reverted',
        nonce,blockNumber:number(receipt.blockNumber),blockHash:receipt.blockHash};
      historyCache.set(t.hash,entry);return entry;
    }));
    const previous=JSON.stringify(state.transactions);
    state.transactions=[];
    for(const entry of entries.filter(Boolean))remember(state,entry);
    if(JSON.stringify(state.transactions)!==previous)save(state);
    historyAnchor={number:block.number,hash:block.hash};
  }
  async function resolvePending(state,block,suppliedHash) {
    const p=state.pending;
    if(!p) return;
    const hash=suppliedHash||p.hash;
    let located=false;
    if(hash){
      requireValue(isHexString(hash,32),'Enter a full transaction hash.');
      const {tx,receipt}=await canonicalTransaction(hash,block);
      if(tx && (address(tx.from)!==issuer || number(tx.nonce)!==p.nonce)){
        requireValue(!suppliedHash,'Transaction does not match the pending issuer and nonce.');
        return view(state,'pending',actions.findIndex(a=>a.id===p.id),{pendingStep:p.id,
          message:'Saved hash does not match the issuer and nonce. Enter the transaction hash from wallet activity.'});
      }
      if(suppliedHash)requireValue(tx,'The wallet RPC does not yet recognize this hash.');
      located=Boolean(tx);
      if(receipt){
        const matches=transactionMatches(tx,state,p);
        if(matches)remember(state,{id:p.id,hash,outcome:number(receipt.status)===1?'confirmed':'reverted',
          nonce:p.nonce,blockNumber:number(receipt.blockNumber),blockHash:receipt.blockHash});
        // A mined replacement with other calldata also definitively spent
        // this issuer nonce. Re-read actual NFT state to find the next step.
        state.pending=null;save(state);
        return;
      }
      if(suppliedHash && tx){
        requireValue(transactionMatches(tx,state,p),'Pending replacement has different transaction data. Wait for it to be mined.');
        p.hash=hash;save(state);
      }
    }
    const [latest,next]=await Promise.all(['latest','pending'].map(tag=>rpc('eth_getTransactionCount',[issuer,tag]).then(number)));
    const message=latest>p.nonce?'The nonce was mined. Enter the confirmed replacement hash to reconcile this request.':
      'Awaiting wallet submission or chain confirmation. Refresh to check this request.';
    const gracePassed=Number.isFinite(p.startedAt) && Date.now()-p.startedAt>=120000;
    const canRelease=(!p.hash || (!located && gracePassed)) && latest===p.nonce && next===latest;
    return view(state,'pending',actions.findIndex(a=>a.id===p.id),{txHash:p.hash??null,message,canRelease,pendingStep:p.id});
  }
  async function verifyPages(state,counts,block) {
    // Data-page code is immutable. Reuse verified pages only while the
    // former observation is still part of this canonical chain.
    if (pageCache && pageCache.address===state.address) {
      const anchor=await rpc('eth_getBlockByNumber',[pageCache.number,false]);
      if(anchor?.hash!==pageCache.hash || number(pageCache.number)>number(block.number))pageCache=null;
    } else pageCache=null;
    const cached=pageCache?.counts??[0,0];
    const fresh=pages.filter(p=>p.page<counts[p.cabinet] && p.page>=cached[p.cabinet]);
    await Promise.all(fresh.map(async p=>{
      const at=await one(iface,state.address,'pages',[p.cabinet,p.page],block.number);
      const code=await rpc('eth_getCode',[at,block.number]);
      requireValue(code.toLowerCase()==='0x00'+hexlify(p.chunk).slice(2),'Stored '+p.id+' differs from the packaged artwork.');
    }));
    pageCache={address:state.address,number:block.number,hash:block.hash,counts};
  }
  async function checkCustody(state,owner,block,art) {
    const [resident,desk]=await Promise.all(['resident','desk'].map(name=>one(iface,state.address,name,[],block.number)));
    const [parent,seated,locked,controller,binding,peer,uris]=await Promise.all([
      one(token,resident,'trench',[],block.number),one(token,resident,'ownerOf',[1],block.number),
      one(token,resident,'locked',[1],block.number),one(deskAbi,desk,'owner',[],block.number),
      call(deskAbi,desk,'token',[],block.number),call(token,resident,'pairArt',[],block.number),
      Promise.all([state.address,resident].map(addr=>one(token,addr,'tokenURI',[1],block.number)))
    ]);
    requireValue(parent===state.address && seated===desk && locked && controller===owner &&
      binding[0]===BigInt(CHAIN) && binding[1]===state.address && binding[2]===1n &&
      art.every((v,i)=>v===peer[i]),'The NFT links or custody proof do not match.');
    const prefix='data:application/json;base64,';
    const verified=uris.map((uri,i)=>{
      requireValue(uri.startsWith(prefix) && sha256(decodeBase64(uri.slice(prefix.length)))===records[i].metadataHash,
        'NFT metadata does not reproduce the packaged artwork.');
      return {kind:records[i].kind,design:records[i].design,name:records[i].name,artworkVersion:records[i].artworkVersion,metadataHash:records[i].metadataHash};
    });
    return {chainId:CHAIN,block:number(block.number),blockHash:block.hash,tokenId:1,trench:state.address,resident,desk,controller,locked,records:verified};
  }
  async function progress(state,block) {
    const [registryCode,code,recipientCode,issuerCode] = await Promise.all([manifest.registry,state.address,state.recipient,issuer].map(a=>rpc('eth_getCode',[a,block.number])));
    requireValue(keccak256(registryCode)===manifest.registryCodeHash,'The canonical ERC-6551 registry failed verification.');
    requireValue(recipientCode==='0x' && issuerCode==='0x','Both participants must be code-free test wallet addresses.');
    if(code==='0x')return {index:0};
    requireValue(normalizeRuntime(code,manifest.runtimeCode.immutableReferences)===runtimeHash,'The deployed contract differs from the packaged build.');
    const [creator,art,trenchCount,residentCount]=await Promise.all([
      one(iface,state.address,'issuer',[],block.number),call(iface,state.address,'pairArt',[],block.number),
      ...[0,1].map(c=>one(iface,state.address,'pageCount',[c],block.number))
    ]);
    requireValue(creator===issuer && records.every((r,i)=>art[i]===BigInt(r.design) &&
      art[2+i]===BigInt(r.artworkVersion) && art[4+i]===r.metadataHash),'The deployed issuer or artwork identity differs from this checkpoint.');
    const counts=[Number(trenchCount),Number(residentCount)],max=records.map(r=>Math.ceil(r.size/manifest.pageSize));
    requireValue(counts.every((count,i)=>count<=max[i]) && (counts[1]===0 || counts[0]===max[0]),'Unexpected uploaded page sequence.');
    await verifyPages(state,counts,block);
    const index=1+counts[0]+counts[1];
    if(index<=pages.length)return {index};
    let owner;
    try{owner=await one(iface,state.address,'ownerOf',[1],block.number);}
    catch(e){
      const data=e.data?.data??e.data??e.info?.error?.data;
      if(data===notMinted || data?.result===notMinted || data?.originalError?.data===notMinted)return {index};
      throw e;
    }
    requireValue(owner===issuer || owner===state.recipient,'The Trench has an unexpected owner.');
    const proof=await checkCustody(state,owner,block,art);
    return {index:owner===issuer?total-1:total,proof};
  }
  async function snapshot() {
    const raw=read();
    if(!raw)return {status:view(null,'missing',0)};
    const state=validate(raw);
    const block=await rpc('eth_getBlockByNumber',['latest',false]);
    await canonicalHistory(state,block);
    if(state.pending){
      const waiting=await resolvePending(state,block);
      if(waiting)return {status:waiting};
    }
    const {index,proof}=await progress(state,block);
    if(index===total)return {status:view(state,'complete',total,{proof})};
    const action=actions[index];
    const [gasPrice,balance,latest,next]=await Promise.all([
      rpc('eth_gasPrice').then(BigInt),rpc('eth_getBalance',[issuer,block.number]).then(BigInt),
      ...['latest','pending'].map(tag=>rpc('eth_getTransactionCount',[issuer,tag]).then(number))
    ]);
    if(index===0 && latest>state.startNonce)return {status:view(state,'blocked',0,{message:'The deployment nonce was consumed by another transaction. Start a new rehearsal using a fresh issuer or checkpoint.'})};
    if(latest!==next || (index===0 && next!==state.startNonce))return {status:view(state,'blocked',index,{message:'Wait for the issuer’s other pending transactions, then refresh.'})};
    const to=toFor(action,state);
    const request={from:issuer,...(to?{to}:{}),data:dataFor(action,state),value:'0x0',nonce:toQuantity(next),chainId:toQuantity(CHAIN)};
    const info={id:action.id,label:action.label,index:index+1,total};
    // Some rollup RPCs reject an estimate from an empty issuer. Keep
    // preflight useful before the operator funds this specific account.
    let estimate;
    try { estimate=BigInt(await rpc('eth_estimateGas',[request])); }
    catch(error){
      if(balance!==0n && !/insufficient funds|insufficient balance/i.test(String(error.message)))throw error;
      return {status:view(state,'blocked',index,{step:info,proof,balanceWei:balance.toString(),
        message:'The wallet RPC could not quote this step with the current balance. Fund the issuer with Robinhood test ETH, then refresh.'})};
    }
    const gas=(estimate*115n+99n)/100n;
    const fee=gas*gasPrice;
    request.gas=toQuantity(gas);request.gasPrice=toQuantity(gasPrice);
    const step={...info,gasLimit:gas.toString(),feeWei:fee.toString()};
    const status=view(state,balance<fee?'blocked':'ready',index,{step,proof,balanceWei:balance.toString(),
      ...(balance<fee?{message:'Fund the issuer with Robinhood test ETH, then refresh.'}:{})});
    return {status,state,request,block};
  }
  // Serialize account and journal transitions across tabs. A wallet confirmation
  // may stay open while the user changes accounts or refreshes another tab.
  const exclusive = fn => {
    const run=async()=>{
      await network();
      return globalThis.navigator?.locks ? navigator.locks.request(key,fn) : fn();
    };
    const task=queue.then(run);queue=task.catch(()=>{});return task;
  };
  return {
    inspect:()=>exclusive(async()=>(await snapshot()).status),
    start:recipient=>exclusive(async()=>{
      recipient=address(recipient);
      const existing=read();
      if(existing)requireValue(validate(existing).recipient===recipient,'This issuer already has a rehearsal for another recipient.');
      else {
        const latest=number(await rpc('eth_getTransactionCount',[issuer,'latest']));
        requireValue(latest===number(await rpc('eth_getTransactionCount',[issuer,'pending'])),'Confirm the issuer’s pending transactions first.');
        const state={schema:SCHEMA,chainId:CHAIN,creationHash,issuer,recipient,startNonce:latest,transactions:[],pending:null};
        state.address=expectedAddress(state);validate(state);
        requireValue(await rpc('eth_getCode',[recipient,'latest'])==='0x','Use a code-free recipient wallet.');
        save(state);
      }
      return (await snapshot()).status;
    }),
    sendNext:expectedStep=>exclusive(async()=>{
      const {status,state,request,block}=await snapshot();
      requireValue(status.phase==='ready' && status.step.id===expectedStep,'The next step changed. Refresh and review it again.');
      await network();
      const p={id:expectedStep,nonce:number(request.nonce),to:request.to??null,dataHash:keccak256(request.data),block:number(block.number),startedAt:Date.now(),hash:null};
      state.pending=p;save(state);
      try{
        const hash=await rpc('eth_sendTransaction',[request]);
        requireValue(isHexString(hash,32),'Wallet response has no transaction hash. Check wallet activity.');
        p.hash=hash;save(state);
      }catch(e){
        if(Number(e.code)===4001){state.pending=null;save(state);}
        throw e;
      }
      return (await snapshot()).status;
    }),
    recover:hash=>exclusive(async()=>{
      const state=validate(read());requireValue(state.pending,'No wallet request is awaiting reconciliation.');
      await resolvePending(state,await rpc('eth_getBlockByNumber',['latest',false]),hash);
      return (await snapshot()).status;
    }),
    releaseUnsent:()=>exclusive(async()=>{
      const state=validate(read());requireValue(state.pending,'No wallet request is awaiting reconciliation.');
      const status=await resolvePending(state,await rpc('eth_getBlockByNumber',['latest',false]));
      requireValue(status?.canRelease,'The saved nonce may be in use. Reconcile its transaction hash first.');
      state.pending=null;save(state);return (await snapshot()).status;
    }),
    exportCheckpoint:()=>{
      requireValue(key && read(),'Begin or import a rehearsal first.');
      return JSON.stringify(validate(read()),null,2);
    },
    importCheckpoint:json=>exclusive(async()=>{
      const incoming=validate(JSON.parse(json)),existing=read();
      if(existing){
        validate(existing);
        requireValue(existing.address===incoming.address && existing.recipient===incoming.recipient,'A different rehearsal already exists for this issuer.');
        // Prefer the existing local journal. Never overwrite an in-flight request
        // with an earlier backup.
      }else save(incoming);
      return (await snapshot()).status;
    })
  };
}
