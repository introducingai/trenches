import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {BrowserProvider, Contract, ContractFactory, AbiCoder, keccak256, id} from 'ethers';
import ganache from 'ganache';
import solc from 'solc';
import {registry,registryCode} from '../scripts/registry.mjs';
import {trenchPlate,residentPlate,record} from './catalogue/pair-profile.mjs';
import {cabinetPermutation} from '../../field/evm/genesis/reveal.mjs';

const require=createRequire(import.meta.url);
const hash=data=>createHash('sha256').update(data).digest('hex');
const cabinets=[trenchPlate,residentPlate];
const ordered=cabinets.map(build=>Array.from({length:4000},(_,i)=>hash(JSON.stringify(record(build(i+1))))));
const root='0x'+hash(JSON.stringify(['Trenches rehearsal catalogue v3',...ordered]));
const entry='nft/rehearsal/LocalDraw.sol';
const read=name=>readFileSync(name.startsWith('@')?require.resolve(name):new URL('../../'+name,import.meta.url),'utf8');
const result=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{[entry]:{content:read(entry)}},settings:{evmVersion:'shanghai',optimizer:{enabled:true,runs:200},viaIR:true,outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}}),{import:name=>({contents:read(name)})}));
assert.deepEqual(result.errors?.filter(e=>e.severity==='error')??[],[]);
const arts=Object.assign({},...Object.values(result.contracts));
const chain=ganache.provider({logging:{quiet:true},chain:{chainId:31337},wallet:{deterministic:true}});
try {
 await chain.request({method:'evm_setAccountCode',params:[registry,registryCode]});
 const rpc=new BrowserProvider(chain,undefined,{cacheTimeout:-1});rpc.pollingInterval=10;
 const holder=await rpc.getSigner(0),buyer=await rpc.getSigner(1);
 async function deploy(name,...args){const a=arts[name];const c=await new ContractFactory(a.abi,a.evm.bytecode.object,holder).deploy(...args);await c.waitForDeployment();return c;}
 const council=await deploy('FieldWitnesses',[holder.address,buyer.address].sort((a,b)=>a.toLowerCase().localeCompare(b.toLowerCase())),2);
 const draw=await deploy('LocalDraw',council.target,root);
 await assert.rejects(draw.claim.staticCall());
 await (await draw.reserve()).wait();await assert.rejects(draw.reserve.staticCall());
 await (await draw.reveal()).wait();await assert.rejects(draw.reveal.staticCall());
 const snapshot={chainId:31337,sale:draw.target,catalogueRoot:root,sold:1,entropy:id('public rehearsal word')};
 const ids=[Number(await draw.trenchDesign()),Number(await draw.residentDesign())];
 assert.deepEqual(ids,['trench','resident'].map(k=>cabinetPermutation(snapshot,k).editionForSeat(1)));
 await (await draw.connect(buyer).claim()).wait();await assert.rejects(draw.claim.staticCall());
 const token=await draw.token(),pair=new Contract(await draw.pair(),arts.GenesisCustodyPrototype.abi,holder);
 const resident=new Contract(await pair.resident(),arts.GenesisBoundResident.abi,holder);
 const desk=new Contract(await pair.deskOf(token),arts.CutAccount.abi,holder);
 assert.equal(await pair.ownerOf(token),holder.address);assert.equal(await resident.ownerOf(token),desk.target);
 const birth=keccak256(AbiCoder.defaultAbiCoder().encode(['uint256','address','uint256','address','bytes32','uint16','uint16','bytes32'],[31337,pair.target,token,resident.target,root,...ids,await pair.matrixHead(token)]));
 assert.equal(await draw.birth(),birth);
 const names=cabinets.map((build,k)=>{const meta=record(build(ids[k]));assert.equal(hash(JSON.stringify(meta)),ordered[k][ids[k]-1]);return meta.name;});
 await (await pair.transferFrom(holder.address,buyer.address,token)).wait();
 assert.equal(await desk.owner(),buyer.address);assert.equal(await resident.ownerOf(token),desk.target);assert.equal(await draw.birth(),birth);
 console.log(JSON.stringify({root,token:String(token),ids,names,birth,transferVerified:true},null,2));
} finally {await chain.disconnect();}
