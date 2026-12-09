// Read the public-mint ground using only a block, collection, token ID, and RPC.
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {AbiCoder, Contract, JsonRpcProvider, ZeroHash, getAddress, getBytes, id, keccak256, sha256, toUtf8String} from 'ethers';

const abi = [
  'function supportsInterface(bytes4) view returns(bool)',
  'function readerRevision() view returns(bytes32)',
  'function stateHead(uint256) view returns(uint64,bytes32)',
  'function groundOf(uint256) view returns(tuple(bytes32 rightsHash,bytes32 policyHash,bytes32 pressHash,bytes32 recipeHash,bytes32 sectionHash,bytes32 commitment))',
  'function partAt(uint256,uint64,uint8,uint32,uint32) view returns(uint32,bytes)',
  'function tokenURI(uint256) view returns(string)',
  'function ownerOf(uint256) view returns(address)',
  'function mintKeyCommitment(uint256) view returns(bytes32)',
  'function currentKeyCommitment(uint256) view returns(bytes32)',
  'function beneficiary(uint256) view returns(address)',
  'function mintRecipient(uint256) view returns(address)',
  'function trenchDesign(uint256) view returns(uint16)',
  'function residentDesign(uint256) view returns(uint16)',
  'function catalogue() view returns(address)',
  'function revisionShown(uint256,uint8) view returns(uint16)',
  'function revisionBook() view returns(address)'
];
const coder = AbiCoder.defaultAbiCoder();
const descriptorTypes = ['string','string','address','bytes32','bytes32','bytes32'];
const manifestTypes = ['address[]','bytes32[]'];
const policyTypes = ['string','bytes','tuple(bytes32,string,string,uint8,uint8[],string[])[]'];

function canonicalDecode(types, input) {
  const fields = coder.decode(types,input);
  assert.equal(coder.encode(types,fields),input,'Noncanonical Strata encoding');
  return fields;
}

async function readPart(collection, tokenId, part, blockTag) {
  const chunks = [];
  let offset=0,total;
  do {
    const [length,bytes]=await collection.partAt(tokenId,0,part,offset,1024,{blockTag});
    if (total===undefined) total=Number(length);
    assert.equal(Number(length),total);
    assert(total<=1048576);
    const chunk=Buffer.from(getBytes(bytes));
    assert.equal(chunk.length,Math.min(1024,total-offset));
    chunks.push(chunk);
    offset+=chunk.length;
  } while (offset<total);
  const [end,empty]=await collection.partAt(tokenId,0,part,total,1,{blockTag});
  assert.equal(Number(end),total);
  assert.equal(empty,'0x');
  return '0x'+Buffer.concat(chunks).toString('hex');
}

function decodeDataURI(uri, mimeType) {
  const prefix='data:'+mimeType+';base64,';
  assert(uri.startsWith(prefix),'Expected self-contained '+mimeType);
  const encoded=uri.slice(prefix.length);
  const bytes=Buffer.from(encoded,'base64');
  assert.equal(bytes.toString('base64'),encoded);
  return bytes;
}

