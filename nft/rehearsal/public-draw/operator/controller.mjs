import {AbiCoder, Interface, ZeroAddress, decodeBase64, getAddress, getBytes, getCreateAddress, hexlify, isHexString, keccak256, sha256, toQuantity, toUtf8String} from 'ethers';

const chainId = 46630;
const qty = n => toQuantity(n);
const num = n => Number(BigInt(n));
const coder = AbiCoder.defaultAbiCoder();
const nft = new Interface(['function ownerOf(uint256) view returns(address)','function locked(uint256) view returns(bool)','function tokenURI(uint256) view returns(string)','function trench() view returns(address)']);
const accountAbi = new Interface(['function owner() view returns(address)','function token() view returns(uint256,address,uint256)']);
const requireThat = (ok, reason) => { if (!ok) throw Error(reason); };
const addr = getAddress;
const normalized = value => value?.toLowerCase();
const eq = (a,b) => normalized(a)===normalized(b);
const codeHex = v => v.startsWith('0x') ? v : '0x'+v;
const rpcCall = (rpc, block) => async (abi, to, name, args = []) => {
  const bytes = await rpc('eth_call', [{to, data:abi.encodeFunctionData(name,args)},block]);
  return abi.decodeFunctionResult(name,bytes);
};

function runtimeDigest(code, immutableReferences) {
  const bytes = getBytes(codeHex(code)).slice();
  for (const refs of Object.values(immutableReferences)) for (const {start,length} of refs) {
    requireThat(start+length<=bytes.length, 'The deployment has a different contract runtime.');
    bytes.fill(0,start,start+length);
  }
  return keccak256(bytes);
}

async function head(rpc,manifest) {
  const [chain,block] = await Promise.all([rpc('eth_chainId',[]),rpc('eth_getBlockByNumber',['latest',false])]);
  requireThat(num(chain)===chainId && manifest.chainId===chainId, 'Select Robinhood testnet (46630).');
  requireThat(block && isHexString(block.hash,32), 'The RPC did not return a canonical block.');
  const code = await rpc('eth_getCode',[manifest.registry.address,block.number]);
  requireThat(eq(keccak256(code),manifest.registry.codeHash),'The canonical token-bound account registry differs on this network.');
  return block;
}

// A masked Solidity runtime alone cannot authenticate constructor immutables.
// Require the canonical creation receipt for exactly this release and constructor.
async function proveCreation(rpc, manifest, address, block, hint) {
  let txHash = hint;
  if (!txHash) {
    let low = 0, high = num(block.number);
    while (low < high) {
      const mid = Math.floor((low+high)/2);
      const code = await rpc('eth_getCode',[address,qty(mid)]);
      if (code === '0x') low = mid+1;
      else high = mid;
    }
    const birth = await rpc('eth_getBlockByNumber',[qty(low),true]);
    const candidate = birth?.transactions.find(t => t.to===null && addr(getCreateAddress({from:t.from,nonce:num(t.nonce)}))===address);
    requireThat(candidate,'The deployment transaction could not be located. Enter its transaction hash.');
    txHash = candidate.hash;
  }
  requireThat(isHexString(txHash,32),'Enter a full deployment transaction hash.');
  const [tx,receipt] = await Promise.all([rpc('eth_getTransactionByHash',[txHash]),rpc('eth_getTransactionReceipt',[txHash])]);
  requireThat(tx && receipt && eq(tx.hash,txHash) && eq(receipt.transactionHash,txHash) &&
    tx.to===null && eq(tx.input??tx.data,manifest.contract.deployData) && BigInt(tx.value)===0n &&
    addr(tx.from) !== ZeroAddress && addr(getCreateAddress({from:tx.from,nonce:num(tx.nonce)}))===address &&
    eq(receipt.contractAddress,address) && num(receipt.status)===1 && eq(receipt.blockHash,tx.blockHash) && num(receipt.blockNumber)<=num(block.number),
    'This address was not deployed with the published four-pair contract.');
  const canonical = await rpc('eth_getBlockByNumber',[receipt.blockNumber,false]);
  requireThat(eq(canonical?.hash,receipt.blockHash),'The deployment receipt is outside the current chain.');
  return {hash:tx.hash,blockNumber:receipt.blockNumber,blockHash:receipt.blockHash,issuer:addr(tx.from)};
}

