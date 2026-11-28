import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import ganache from 'ganache';
import {BrowserProvider,ContractFactory,ZeroHash,id} from 'ethers';
import solc from 'solc';
import {allocationKey,cabinetPermutation} from '../genesis/reveal.mjs';

const {fixture,cabinets} = JSON.parse(readFileSync(new URL('../genesis/vectors.json',import.meta.url),'utf8'));
test('full catalogues cover every ID once and invert every seat', () => {
  for (const [cabinet,expected] of Object.entries(cabinets)) {
    const p = cabinetPermutation(fixture,cabinet);
    assert.equal(p.key,expected.key);
    const sequence = Buffer.alloc(fixture.sold*2);
    const assigned = new Set();
    const offsets = new Set();
    for (let seat=1; seat<=4000; seat++) {
      const edition = p.editionForSeat(seat);
      assert.ok(edition>=1 && edition<=4000);
      assert.equal(p.reservedSeatForEdition(edition),seat);
      assigned.add(edition);offsets.add((edition-seat+4000)%4000);
      sequence.writeUInt16BE(edition,(seat-1)*2);
    }
    assert.equal(assigned.size,4000);assert.ok(offsets.size>1);
    assert.equal(createHash('sha256').update(sequence).digest('hex'),expected.allSeatsSha256);
    for (const [seat,want] of Object.entries(expected.samples)) assert.equal(p.editionForSeat(Number(seat)),want);
    for (const invalid of [0,-1,4001,1.5,NaN]) {
      assert.throws(()=>p.editionForSeat(invalid));assert.throws(()=>p.reservedSeatForEdition(invalid));
    }
  }
  assert.notEqual(cabinets.trench.key,cabinets.resident.key);
});

test('partial sales sample each full cabinet; only sold seats are eligible', () => {
  for (const sold of [1,73,3999]) {
    for (const cabinet of Object.keys(cabinets)) {
      const p = cabinetPermutation({...fixture,sold},cabinet);
      const issued = new Set(Array.from({length:sold},(_,i)=>p.editionForSeat(i+1)));
      assert.equal(issued.size,sold);assert.throws(()=>p.editionForSeat(sold+1));
      for (let edition=1; edition<=4000; edition++) {
        const seat = p.reservedSeatForEdition(edition);
        if (issued.has(edition)) {
          assert.ok(seat>=1 && seat<=sold);assert.equal(p.editionForSeat(seat),edition);
        } else assert.equal(seat,null);
      }
    }
  }
});

test('all snapshot inputs bind the key', () => {
  const reference = allocationKey(fixture,'trench');
  for (const change of [{chainId:4663},{sale:'0x'+'22'.repeat(20)},{catalogueRoot:id('another edition')},
    {sold:3999},{entropy:ZeroHash}]) assert.notEqual(allocationKey({...fixture,...change},'trench'),reference);
  for (const sold of [0,4001]) assert.throws(()=>allocationKey({...fixture,sold},'trench'));
  assert.throws(()=>allocationKey(fixture,'other'));
});

test('compiled Solidity matches both keys and each selected reference assignment',async t=>{
  const src=readFileSync(new URL('../genesis/GenesisPermutation.sol',import.meta.url),'utf8');
  const harness=`pragma solidity 0.8.30;
    import {GenesisPermutation as G} from "./GenesisPermutation.sol";
    contract Probe {
      function key(uint256 chain,address sale,bytes32 root,uint16 sold,bytes32 word,bool resident) external pure returns(bytes32){
        return G.allocationKey(chain,sale,root,sold,word,resident);
      }
      function batch(uint16[] calldata seats,uint16 sold,bytes32 k) external pure returns(uint16[] memory result) {
        result=new uint16[](seats.length);
        for(uint256 i=0;i<seats.length;i++)result[i]=G.editionForSeat(seats[i],sold,k);
      }
    }`;
  const sources={'GenesisPermutation.sol':{content:src},'Probe.sol':{content:harness}};
  const compiled=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources,settings:{
    evmVersion:'shanghai',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}
  }})));
  assert.deepEqual((compiled.errors??[]).filter(e=>e.severity==='error'),[]);
  const artifact=compiled.contracts['Probe.sol'].Probe;
  const evm=ganache.provider({logging:{quiet:true},chain:{chainId:31337,hardfork:'shanghai'}});
  t.after(()=>evm.disconnect());
  const provider=new BrowserProvider(evm);
  const contract=await new ContractFactory(artifact.abi,artifact.evm.bytecode.object,await provider.getSigner()).deploy();
  await contract.waitForDeployment();
  for (const [cabinet,expected] of Object.entries(cabinets)) {
    const key=await contract.key(fixture.chainId,fixture.sale,fixture.catalogueRoot,fixture.sold,fixture.entropy,cabinet==='resident');
    assert.equal(key,expected.key);
    const sample=Object.keys(expected.samples).map(Number);
    assert.deepEqual(Array.from(await contract.batch(sample,4000,key),Number),sample.map(i=>expected.samples[i]));
    for (const [seat,sold] of [[0,4000],[3,2],[4001,4001]]) {
      await assert.rejects(contract.batch([seat],sold,key),e=>e.code==='CALL_EXCEPTION');
    }
    if (process.env.TRENCHES_FULL_REVEAL_PARITY==='1') {
      const reference=cabinetPermutation(fixture,cabinet);
      for (let start=1; start<=4000; start+=100) {
        const seats=Array.from({length:100},(_,i)=>start+i);
        assert.deepEqual(Array.from(await contract.batch(seats,4000,key),Number),seats.map(i=>reference.editionForSeat(i)));
      }
      t.diagnostic(cabinet+' · all 4000 Solidity assignments match JavaScript');
    }
  }
});
