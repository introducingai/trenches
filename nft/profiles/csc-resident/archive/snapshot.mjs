import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {Contract,JsonRpcProvider} from 'ethers';

const abi=[
  'function definitionPages(uint256) view returns(address)',
  'function depth() view returns(uint256)',
  'function assetKey() view returns(bytes32)',
  'function residentCollection() view returns(address)',
  'function residentId() view returns(uint256)',
  'function definitionSha256() view returns(bytes32)',
  'function ground() view returns(bytes32)',
  'function birthInputs() view returns(bytes)',
  'function ledger() view returns(address)',
  'function headAt(uint256) view returns(bytes32)'
];

export async function snapshot(provider,address,depth,blockHash){
  if(!Number.isSafeInteger(depth)||depth<0||depth>0xffffffff)throw Error('Invalid carrier depth');
  const block=await provider.getBlock(blockHash);
  if(!block || block.hash.toLowerCase()!==blockHash.toLowerCase())throw Error('Unknown pinned block');
  const matrix=new Contract(address,abi,provider);
  const at={blockTag:block.number};
  if(BigInt(depth)>await matrix.depth(at))throw Error('Unknown layer');
  const pages=await Promise.all([0,1,2].map(async i=>{
    const code=await provider.getCode(await matrix.definitionPages(i,at),block.number);
    assert.equal(code.slice(0,4),'0x00');
    return Buffer.from(code.slice(4),'hex');
  }));
  const s={matrix:address,depth,blockHash,chain:String((await provider.getNetwork()).chainId),
    collection:await matrix.residentCollection(at),token:String(await matrix.residentId(at)),
    definitionBytes:Buffer.concat(pages.slice(0,2)).toString('base64'),rulesBytes:pages[2].toString('base64'),
    definition:await matrix.definitionSha256(at),ground:await matrix.ground(at),asset:await matrix.assetKey(at),
    birth:await matrix.birthInputs(at),ledger:await matrix.ledger(at),head:await matrix.headAt(depth,at)};
  // Send the final canonicality check directly to the RPC, bypassing client caches.
  const end=await provider.send('eth_getBlockByNumber',['0x'+block.number.toString(16),false]);
  if(end?.hash!==block.hash)throw Error('Pinned block changed during read');
  return s;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  const [rpc,matrix,depth,hash]=process.argv.slice(2);
  if(!rpc||!matrix||!hash)throw Error('Usage: node snapshot.mjs RPC MATRIX DEPTH BLOCK_HASH');
  const provider=new JsonRpcProvider(rpc);
  try{console.log(JSON.stringify(await snapshot(provider,matrix,Number(depth),hash)));}
  finally{provider.destroy();}
}