export async function inspectDraw({rpc,manifest,address,deploymentHash,cache=new Map()}) {
  address=addr(address);
  const block=await head(rpc,manifest);
  const code=await rpc('eth_getCode',[address,block.number]);
  const base={address,block:num(block.number),blockHash:block.hash,timestamp:num(block.timestamp),size:manifest.size};
  if (code==='0x') return {...base,phase:'undeployed'};
  const runtime=manifest.contract.runtimeCode;
  requireThat(runtimeDigest(code,runtime.immutableReferences)===runtimeDigest(runtime.object,runtime.immutableReferences),'This address has a different runtime from the released draw.');
  let prior=cache.get(address);
  if (prior) {
    const anchor=await rpc('eth_getBlockByNumber',[prior.block,false]);
    if (!eq(anchor?.hash,prior.hash) || num(prior.block)>base.block) prior=null;
  }
  const creation=prior?.creation??await proveCreation(rpc,manifest,address,block,deploymentHash);
  if (deploymentHash) requireThat(eq(creation.hash,deploymentHash),'The supplied deployment hash differs from this contract.');
  const abi=new Interface(manifest.contract.abi), call=rpcCall(rpc,block.number);
  const one=async (name,...args)=>(await call(abi,address,name,args))[0];
  const [size,curator,resident,pageCount,fragments,r0,r1,root,frozen,reserved,revealed,minted] = await Promise.all([
    one('size'),one('curator'),one('resident'),one('pageCount'),one('fragmentCount'),one('recordCount',0),one('recordCount',1),
    one('catalogueHash'),one('frozen'),one('reserved'),one('revealed'),one('minted')]);
  const p=Number(pageCount), counts=[Number(r0),Number(r1)], count=counts[0]+counts[1], n=Number(size);
  requireThat(n===manifest.size && eq(curator,creation.issuer),'Unexpected pool size or curator.');
  if(!prior){
    const [beacon,implementation]=await Promise.all([one('beacon'),one('implementation')]);
    const [verifierCode,residentCode,accountCode]=await Promise.all([beacon,resident,implementation].map(a=>rpc('eth_getCode',[a,block.number])));
    requireThat(eq(keccak256(verifierCode),manifest.beacon.verifierCodeHash),'The draw uses a different beacon verifier.');
    for(const [c,expected] of [[residentCode,manifest.contract.residentRuntimeCode],[accountCode,manifest.contract.implementationRuntimeCode]]) {
      if(expected) requireThat(eq(runtimeDigest(c,expected.immutableReferences),runtimeDigest(expected.object,expected.immutableReferences)),'The paired child runtime differs from this release.');
    }
  }
  requireThat(p<=manifest.pages.length && counts.every(c=>c<=n) && (!counts[1]||counts[0]===n) &&
    (!count||p===manifest.pages.length) && Number(fragments)===manifest.pages.slice(0,p).reduce((s,page)=>s+page.lengths.length,0),
    'The registered artwork does not follow this release.');
  const expected=count?manifest.records[count-1].catalogueHashAfter:
    (manifest.initialCatalogueHash??keccak256(coder.encode(['string','uint8'],['trenches/batch-art/1',n])));
  requireThat(eq(root,expected), 'The registered catalogue commitment differs from the pinned designs.');
  const start=prior?Math.min(p,prior.pages):0;
  const hashes=await Promise.all(manifest.pages.slice(start,p).map((_,i)=>one('pageHash',start+i)));
  requireThat(hashes.every((h,i)=>eq(h,manifest.pages[start+i].hash)),'An uploaded artwork page differs from the pinned release.');
  const state={...base,curator:addr(curator),resident:addr(resident),creation,pageCount:p,recordCount:count,catalogueHash:root,
    frozen,reserved:Number(reserved),revealed,minted:Number(minted),seats:[]};
  if (state.reserved===n) {
    const [round,at,closed]=await Promise.all([one('targetRound'),one('roundTime'),one('closedAt')]);
    Object.assign(state,{round:Number(round),roundTime:Number(at),closedAt:Number(closed)});
    const {genesisTime,period,minDelaySeconds}=manifest.beacon;
    const expectedRound=1+Math.ceil((state.closedAt+minDelaySeconds-genesisTime)/period);
    requireThat(state.round===expectedRound && state.roundTime===genesisTime+(expectedRound-1)*period,'The scheduled round differs from the reservation close.');
  }
  if (!revealed && state.reserved) {
    state.seats=await Promise.all(Array.from({length:state.reserved},async (_,i)=>({id:i+1,holder:addr(await one('holders',i+1)),minted:false})));
  }
  if (revealed) {
    const [seed,randomness,parent]=await Promise.all([one('seed'),one('randomness'),call(nft,resident,'trench')]);
    requireThat(eq(parent[0],address),'Resident contract refers to another Trench.');
    const expectedSeed=keccak256(coder.encode(['uint256','address','bytes32','uint64','bytes32'],[chainId,address,root,state.round,randomness]));
    requireThat(eq(expectedSeed,seed),'The recorded seed differs from the fixed round and catalogue.');
    const orders=[0,1].map(kind=>{
      const designs=manifest.records.filter(r=>r.kind===kind).map(r=>r.design);
      for(let upper=n-1;upper>0;upper--){
        const digest=keccak256(coder.encode(['bytes32','uint8','uint256'],[seed,kind,upper]));
        const j=Number(BigInt(digest)%BigInt(upper+1));
        [designs[upper],designs[j]]=[designs[j],designs[upper]];
      }
      return designs;
    });
    Object.assign(state,{seed,randomness});
    state.seats=await Promise.all(Array.from({length:n},async (_,index)=>{
      const id=index+1;
      const [holder,desk,designs]=await Promise.all([one('holders',id),one('deskOf',id),call(abi,address,'designIds',[id])]);
      const designIds=designs.map(Number);
      requireThat(designIds.every((design,kind)=>orders[kind][index]===design),'The cabinet assignment differs from the verified shuffle.');
      const seat={id,holder:addr(holder),designs:designIds,desk:addr(desk),minted:!eq(desk,ZeroAddress)};
      if (!seat.minted) return seat;
      const [owner,bound,locked,controller,binding]=await Promise.all([
        call(nft,address,'ownerOf',[id]),call(nft,resident,'ownerOf',[id]),call(nft,resident,'locked',[id]),
        call(accountAbi,desk,'owner'),call(accountAbi,desk,'token')]);
      requireThat(eq(bound[0],desk)&&locked[0]&&eq(owner[0],controller[0])&&num(binding[0])===chainId&&eq(binding[1],address)&&num(binding[2])===id,'The paired custody proof differs from the mint.');
      return {...seat,controller:addr(owner[0]),locked:true};
    }));
    requireThat(state.seats.filter(s=>s.minted).length===state.minted && [0,1].every(k=>new Set(state.seats.map(s=>s.designs[k])).size===n),'Duplicate or inconsistent resolved seats.');
  }
  state.phase=!frozen?'artwork':state.reserved<n?'reservations':!revealed?'beacon':state.minted<n?'minting':'complete';
  cache.set(address,{block:block.number,hash:block.hash,creation,pages:p});
  return state;
}

