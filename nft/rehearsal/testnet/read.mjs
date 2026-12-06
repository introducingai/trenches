import {Contract, JsonRpcProvider, getAddress, sha256} from 'ethers';
import {pathToFileURL} from 'node:url';

const erc = [
  'function ownerOf(uint256) view returns (address)',
  'function tokenURI(uint256) view returns (string)',
  'function pairArt() view returns (uint16,uint16,uint8,uint8,bytes32,bytes32)'
];

export async function readPair(rpc, address, kind='trench', blockTag) {
  if(!['trench','resident'].includes(kind)) throw Error('Specify trench or resident');
  blockTag??=await rpc.getBlockNumber();
  const trenchAddress=kind==='trench'?getAddress(address):
    await new Contract(address,['function trench() view returns(address)'],rpc).trench({blockTag});
  const trench=new Contract(trenchAddress,[...erc,'function desk() view returns(address)','function resident() view returns(address)'],rpc);
  const [residentAddress,deskAddress,art]=await Promise.all([trench.resident({blockTag}),trench.desk({blockTag}),trench.pairArt({blockTag})]);
  if(kind==='resident' && getAddress(address)!==residentAddress) throw Error('Wrong origin link');
  const resident=new Contract(residentAddress,[...erc,'function locked(uint256) view returns(bool)','function trench() view returns(address)'],rpc);
  const desk=new Contract(deskAddress,['function owner() view returns(address)','function token() view returns(uint256,address,uint256)'],rpc);
  const [owner,seated,controller,locked,residentArt,parent,binding]=await Promise.all([
    trench.ownerOf(1,{blockTag}),resident.ownerOf(1,{blockTag}),desk.owner({blockTag}),resident.locked(1,{blockTag}),
    resident.pairArt({blockTag}),resident.trench({blockTag}),desk.token({blockTag})
  ]);
  const chainId=(await rpc.getNetwork()).chainId;
  if(seated!==deskAddress || owner!==controller || !locked || parent!==trenchAddress ||
     art.some((x,i)=>x!==residentArt[i]) || binding[0]!==chainId || binding[1]!==trenchAddress || binding[2]!==1n)
    throw Error('Inconsistent custody or artwork');
  const records=await Promise.all([trench,resident].map(async (nft,i)=>{
    const uri=await nft.tokenURI(1,{blockTag});
    const prefix='data:application/json;base64,';
    if(!uri.startsWith(prefix))throw Error('Expected in-chain JSON');
    const raw=Buffer.from(uri.slice(prefix.length),'base64');
    if(sha256(raw)!==art[4+i])throw Error('Record digest mismatch');
    const meta=JSON.parse(raw);
    if(meta.properties.edition!==Number(art[i]) || !meta.image.startsWith('data:image/svg+xml;base64,'))throw Error('Wrong image or design');
    const matchesVersion=i===0?meta.properties.catalogueVersion===Number(art[2]):
      meta.properties.profile==='trenches/resident-anatomy-study/'+art[3];
    if(!matchesVersion)throw Error('Wrong renderer version');
    return {design:Number(art[i]),artworkVersion:Number(art[2+i]),profile:meta.properties.profile,name:meta.name,metadataHash:art[4+i],imageHash:sha256(Buffer.from(meta.image.split(',')[1],'base64'))};
  }));
  return {chain:String(chainId),block:blockTag,tokenId:1,trench:trenchAddress,resident:residentAddress,desk:deskAddress,controller,records};
}

if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
 const rpc=new JsonRpcProvider(process.env.TRENCHES_TESTNET_RPC_URL||'https://rpc.testnet.chain.robinhood.com');
 if((await rpc.getNetwork()).chainId!==46630n)throw Error('Wrong chain');
 console.log(JSON.stringify(await readPair(rpc,process.argv[2],process.argv[3]),null,2));
}
