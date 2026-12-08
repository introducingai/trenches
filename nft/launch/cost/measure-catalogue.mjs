// Full catalogue execution on a disposable local Anvil instance. This script accepts no RPC URL or signing key.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {createWriteStream} from 'node:fs';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {createServer} from 'node:net';
import {join,resolve} from 'node:path';
import {finished} from 'node:stream/promises';
import {setTimeout as wait} from 'node:timers/promises';
import {brotliCompressSync,constants,createGzip} from 'node:zlib';
import {AbiCoder,ContractFactory,Interface,getBytes,getCreateAddress,id,keccak256,toBeHex,toQuantity,toUtf8Bytes} from 'ethers';
import {compileLaunch} from '../compile.mjs';
import {registry,registryCode} from '../../scripts/registry.mjs';

const [directory,variant]=process.argv.slice(2);
assert(directory&&['gen0','engineering','fixture'].includes(variant),'Usage: node measure-catalogue.mjs RENDER_DIRECTORY gen0|engineering|fixture');
const root=resolve(directory),out=process.argv[4]?resolve(process.argv[4]):join(root,variant);
await mkdir(out,{recursive:true});
const readJSON=async(path)=>JSON.parse(await readFile(path,'utf8'));
const inventory=await readJSON(join(root,'inventory.json'));
const anatomy=variant==='gen0'?await readJSON(join(root,'inventory-anatomy.json')):null;
if(anatomy)assert(anatomy.anatomyDecoder?.renderer==='Chromium'&&anatomy.anatomyDecoder.decodedWebpLayers>0,'Verified WebP-aware renderer required');
const rows=inventory.records.filter(r=>r.kind==='trench'||variant!=='gen0').concat(anatomy?.records??[])
  .filter(r=>variant!=='fixture'||[2,3].includes(r.design)).sort((a,b)=>a.design-b.design||(a.kind==='trench'?-1:1));
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const compressed=bytes=>brotliCompressSync(bytes,{params:{[constants.BROTLI_PARAM_QUALITY]:0}}).length;
const launch=compileLaunch(),artifact=launch.catalogue,abi=new Interface(artifact.abi),coder=AbiCoder.defaultAbiCoder();
const actor='0x000000000000000000000000000000000000dEaD';
const catalogue=getCreateAddress({from:actor,nonce:0});
const kinds={trench:0,resident:1,anatomy:1};
const pages=new Map(),rollup={};
let totalRefs=0,gasTotal=0,nonce=0,requests=0,planned=0,byteTotal=0,uniqueBytes=0;
let catalogueHash=id('trenches/png-catalogue/1');
const imageHashes=new Set(),sourceHashes=new Set();
const summary={variant,measurement:'Local Anvil EVM receipts; no public-chain transactions',collection:'6059ed63b9b9b733633076cccd1c7b285790aa83',
  pipeline:{inkscape:inventory.inkscape,anatomyDecoder:anatomy?.anatomyDecoder,imageMagick:inventory.imageMagick,profile:'trenches/png-identity/1',width:192,pageBytes:16000},actor,localCatalogue:catalogue};
const socket=createServer();
await new Promise((resolve,reject)=>{socket.once('error',reject);socket.listen(0,'127.0.0.1',resolve)});
const {port}=socket.address();
await new Promise(resolve=>socket.close(resolve));
const endpoint='http://127.0.0.1:'+port;
const anvil=spawn(process.env.ANVIL_BIN||'anvil',['--host','127.0.0.1','--port',String(port),'--no-mining','--chain-id','31337','--hardfork','prague',
  '--gas-limit','500000000','--timestamp','1796698361','--base-fee','0','--gas-price','0','--prune-history','2','--transaction-block-keeper','4','--quiet'],{stdio:['ignore','ignore','inherit']});