export async function recoverPublicMint(provider, collectionAddress, tokenId, blockNumber) {
  assert(Number.isSafeInteger(blockNumber)&&blockNumber>=0,'Specify a pinned block number');
  const block=await provider.getBlock(blockNumber);
  assert(block?.hash,'Requested block unavailable');
  const collection=new Contract(getAddress(collectionAddress),abi,provider);
  const call={blockTag:blockNumber};
  const [network,reader,revision,ground,head,owner,uri,mintKey,currentKey]=await Promise.all([
    provider.getNetwork(),collection.supportsInterface('0x1474acd6',call),collection.readerRevision(call),
    collection.groundOf(tokenId,call),collection.stateHead(tokenId,call),
    collection.ownerOf(tokenId,call),collection.tokenURI(tokenId,call),
    collection.mintKeyCommitment(tokenId,call),collection.currentKeyCommitment(tokenId,call)
  ]);
  assert(reader);
  assert.equal(revision,id('strata/reader/0.3'));
  const parts=await Promise.all(Array.from({length:7},(_,part)=>readPart(collection,tokenId,part,blockNumber)));
  const [recipe,section,descriptor,rights,policy,manifest,definition]=parts;
  const hashes=[rights,policy,descriptor,recipe,section].map(sha256);
  assert.deepEqual(Array.from(ground).slice(0,5),hashes);
  const commitment=keccak256(coder.encode(['bytes32','uint256','address','uint256',...Array(5).fill('bytes32')],
    [id('STRATA/1/GROUND'),network.chainId,collection.target,tokenId,...hashes]));
  assert.equal(ground.commitment,commitment);
  assert.equal(head[0],0n,'Expected a ground-only public mint');
  assert.equal(head[1],commitment);
  const [mimeType,profile,press,codeHash,manifestHash,definitionHash]=canonicalDecode(descriptorTypes,descriptor);
  assert.equal(mimeType,'image/png');
  assert.equal(profile,'trenches/png-identity/1');
  assert.equal(section,recipe,'Identity press must preserve the canonical recipe bytes');
  assert.equal(manifestHash,sha256(manifest));
  assert.equal(definitionHash,sha256(definition));
  const [policyName,parameters,namespaces]=canonicalDecode(policyTypes,policy);
  assert.equal(policyName,'trenches/genesis-ground/1');
  assert.equal(namespaces.length,0);
  const [reservationPayer,birthKey,trenchDesign,residentDesign,catalogueHash,groundRecipient]=canonicalDecode(
    ['address','bytes32','uint16','uint16','bytes32','address'],parameters
  );
  assert.equal(birthKey,mintKey,'Mint public key does not match the immutable ground');
  const [beneficiary,trench,resident,catalogueAddress,mintRecipient]=await Promise.all([
    collection.beneficiary(tokenId,call),collection.trenchDesign(tokenId,call),
    collection.residentDesign(tokenId,call),collection.catalogue(call),collection.mintRecipient(tokenId,call)
  ]);
  const catalogue=new Contract(catalogueAddress,['function catalogueHash() view returns(bytes32)'],provider);
  assert.equal(reservationPayer,beneficiary);
  assert.equal(groundRecipient,mintRecipient);
  assert.equal(trenchDesign,trench);
  assert.equal(residentDesign,resident);
  assert.equal(catalogueHash,await catalogue.catalogueHash(call));
  const [addresses,runtimeHashes]=canonicalDecode(manifestTypes,manifest);
  assert.equal(addresses.length,runtimeHashes.length);
  let previous=0n;
  for(let i=0;i<addresses.length;i++) {
    assert(BigInt(addresses[i])>previous,'Dependencies must be unique and sorted');
    previous=BigInt(addresses[i]);
    const code=await provider.getCode(addresses[i],blockNumber);
    assert.notEqual(code,'0x');
    assert.equal(keccak256(code),runtimeHashes[i]);
  }
  const rendererRuntime=await provider.getCode(press,blockNumber);
  assert.notEqual(rendererRuntime,'0x');
  assert.equal(keccak256(rendererRuntime),codeHash);
  const renderer=new Contract(press,['function render(bytes) view returns(bytes)'],provider);
  assert.equal(await renderer.render(recipe,call),section);
  const image=Buffer.from(getBytes(section));
  assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  const metadata=JSON.parse(decodeDataURI(uri,'application/json').toString('utf8'));
  // Revision 0 is the sealed birth image. A later revision must match the append-only revision book.
  const shownRevision=Number(await collection.revisionShown(tokenId,0,call));
  const revisionAttribute=metadata.attributes.find(entry=>entry.trait_type==='Revision');
  assert.equal(revisionAttribute?.value,shownRevision);
  let shownMime=mimeType,shown=image;
  if(shownRevision!==0){
    const book=new Contract(await collection.revisionBook(call),[
      'function revisionAt(uint8,uint16,uint16) view returns(bytes32,bytes32,uint32,bool)',
      'function image(uint8,uint16,uint16) view returns(bytes)'
    ],provider);
    const [digest,,,svg]=await book.revisionAt(0,trench,shownRevision,call);
    shown=Buffer.from(getBytes(await book.image(0,trench,shownRevision,call)));
    assert.equal(sha256(shown),digest);
    shownMime=svg?'image/svg+xml':'image/png';
  }
  assert.deepEqual(decodeDataURI(metadata.image,shownMime),shown);
  const final=await provider.getBlock(blockNumber);
  assert.equal(final?.hash,block.hash,'Pinned block changed during replay');
  return {chainId:network.chainId.toString(),collection:collection.target,tokenId:String(tokenId),blockNumber,blockHash:block.hash,
    owner,beneficiary,mintRecipient,commitment,mintKey,currentKey,catalogue:catalogueAddress,catalogueHash,
    keyAtMint:mintKey!==ZeroHash,keyCurrentlyEnrolled:currentKey!==ZeroHash,
    trenchDesign:Number(trench),residentDesign:Number(resident),profile,renderer:press,rendererCodeHash:codeHash,recipeSha256:sha256(recipe),sectionSha256:sha256(section),
    rightsSha256:sha256(rights),definition:toUtf8String(definition),mimeType,sectionBytes:image.length,image,
    shownRevision,shownImageSha256:sha256(shown)};
}

if (process.argv[1]&&pathToFileURL(resolve(process.argv[1])).href===import.meta.url) {
  const [endpoint,collection,token,block,output,...extra]=process.argv.slice(2);
  assert(endpoint&&collection&&/^\d+$/.test(token)&&/^\d+$/.test(block)&&!extra.length,
    'Usage: node scripts/recover-public-mint.mjs RPC_URL CONTRACT TOKEN_ID BLOCK [OUTPUT.png]');
  const provider=new JsonRpcProvider(endpoint);
  try {
    const {image,...report}=await recoverPublicMint(provider,collection,BigInt(token),Number(block));
    if(output)await writeFile(output,image,{flag:'wx'});
    console.log(JSON.stringify(report,null,2));
  } finally {await provider.destroy();}
}