export async function verifyDrawArtwork({rpc,manifest,state}) {
  requireThat(state.phase==='complete','Mint every seat to verify complete artwork.');
  const [chain,anchor]=await Promise.all([rpc('eth_chainId',[]),rpc('eth_getBlockByNumber',[qty(state.block),false])]);
  requireThat(num(chain)===chainId && eq(anchor?.hash,state.blockHash),'Refresh the canonical draw state before checking artwork.');
  const call=rpcCall(rpc,qty(state.block)), records=[];
  for (const seat of state.seats) for (const [kind,address] of [state.address,state.resident].entries()) {
    const [uri]=await call(nft,address,'tokenURI',[seat.id]);
    const prefix='data:application/json;base64,';
    requireThat(uri.startsWith(prefix),'Expected self-contained ERC-721 metadata.');
    const raw=decodeBase64(uri.slice(prefix.length));
    const meta=JSON.parse(toUtf8String(raw)), imagePrefix='data:image/svg+xml;base64,';
    const expected=manifest.records.find(r=>r.kind===kind&&r.design===seat.designs[kind]);
    requireThat(eq(sha256(raw),expected.metadataHash)&&meta.image?.startsWith(imagePrefix)&&
      eq(sha256(decodeBase64(meta.image.slice(imagePrefix.length))),expected.imageHash),'Recovered NFT artwork differs from its pinned cabinet record.');
    records.push({tokenId:seat.id,kind,design:expected.design,name:expected.name,metadataHash:expected.metadataHash,imageHash:expected.imageHash});
  }
  const canonical=await rpc('eth_getBlockByNumber',[qty(state.block),false]);
  requireThat(eq(canonical?.hash,state.blockHash),'The proof block changed. Refresh and verify again.');
  return {schema:'trenches/public-draw-proof/1',chainId,draw:state,records};
}