let startError;
anvil.once('error',error=>{startError=error});
anvil.once('exit',code=>{startError=Error('Local Anvil exited with '+String(code))});
async function batch(methods){
  const calls=methods.map(([method,params])=>({id:++requests,jsonrpc:'2.0',method,params}));
  const response=await fetch(endpoint,{method:'POST',headers:{'content-type':'application/json'},signal:AbortSignal.timeout(120000),body:JSON.stringify(calls.length===1?calls[0]:calls)});
  assert(response.ok);
  const payload=await response.json(),byId=new Map((Array.isArray(payload)?payload:[payload]).map(x=>[x.id,x]));
  return calls.map(call=>{const entry=byId.get(call.id);assert(entry&&!entry.error,JSON.stringify(entry?.error));return entry.result});
}
const rpc=async(method,params=[])=> (await batch([[method,params]]))[0];
const gzip=createGzip({level:1}),file=createWriteStream(join(out,'transactions.jsonl.gz'));
gzip.pipe(file);
const csv=['id,trench_png_bytes,resident_png_bytes,trench_pages,resident_pages,trench_upload_gas,resident_upload_gas,trench_register_gas,resident_register_gas,total_design_gas'];
const designs=new Map();
const receiptRows=['action,kind,design,bytes,zero_bytes,brotli0_calldata_bytes,gas_used,calldata_sha256'];
const fixture=await readJSON(new URL('../robinhood-preflight.json',import.meta.url));
const fixtureGases=Object.fromEntries(fixture.calls.map(r=>[r.action,r.gasUsed]));
let lastReceipt;
try{
  let client;
  for(let attempt=0;attempt<60;++attempt){
    if(startError)throw startError;
    try{client=await rpc('web3_clientVersion');break}catch{await wait(100)}
  }
  assert(String(client).toLowerCase().includes('anvil')&&Number(await rpc('eth_chainId'))===31337&&Number(await rpc('eth_blockNumber'))===0);
  summary.localClient=client;
  await rpc('anvil_impersonateAccount',[actor]);await rpc('anvil_setBalance',[actor,toBeHex(10n**25n)]);
  let jobs=[];
  async function flush(){
    if(!jobs.length)return;
    const txs=await batch(jobs.map(j=>['eth_sendTransaction',[{from:actor,...(j.to&&{to:j.to}),nonce:toQuantity(j.nonce),
      data:j.data,gas:'0x989680',gasPrice:'0x0'}]]));
    await rpc('evm_mine');
    const receipts=await batch(txs.map(h=>['eth_getTransactionReceipt',[h]]));
    for(let i=0;i<jobs.length;i++){
      const j=jobs[i],receipt=receipts[i];
      assert.equal(receipt?.status,'0x1','Failed '+j.action+' '+String(j.design??''));
      const gas=Number(receipt.gasUsed);
      if(j.expect!==undefined)assert.equal(gas,j.expect,'Local gas differs from pinned Robinhood fixture '+j.action+' / '+String(j.design));
      const payload=getBytes(j.data),bytes=payload.length,zero=payload.reduce((n,b)=>n+(b===0),0),br=compressed(payload);
      const key=j.action+(j.kind?'_'+j.kind:'');
      const bucket=rollup[key]??={transactions:0,gas:0,rawCalldataBytes:0,zeroCalldataBytes:0,brotli0CalldataBytes:0};
      bucket.transactions++;bucket.gas+=gas;bucket.rawCalldataBytes+=bytes;bucket.zeroCalldataBytes+=zero;bucket.brotli0CalldataBytes+=br;
      gasTotal+=gas;
      if(j.kind){
        const design=designs.get(j.kind+'-'+j.design);
        if(j.action==='storePage')design.uploadGas+=gas;
        else design.registerGas+=gas;
      }
      const digest=sha(payload);
      receiptRows.push([j.action,j.kind??'',j.design??'',bytes,zero,br,gas,digest].join(','));
      gzip.write(JSON.stringify({action:j.action,kind:j.kind,design:j.design,nonce:j.nonce,to:j.to??null,gasUsed:gas,data:j.data})+'\n');
      lastReceipt=receipt;
    }
    jobs=[];
  }
  async function enqueue(job){jobs.push({...job,nonce:nonce++});if(jobs.length>=40)await flush()}
  await enqueue({action:'createCatalogue',data:artifact.bytecode,expect:fixtureGases['Deploy artwork catalogue']});
  await flush();
  assert.equal(lastReceipt.contractAddress.toLowerCase(),catalogue.toLowerCase());
  for(const record of rows){
    const {kind,design}=record;
    const png=await readFile(join(root,'normalized',record.file));
    assert.equal(sha(png),record.pngSha256);assert.equal(png.length,record.bytes);
    assert(png.length>=45&&png.length<=262144&&png.readUInt32BE(16)===192);
    const item={...record,pages:0,uploadGas:0,registerGas:0};
    designs.set(kind+'-'+design,item);
    const pointers=[];
    for(let offset=0;offset<png.length;offset+=16000){
      const page=png.subarray(offset,offset+16000),digest=sha(page);
      totalRefs++;item.pages++;
      if(!pages.has(digest)){
        const address=getCreateAddress({from:catalogue,nonce:1+pages.size});
        pages.set(digest,address);uniqueBytes+=page.length;
        await enqueue({kind,design,action:'storePage',to:catalogue,data:abi.encodeFunctionData('addPage',[page]),
          expect:variant==='fixture'?fixtureGases['Store '+record.file]:undefined});
      }
      pointers.push(pages.get(digest));
    }
    assert(pointers.length<=64);
    byteTotal+=png.length;sourceHashes.add(record.svgSha256);imageHashes.add(record.pngSha256);
    catalogueHash=keccak256(coder.encode(['bytes32','uint8','uint16','uint32','bytes32'],[catalogueHash,kinds[kind],design,png.length,'0x'+record.pngSha256]));
    await enqueue({kind,design,action:'registerDesign',to:catalogue,data:abi.encodeFunctionData('addDesign',[kinds[kind],design,pointers]),
      expect:variant==='fixture'?fixtureGases['Register '+record.file]:undefined});
    if(++planned%1000===0)console.log(variant,planned,'of',rows.length);
  }
  await enqueue({action:'seal',to:catalogue,data:abi.encodeFunctionData('seal'),expect:fixtureGases['Seal catalogue']});await flush();
  async function view(name){return abi.decodeFunctionResult(name,await rpc('eth_call',[{to:catalogue,data:abi.encodeFunctionData(name)},'latest']))[0]}
  assert.equal(await view('catalogueHash'),catalogueHash);assert.equal(await view('frozen'),true);assert.equal(Number(await view('size')),rows.length/2);
  // Independent full-image readback on representative edge designs after the seal.
  const selected=new Set(rows.filter(r=>[1,2,3,4,17,256,1024,4000].includes(r.design)));
  for(const kind of ['trench',variant==='gen0'?'anatomy':'resident']){
    const candidates=rows.filter(r=>r.kind===kind).sort((a,b)=>a.bytes-b.bytes);
    selected.add(candidates[0]);selected.add(candidates.at(-1));
  }
  const readbacks=[];
  for(const record of selected){
    const result=await rpc('eth_call',[{to:catalogue,data:abi.encodeFunctionData('image',[kinds[record.kind],record.design])},'latest']);
    const actual=getBytes(abi.decodeFunctionResult('image',result)[0]);
    assert.equal(sha(actual),record.pngSha256);
    readbacks.push([record.kind,record.design,record.pngSha256]);
  }
  // Attach the frozen ERC-721 to the actual populated and sealed cabinet. The
  // isolated node gets the canonical ERC-6551 registry runtime used by the fixture.
  await rpc('anvil_setCode',[registry,registryCode]);
  const press=new ContractFactory(launch.press.abi,launch.press.bytecode);
  const closes=4_000_000_000;
  const rights=toUtf8Bytes('Nonbroadcast Robinhood preflight fixture; artist rights reserved.');
  const pressData=(await press.getDeployTransaction(catalogue,rights,117,actor,closes,closes+86400)).data;
  const setupNonce=nonce;
  await enqueue({action:'createPress',data:pressData});
  await flush();
  const pressAddress=getCreateAddress({from:actor,nonce:setupNonce});
  assert.equal(lastReceipt.contractAddress.toLowerCase(),pressAddress.toLowerCase());
  const pressAbi=new Interface(launch.press.abi);
  const capacityRaw=await rpc('eth_call',[{to:pressAddress,data:pressAbi.encodeFunctionData('capacity')},'latest']);
  assert.equal(Number(pressAbi.decodeFunctionResult('capacity',capacityRaw)[0]),rows.length/2);
  const pressGas=rollup.createPress.gas;
  summary.setup={catalogueGas:gasTotal-pressGas,pressCreationGas:pressGas,totalPreparationGas:gasTotal,
    catalogueTransactions:nonce-1,totalPreparationTransactions:nonce,fullImageReadbacks:readbacks};
  const residentKind=variant==='gen0'?'anatomy':'resident';
  for(const t of designs.values()){
    if(t.kind!=='trench')continue;
    const r=designs.get(residentKind+'-'+t.design);
    csv.push([t.design,t.bytes,r.bytes,t.pages,r.pages,t.uploadGas,r.uploadGas,t.registerGas,r.registerGas,t.uploadGas+r.uploadGas+t.registerGas+r.registerGas].join(','));
  }
  const range=data=>({min:Math.min(...data),mean:data.reduce((a,b)=>a+b,0)/data.length,max:Math.max(...data)});
  const statsByKind=Object.fromEntries(['trench',residentKind].map(k=>{
    const d=[...designs.values()].filter(r=>r.kind===k);
    return [k,{designs:d.length,sourceSvgUnique:new Set(d.map(x=>x.svgSha256)).size,pngUnique:new Set(d.map(x=>x.pngSha256)).size,
      totalPngBytes:d.reduce((a,x)=>a+x.bytes,0),pngBytes:range(d.map(x=>x.bytes)),height:[...new Set(d.map(x=>x.height))],
      pageReferences:d.reduce((a,x)=>a+x.pages,0),maxPagesPerDesign:Math.max(...d.map(x=>x.pages)),
      uploadGas:range(d.map(x=>x.uploadGas)),registerGas:range(d.map(x=>x.registerGas))}];
  }));
  Object.assign(summary,{slots:rows.length/2,designs:rows.length,transactions:nonce-1,catalogueHash,
    sourceSvgUnique:sourceHashes.size,pngUnique:imageHashes.size,totalPngBytes:byteTotal,uniquePageBytes:uniqueBytes,uniquePages:pages.size,
    pageReferences:totalRefs,duplicatePageReferences:totalRefs-pages.size,gasTotal:gasTotal-pressGas,categories:rollup,byKind:statsByKind});
  await writeFile(join(out,'pair-costs.csv'),csv.join('\n')+'\n');
  await writeFile(join(out,'transactions.csv'),receiptRows.join('\n')+'\n');
  await writeFile(join(out,'summary.json'),JSON.stringify(summary,null,2)+'\n');
  console.log(variant,gasTotal,'gas;',nonce,'transactions;',catalogueHash);
}finally{
  gzip.end();await finished(file);anvil.kill('SIGTERM');
}
