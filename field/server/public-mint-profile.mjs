export const mintId='trenches-public-mint';
export const testnet=46630;
const hexAddress=/^0x[0-9a-f]{40}$/i;
const hexHash=/^0x[0-9a-f]{64}$/i;
const uint256=2n**256n;
function check(value,message){if(!value)throw Error(message);}
const address=v=>hexAddress.test(v)&&!/^0x0{40}$/i.test(v);
const hash=v=>hexHash.test(v)&&!/^0x0{64}$/i.test(v);
const positive=v=>typeof v==='string'&&/^[1-9]\d{0,77}$/.test(v)&&BigInt(v)<uint256;
const jsonQuantity=n=>'0x'+BigInt(n).toString(16);
const word=n=>BigInt(n).toString(16).padStart(64,'0');
const same=(a,b)=>typeof a==='string'&&typeof b==='string'&&a.toLowerCase()===b.toLowerCase();
function addressWord(result){
  check(/^0x0{24}[a-f0-9]{40}$/i.test(result)&&address('0x'+result.slice(26)),'Invalid address word');
  return '0x'+result.slice(26).toLowerCase();
}
function uintWord(result){check(hexHash.test(result),'Invalid ABI word');return BigInt(result);}
export async function sha256Bytes(hex){
  check(/^0x(?:[a-f0-9]{2})+$/i.test(hex),'Missing runtime or creation bytes');
  const bytes=Uint8Array.from(hex.slice(2).match(/../g),b=>parseInt(b,16));
  return '0x'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
}
export function validateMintProfile(p){
  check(p?.id===mintId&&p.chainId===testnet&&positive(p.deploymentBlock),'Invalid mint registration');
  check([p.address,p.resident,p.catalogue].every(address)&&new Set([p.address,p.resident,p.catalogue].map(a=>a.toLowerCase())).size===3,'Invalid contract pins');
  check([p.deploymentTx,p.blockHash,p.creationDataSha256,p.catalogueHash,p.codeHash,p.residentCodeHash].every(hash),'Invalid digest pins');
  return p;
}
export async function verifyMintIdentity(p,rpc,at,canonicalTag){
  validateMintProfile(p);
  const tag=canonicalTag??jsonQuantity(at);
  check(BigInt(at)>=BigInt(p.deploymentBlock),'Before creation');
  const call=(to,data)=>rpc('eth_call',[{to,data},tag]);
  const [network,receipt,creation,inclusion,trenchCode,residentCode,partner,parent,cabinet,catalogueHash,frozen,reader]=await Promise.all([
    rpc('eth_chainId',[]),rpc('eth_getTransactionReceipt',[p.deploymentTx]),rpc('eth_getTransactionByHash',[p.deploymentTx]),
    rpc('eth_getBlockByNumber',[jsonQuantity(p.deploymentBlock),false]),rpc('eth_getCode',[p.address,tag]),rpc('eth_getCode',[p.resident,tag]),
    call(p.address,'0x6e82e1bd'),call(p.resident,'0x31fe680d'),call(p.address,'0x24e4013a'),call(p.catalogue,'0xd61d4599'),
    call(p.catalogue,'0x054f7d9c'),call(p.address,'0x650b43df')
  ]);
  check(BigInt(network)===BigInt(testnet)&&receipt?.status==='0x1'&&creation?.to===null&&same(creation.hash,p.deploymentTx)
    &&same(receipt.transactionHash,p.deploymentTx)&&same(receipt.contractAddress,p.address)&&same(receipt.blockHash,p.blockHash)
    &&same(creation.blockHash,p.blockHash)&&same(inclusion.hash,p.blockHash)&&BigInt(inclusion.number)===BigInt(p.deploymentBlock)
    &&BigInt(receipt.blockNumber)===BigInt(p.deploymentBlock),'Unconfirmed creation');
  const [dataHash,codeHash,residentHash]=await Promise.all([creation.input,trenchCode,residentCode].map(sha256Bytes));
  check(same(dataHash,p.creationDataSha256)&&same(codeHash,p.codeHash)&&same(residentHash,p.residentCodeHash),'Bytecode mismatch');
  check(same(addressWord(partner),p.resident)&&same(addressWord(parent),p.address)&&same(addressWord(cabinet),p.catalogue)
    &&same(catalogueHash,p.catalogueHash)&&uintWord(frozen)===1n&&same(reader,'0x37b2f2cd7141c9fb8db3f7df7e6a3e566645c8523e1b4246c53bdae096eaa895'),'Mint identity mismatch');
}
// Bytecode and deployment evidence are shared by all tokens at the same canonical block.
const identities=new Map();
async function verifiedIdentity(p,rpc,checkpoint,canonicalTag){
  const key=JSON.stringify([p.id,p.address,p.resident,p.catalogue,p.deploymentTx,p.deploymentBlock,p.blockHash,
    p.creationDataSha256,p.codeHash,p.residentCodeHash,p.catalogueHash,checkpoint.blockHash]);
  let result=identities.get(key);
  if(!result){
    if(identities.size>=32)identities.delete(identities.keys().next().value);
    result=verifyMintIdentity(p,rpc,checkpoint.block,canonicalTag);
    identities.set(key,result);
  }
  try{await result;}catch(error){if(identities.get(key)===result)identities.delete(key);throw error;}
}
export async function readMintPair(p,rpc,tokenId,checkpoint){
  check(positive(tokenId)&&positive(checkpoint.block)&&hash(checkpoint.blockHash),'Invalid block or token');
  const tag=jsonQuantity(checkpoint.block),argument=word(tokenId);
  const block=()=>rpc('eth_getBlockByNumber',[tag,false]);
  const canonicalTag={blockHash:checkpoint.blockHash,requireCanonical:true};
  const call=(to,data)=>rpc('eth_call',[{to,data},canonicalTag]);
  const pinned=async()=>{const b=await block();check(same(b.hash,checkpoint.blockHash)&&BigInt(b.number)===BigInt(tag),'Index block reorganized');};
  await pinned();
  await verifiedIdentity(p,rpc,checkpoint,canonicalTag);
  const [holder,account,paired,birth,current]=await Promise.all(['0x6352211e','0x94847323','0x4bf138e5','0x3cd5b89f','0xe80bb492'].map(sel=>call(p.address,sel+argument)));
  const owner=addressWord(holder),desk=addressWord(account),residentId=uintWord(paired).toString();
  check(residentId===tokenId&&hexHash.test(birth)&&hexHash.test(current),'Invalid mint record');
  const [custodian,lock,controller,binding,deskCode]=await Promise.all([
    call(p.resident,'0x6352211e'+word(residentId)),call(p.resident,'0xb45a3c0e'+word(residentId)),
    call(desk,'0x8da5cb5b'),call(desk,'0xfc0c546a'),rpc('eth_getCode',[desk,canonicalTag])
  ]);
  const residentOwner=addressWord(custodian),deskController=addressWord(controller);
  check(same(residentOwner,desk)&&same(deskController,owner)&&uintWord(lock)===1n&&/^0x(?:[0-9a-f]{2})+$/i.test(deskCode),'Invalid Desk custody');
  check(/^0x[0-9a-f]{192}$/i.test(binding)&&BigInt('0x'+binding.slice(2,66))===BigInt(testnet)
    &&same(addressWord('0x'+binding.slice(66,130)),p.address)&&BigInt('0x'+binding.slice(130))===BigInt(tokenId),'Wrong Desk binding');
  await pinned();
  return {state:'verified-pair',chainId:testnet,block:checkpoint.block,blockHash:checkpoint.blockHash,contract:p.address,
    residentContract:p.resident,tokenId,owner,desk,residentId,residentOwner,deskController,locked:true,mintKeyCommitment:birth,currentKeyCommitment:current};
}
