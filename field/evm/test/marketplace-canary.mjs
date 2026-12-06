import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import ganache from 'ganache';
import {BrowserProvider,Contract,id,keccak256} from 'ethers';
import {record,trenchPlate,residentPlate} from '../../web/pair-profile.mjs';

test('published wallet package issues both specimens and permits one owner-authorized refresh',async t=>{
  const cfg=JSON.parse(fs.readFileSync(new URL('../../web/canary-package.json',import.meta.url)));
  assert.equal(cfg.chainId,4663);assert.equal(keccak256(cfg.deploy),cfg.keccak256);
  const rpc=ganache.provider({logging:{quiet:true},chain:{hardfork:'shanghai'},wallet:{deterministic:true}});
  t.after(()=>rpc.disconnect());const provider=new BrowserProvider(rpc);provider.pollingInterval=15;
  const signer=await provider.getSigner(),other=await provider.getSigner(1),owner=await signer.getAddress();
  const deploy=await(await signer.sendTransaction({data:cfg.deploy,gasLimit:15000000})).wait();
  const pair=new Contract(deploy.contractAddress,['function trench() view returns(address)','function resident() view returns(address)','function mark()'],signer);
  const abi=['function ownerOf(uint256) view returns(address)','function locked(uint256) view returns(bool)','function tokenURI(uint256) view returns(string)','function transferFrom(address,address,uint256)','function supportsInterface(bytes4) view returns(bool)'];
  const collections=await Promise.all([pair.trench(),pair.resident()]);const [trench,resident]=collections.map(a=>new Contract(a,abi,signer));
  async function read(c,label){
    const data=c.interface.encodeFunctionData('tokenURI',[1]);
    const raw=await rpc.request({method:'eth_call',params:[{to:c.target,data,gas:'0x4c4b40'},'latest']});
    const [uri]=c.interface.decodeFunctionResult('tokenURI',raw),meta=JSON.parse(Buffer.from(uri.split(',')[1],'base64'));
    const html=Buffer.from(meta.animation_url.split(',')[1],'base64').toString();
    assert.ok(html.includes(meta.image)&&html.includes('Magnify plate'));
    const gas=await(await signer.sendTransaction({to:c.target,data,gasLimit:5000000})).wait();
    t.diagnostic(label+' read gas (local transaction, includes intrinsic gas) '+gas.gasUsed+', ABI bytes '+(raw.length-2)/2);
    return meta;
  }
  for(const [c,plate,bound] of [[trench,trenchPlate(1,2),false],[resident,residentPlate(1),true]]){
    assert.equal(await c.ownerOf(1),owner);assert.equal(await c.supportsInterface('0x49064906'),true);
    assert.equal(await c.supportsInterface('0xb45a3c0e'),bound);assert.equal((await read(c,bound?'resident birth':'trench birth')).image,record(plate).image);
  }
  assert.equal(await resident.locked(1),true);await assert.rejects(resident.transferFrom.staticCall(owner,await other.getAddress(),1));
  await assert.rejects(pair.connect(other).mark.staticCall());const mark=await(await pair.mark()).wait();
  assert.equal(mark.logs.filter(l=>l.topics[0]===id('MetadataUpdate(uint256)')).length,2);
  assert.notEqual((await read(trench,'trench marked')).image,record(trenchPlate(1,2)).image);
  assert.equal((await read(resident,'resident marked')).attributes.at(-1).value,1);await assert.rejects(pair.mark.staticCall());
  t.diagnostic('Local deployment gas '+deploy.gasUsed+', mark gas '+mark.gasUsed);
});
