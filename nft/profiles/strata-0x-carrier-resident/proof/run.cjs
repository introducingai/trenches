const fs = require('node:fs');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const ganache = require('ganache'), solc = require('solc'), ethers = require('ethers');
process.chdir(__dirname);
function packed(values) {
  const out = Buffer.alloc(values.length*2);
  values.forEach((v,i)=>out.writeInt16LE(v,2*i));
  return out;
}
async function main() {
  const source=fs.readFileSync('FounderStudy.sol','utf8');
  const compiled=JSON.parse(solc.compile(JSON.stringify({language:'Solidity',sources:{'FounderStudy.sol':{content:source}},
    settings:{evmVersion:'shanghai',optimizer:{enabled:true,runs:200},outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}})));
  assert(!compiled.errors?.some(e=>e.severity==='error'),JSON.stringify(compiled.errors));
  const artifact=compiled.contracts['FounderStudy.sol'].FounderStudy;
  const rpc=ganache.provider({logging:{quiet:true},chain:{chainId:31337}});
  try {
    const provider=new ethers.BrowserProvider(rpc), signer=await provider.getSigner();
    const factory=new ethers.ContractFactory(artifact.abi,artifact.evm.bytecode.object,signer);
    const founders=require('./founders.json');
    const c=await factory.deploy(packed(founders.graft),packed(founders.lobo),packed(require('./sine.json')));
    await c.waitForDeployment();
    const report={};
    for (const [id,name] of [[1,'graft'],[2,'lobo']]) {
      const birth=await c.carrierLite(id,0);
      await assert.rejects(c.carrierLite(id,1));
      await assert.rejects(c.connect(await provider.getSigner(1)).practice.staticCall(id));
      const tx=await (await c.practice(id)).wait();
      await assert.rejects(c.practice.staticCall(id));
      const opts={blockTag:tx.blockNumber};
      assert.equal(await c.carrierLite(id,0,opts),birth);
      for(const depth of [0,1]) {
        const expected=Buffer.from(ethers.getBytes(await c.carrierLite(id,depth,opts)));
        const data={ground:await c.ground(id,opts),sine:await c.sine(opts),depth};
        const py=spawnSync('python3',['replay.py'],{input:JSON.stringify(data)});
        assert.equal(py.status,0,String(py.stderr));assert.deepEqual(py.stdout,expected);
        const key=name+'-'+depth;
        report[key]=createHash('sha256').update(expected).digest('hex');
        if(process.env.PROOF_OUT){fs.mkdirSync(process.env.PROOF_OUT,{recursive:true});fs.writeFileSync(process.env.PROOF_OUT+'/'+key+'.wav',expected);}
      }
      assert.notEqual(report[name+'-0'],report[name+'-1']);
    }
    assert.deepEqual(report,require('./hashes.json'),'Founder carrier golden hashes changed');
    console.log(JSON.stringify(report,null,2));
  } finally { await rpc.disconnect(); }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
