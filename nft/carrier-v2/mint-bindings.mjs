import {Interface,keccak256} from 'ethers';
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {carrierFor} from './carrier.mjs';
import {CATALOGUE_REVISION} from '../carrier-v1/catalogue.mjs';
const iface=new Interface(['function resident() view returns(address)','function catalogue() view returns(address)','function ownerOf(uint256) view returns(address)','function trenchDesign(uint256) view returns(uint16)','function residentDesign(uint256) view returns(uint16)','function digest(uint8,uint16) view returns(bytes32)']);
const address=s=>typeof s==='string'&&/^0x[0-9a-f]{40}$/.test(s)&&!/^0x0{40}$/.test(s);
const hash=s=>typeof s==='string'&&/^0x[0-9a-f]{64}$/.test(s);
// Reads only. Code pins and approved PNG↔SVG pairs must come from the reviewed release.
export async function readMintBindings(rpc,pins,tokenId){
 if(!address(pins.mint)||!address(pins.resident)||!address(pins.catalogue)||!hash(pins.mintCodeHash)||!hash(pins.residentCodeHash)||!hash(pins.catalogueCodeHash)||!hash(pins.blockHash)||!(/^[1-9]\d{0,77}$/).test(pins.chainId)||BigInt(pins.chainId)>=2n**256n||!(/^(0|[1-9]\d{0,77})$/).test(tokenId)||BigInt(tokenId)>=2n**256n)throw Error('Invalid reviewed pins');
 if(BigInt(await rpc('eth_chainId',[])).toString()!==pins.chainId)throw Error('Wrong chain');
 const block=await rpc('eth_getBlockByHash',[pins.blockHash,false]);if(block?.hash!==pins.blockHash||!/^0x[0-9a-f]+$/.test(block.number))throw Error('Unknown pinned block');
 for(const [at,expected] of [[pins.mint,pins.mintCodeHash],[pins.resident,pins.residentCodeHash],[pins.catalogue,pins.catalogueCodeHash]]){
  const code=await rpc('eth_getCode',[at,block.number]);if(code==='0x'||keccak256(code)!==expected)throw Error('Runtime pin mismatch');
 }
 const call=async(at,name,args=[])=>iface.decodeFunctionResult(name,await rpc('eth_call',[{to:at,data:iface.encodeFunctionData(name,args)},block.number]))[0];
 if(String(await call(pins.mint,'resident')).toLowerCase()!==pins.resident||String(await call(pins.mint,'catalogue')).toLowerCase()!==pins.catalogue)throw Error('Mint dependency mismatch');
 const collector=String(await call(pins.mint,'ownerOf',[tokenId])).toLowerCase();if(!address(collector))throw Error('Unminted token');
 const designs=[Number(await call(pins.mint,'trenchDesign',[tokenId])),Number(await call(pins.mint,'residentDesign',[tokenId]))];
 const bindings=[];
 for(let kind=0;kind<2;kind++){
  const name=kind?'resident':'trench',other=kind?'trench':'resident';
  const binding={chainId:pins.chainId,collection:pins[name==='trench'?'mint':'resident'],tokenId,kind:name,designId:designs[kind],pairedCollection:pins[other==='trench'?'mint':'resident'],pairedTokenId:tokenId,pairedDesignId:designs[1-kind],catalogueRevision:CATALOGUE_REVISION,artworkVersion:kind?'gen0-v2':'trench-3',state:'0'};
  const carrier=carrierFor(binding),approved=pins.approvedArt?.[name+':'+designs[kind]];
  if(!approved||!hash(approved.pngSha256)||approved.svgSha256!==carrier.manifest.artworkSha256)throw Error('No approved PNG/SVG artwork correspondence');
  if(String(await call(pins.catalogue,'digest',[kind,designs[kind]])).toLowerCase()!==approved.pngSha256)throw Error('Mint artwork differs from approved design');
  bindings.push(binding);
 }
 const end=await rpc('eth_getBlockByNumber',[block.number,false]);if(end?.hash!==pins.blockHash)throw Error('Pinned block changed');
 return {bindings,observation:{blockHash:pins.blockHash,blockNumber:block.number,collector,scope:'Mint assignment and approved artwork mapping; not an onchain carrier commitment'}};
}
if(process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url){
 const [file,id]=process.argv.slice(2);if(!file||!process.env.CARRIER_RPC_URL)throw Error('Usage: CARRIER_RPC_URL=... node mint-bindings.mjs REVIEWED_PINS.json TOKEN_ID');
 const pins=JSON.parse(readFileSync(file,'utf8'));let requestId=0;
 const rpc=async(method,params)=>{const r=await fetch(process.env.CARRIER_RPC_URL,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:++requestId,method,params}),signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('RPC unavailable');const body=await r.json();if(body.error)throw Error('RPC read failed');return body.result;};
 const report=await readMintBindings(rpc,pins,id);console.error(JSON.stringify(report.observation));console.log(JSON.stringify(report.bindings,null,2));
}