export async function fetchArchive(round, beacon, fetcher=fetch) {
  requireThat(Number.isSafeInteger(round)&&round>0,'Invalid fixed beacon round.');
  const chain=beacon.chainHash.replace(/^0x/,'');
  requireThat(/^[0-9a-f]{64}$/i.test(chain),'Invalid beacon network pin.');
  const urls=['https://api.drand.sh','https://api2.drand.sh','https://api3.drand.sh'];
  for (const base of urls) {
    try {
      const response=await fetcher(base+'/'+chain+'/public/'+round,{signal:AbortSignal.timeout(6500),credentials:'omit'});
      if (!response.ok) continue;
      const row=await response.json();
      const signature='0x'+String(row.signature).replace(/^0x/,'');
      if (Number(row.round)===round && isHexString(signature,64) && eq(sha256(signature),'0x'+String(row.randomness).replace(/^0x/,''))) return signature;
    } catch {}
  }
  throw Error('The fixed round is unavailable from the archives. Refresh later or paste its signed proof.');
}

export function createDrawController({wallet,manifest,storage,fetchBeacon=round=>fetchArchive(round,manifest.beacon)}) {
  const rpc=(method,params=[])=>wallet.request({method,params});
  const abi=new Interface(manifest.contract.abi), cache=new Map();
  const root='trenches:public-draw:1:'+keccak256(manifest.contract.deployData)+':';
  let account, queue=Promise.resolve();
  const key=(suffix='')=>root+account+':'+suffix;
  const read=k=>JSON.parse(storage.getItem(k)||'null');
  const write=(k,v)=>storage.setItem(k,JSON.stringify(v));
  async function network() {
    const [id,accounts]=await Promise.all([rpc('eth_chainId'),rpc('eth_accounts')]);
    requireThat(num(id)===chainId,'Switch the wallet to Robinhood testnet.');
    requireThat(accounts.length,'Connect the issuing wallet.');
    const selected=addr(accounts[0]);
    requireThat(!account||account===selected,'Wallet account changed. Reconnect to continue.');
    account=selected;
  }
  function exclusive(fn) {
    const run=async()=>{
      await network();
      const work=()=>fn();
      return globalThis.navigator?.locks ? navigator.locks.request(key('lock'),work) : work();
    };
    const task=queue.then(run); queue=task.catch(()=>{}); return task;
  }
  function deployment(){return account?read(key('deployment')):null;}
  function pending(a){return account?read(key('pending:'+addr(a))):null;}
  async function prepareDeployment() {
    return exclusive(async()=>{
      const old=deployment();
      if(old) return addr(old.address);
      await head(rpc,manifest);
      const [latest,last]=await Promise.all(['latest','pending'].map(t=>rpc('eth_getTransactionCount',[account,t]).then(num)));
      requireThat(latest===last,'Confirm the other pending wallet transactions first.');
      const address=getCreateAddress({from:account,nonce:last});
      write(key('deployment'),{address,issuer:account,nonce:last});
      return address;
    });
  }
  async function inspect(address,options={}) {
    const hint=options.deploymentHash||read(key('creation:'+addr(address)))||undefined;
    const state=await inspectDraw({rpc,manifest,address,deploymentHash:hint,cache});
    if (state.creation) write(key('creation:'+state.address), state.creation.hash);
    return state;
  }
  function saveResult(address,hash,entry,receipt) {
    if (entry.id==='deploy' && num(receipt.status)===1) write(key('creation:'+address),hash);
    write(key('latest:'+address),{id:entry.id,hash,confirmed:num(receipt.status)===1});
    storage.removeItem(key('pending:'+address));
  }
  async function resolveRequest(address,suppliedHash) {
    const p=pending(address);
    if(!p) return null;
    let hash=suppliedHash||p.hash;
    if (hash) requireThat(isHexString(hash,32),'Enter a full pending transaction hash.');
    if (!hash) {
      const latest=num(await rpc('eth_getTransactionCount',[account,'latest']));
      if (latest>p.nonce) {
        // Recover the original send, even if the browser closed before the wallet returned its hash.
        let high=num(await rpc('eth_blockNumber')), low=0;
        if(p.block<=high && num(await rpc('eth_getTransactionCount',[account,qty(p.block)]))<=p.nonce) low=p.block;
        while(low<high) {
          const mid=Math.floor((low+high)/2);
          if(num(await rpc('eth_getTransactionCount',[account,qty(mid)]))>p.nonce) high=mid;
          else low=mid+1;
        }
        const b=await rpc('eth_getBlockByNumber',[qty(low),true]);
        hash=b?.transactions.find(t=>eq(t.from,account)&&num(t.nonce)===p.nonce)?.hash;
      }
    }
    if (!hash) return p;
    const [tx,r]=await Promise.all([rpc('eth_getTransactionByHash',[hash]),rpc('eth_getTransactionReceipt',[hash])]);
    if (!tx) {requireThat(!suppliedHash,'The RPC cannot find that transaction.'); return p;}
    requireThat(eq(tx.from,account)&&num(tx.nonce)===p.nonce,'The transaction uses a different sender or nonce.');
    const matches=eq(tx.to,p.to)&&BigInt(tx.value)===0n&&eq(keccak256(tx.input??tx.data),p.dataHash);
    if(!r){requireThat(matches,'A transaction with different data is still pending at this nonce.');write(key('pending:'+address),{...p,hash});return {...p,hash};}
    const b=await rpc('eth_getBlockByNumber',[r.blockNumber,false]);
    if(!eq(r.transactionHash,hash)||!eq(r.blockHash,tx.blockHash)||!eq(b?.hash,r.blockHash)) return p;
    if(matches) saveResult(address,hash,p,r);
    else {
      storage.removeItem(key('pending:'+address));
      write(key('latest:'+address),{id:p.id,hash,confirmed:false,replaced:true});
    }
    return null;
  }

  function steps(state,options) {
    const make=(id,label,name,params)=>({id,label,to:state.address,data:abi.encodeFunctionData(name,params)});
    if(state.phase==='undeployed'){
      const saved=deployment();
      if(!saved||saved.address!==state.address) return {reason:'No verified deployment at this address.'};
      return {choices:[{id:'deploy',label:'Deploy the four-pair draw',to:null,data:manifest.contract.deployData}]};
    }
    if(state.phase==='artwork'){
      if(state.curator!==account && (state.pageCount<manifest.pages.length||state.recordCount<manifest.records.length)) return {reason:'The issuing wallet registers the pinned artwork.'};
      if(state.pageCount<manifest.pages.length){
        const start=state.pageCount, group=manifest.pages.slice(start,start+3);
        const choices=[];
        if(abi.hasFunction('addPages')) {
          for (let count=group.length; count>1; count--) {
            const rows=group.slice(0,count);
            choices.push(make('pages-'+start+'-'+count,'Store artwork pages '+(start+1)+'–'+(start+count),'addPages',[rows.map(p=>p.lengths),rows.map(p=>p.data)]));
          }
        }
        choices.push(make('page-'+start,'Store artwork page '+(start+1),'addPage',[group[0].lengths,group[0].data]));
        return {choices};
      }
      if(state.recordCount<manifest.records.length){
        const start=state.recordCount, rows=manifest.records.slice(start,start+2);
        const args=r=>[r.kind,r.design,r.prefix,r.svg,r.suffix,r.metadataHash,r.imageHash];
        const choices=[];
        if(rows.length===2&&abi.hasFunction('addRecords')) choices.push(make('records-'+start+'-2','Register recipes '+(start+1)+'–'+(start+2),'addRecords',[rows.map(args)]));
        choices.push(make('record-'+start,'Register '+rows[0].name,'addRecord',args(rows[0])));
        return {choices};
      }
      return {choices:[make('seal','Freeze the artwork catalogue','seal',[])]};
    }
    if(state.phase==='reservations'){
      const remaining=state.size-state.reserved;
      const seats=Number(options.seats??1);
      requireThat(Number.isInteger(seats)&&seats>0&&seats<=remaining,'Choose between 1 and '+remaining+' remaining seats.');
      return {choices:[make('reserve-'+state.reserved+'-'+seats,'Reserve '+seats+(seats===1?' seat':' seats')+' for this wallet','reserveMany',[seats])]};
    }
    if(state.phase==='beacon'){
      if(state.timestamp<state.roundTime) return {reason:'The fixed round is scheduled for '+new Date(state.roundTime*1000).toISOString()+'. Refresh after that time.'};
      return {beacon:true};
    }
    if(state.phase==='minting'){
      const seat=state.seats.find(s=>!s.minted);
      const choices=[];
      if(abi.hasFunction('mintRemaining') && state.size-state.minted>1) choices.push(make('mint-remaining-'+state.minted,'Mint '+(state.size-state.minted)+' pairs for their recorded holders','mintRemaining',[]));
      choices.push(make('mint-'+seat.id,'Mint pair for seat '+seat.id,'mint',[seat.id]));
      return {choices};
    }
    return {reason:'All four pairs are minted.'};
  }

  async function snapshot(address,opts={}) {
    address=addr(address);
    const waiting=await resolveRequest(address);
    if (waiting) return {state:{phase:'pending',address},action:null,pending:waiting,reason:'A wallet request is pending. Refresh or reconcile its transaction hash.'};
    const state=await inspect(address,opts);
    const result=steps(state,opts);
    if(result.reason) return {state,action:null,reason:result.reason};
    if(result.beacon){
      const raw=opts.signature?.trim()||await fetchBeacon(state.round,manifest.beacon);
      const signature=codeHex(raw);
      requireThat(isHexString(signature,64),'The evmnet signature must contain 64 bytes.');
      result.choices=[{id:'reveal-'+state.round,label:'Verify round '+state.round+' and reveal the draw',to:address,data:abi.encodeFunctionData('reveal',[signature]),signature}];
    }
    const [gasPrice,balance,latest,next]=await Promise.all([
      rpc('eth_gasPrice').then(BigInt),rpc('eth_getBalance',[account,'latest']).then(BigInt),
      ...['latest','pending'].map(t=>rpc('eth_getTransactionCount',[account,t]).then(num))]);
    if(latest!==next) return {state,action:null,reason:'Wait for this wallet’s other pending transactions.'};
    if(!result.choices[0].to && next!==deployment().nonce) return {state,action:null,reason:'A different transaction consumed the deployment nonce. Prepare a replacement deployment with the same wallet.'};
    let lastError;
    for(const choice of result.choices) {
      const request={from:account,chainId:qty(chainId),nonce:qty(next),value:'0x0',data:choice.data,...(choice.to?{to:choice.to}:{})};
      let estimate;
      try { estimate=BigInt(await rpc('eth_estimateGas',[request])); }
      catch (error){lastError=error;continue;}
      const gas=(estimate*115n+99n)/100n,fee=gas*gasPrice;
      // A grouped call can exceed an RPC's Arbitrum transaction limit after headroom.
      if(gas>30_000_000n && result.choices.indexOf(choice)<result.choices.length-1) continue;
      if(balance<fee) return {state,action:null,reason:'Fund this wallet with Robinhood test ETH for the network fee.'};
      return {state,action:{...choice,from:account,nonce:next,request:{...request,gas:qty(gas),gasPrice:qty(gasPrice)},gasLimit:gas.toString(),feeWei:fee.toString(),balanceWei:balance.toString()}};
    }
    if(balance===0n) return {state,action:null,reason:'Fund this wallet with Robinhood test ETH before requesting a fee estimate.'};
    throw lastError??Error('The RPC could not estimate the next transaction.');
  }

  return {
    prepareDeployment, recoverDeployment:()=>exclusive(async()=>{
      const old=deployment();requireThat(old,'No saved deployment intent.');
      requireThat(!await resolveRequest(old.address),'Resolve the pending deployment first.');
      const [latest,next,code]=await Promise.all([
        ...['latest','pending'].map(t=>rpc('eth_getTransactionCount',[account,t]).then(num)),
        rpc('eth_getCode',[old.address,'latest'])]);
      requireThat(code==='0x' && latest>old.nonce && latest===next,'The original deployment is still usable or awaiting confirmation.');
      const address=getCreateAddress({from:account,nonce:next});
      write(key('deployment'),{address,issuer:account,nonce:next,previous:old.address});
      return address;
    }), inspect:(a,o)=>exclusive(()=>inspect(a,o)), getDeployment:deployment,getPending:pending,
    getLatest:a=>account?read(key('latest:'+addr(a))):null, connect:()=>exclusive(()=>account),
    next:(a,o)=>exclusive(()=>snapshot(a,o)), recover:(a,h)=>exclusive(()=>resolveRequest(addr(a),h)),
    releaseUnsent:a=>exclusive(async()=>{
      a=addr(a);const p=await resolveRequest(a);
      requireThat(p,'No pending request.');
      const known=p.hash&&await rpc('eth_getTransactionByHash',[p.hash]);
      requireThat(!known && Date.now()-p.startedAt>=120000,'This request is known to the wallet or still within its two-minute grace period.');
      const [latest,next]=await Promise.all(['latest','pending'].map(t=>rpc('eth_getTransactionCount',[account,t]).then(num)));
      requireThat(latest===p.nonce&&next===latest,'The issuer nonce has already been used.');
      storage.removeItem(key('pending:'+a));
    }),
    send:(address,expected,opts={})=>exclusive(async()=>{
      address=addr(address);
      const {state,action}=await snapshot(address,{...opts,signature:expected?.signature??opts.signature});
      requireThat(action && expected && expected.id===action.id && eq(expected.from,account) && expected.nonce===action.nonce &&
        eq(expected.to,action.to) && eq(expected.data,action.data),'The next action changed. Review the updated transaction.');
      requireThat(BigInt(action.feeWei)<=BigInt(expected.feeWei),'The network fee increased. Refresh the estimate before signing.');
      await network();
      const p={id:action.id,to:action.to,dataHash:keccak256(action.data),nonce:action.nonce,block:state.block,startedAt:Date.now(),hash:null};
      write(key('pending:'+address),p);
      try {
        const hash=await rpc('eth_sendTransaction',[action.request]);
        requireThat(isHexString(hash,32),'The wallet returned an invalid hash. Check wallet activity.');
        write(key('pending:'+address),{...p,hash});return {hash};
      } catch(error) {
        if(error.code===4001 || error.code==='ACTION_REJECTED') storage.removeItem(key('pending:'+address));
        throw error;
      }
    })
  };
}
