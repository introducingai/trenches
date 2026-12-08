const assert = require('node:assert/strict');
const fs = require('node:fs');
const {spawn} = require('node:child_process');
const {createServer} = require('node:net');
const {once} = require('node:events');
const {setTimeout:wait} = require('node:timers/promises');
const {Interface,AbiCoder,getCreateAddress,sha256} = require('ethers');

async function main() {
  process.chdir(__dirname);
  const artifact = JSON.parse(fs.readFileSync('artifact.json')).components;
  const corpus = JSON.parse(fs.readFileSync('../corpus/vectors.json')).cases;
  const fixture = JSON.parse(fs.readFileSync('blob-fixture.json'));
  const listener = createServer().listen(0,'127.0.0.1');
  await once(listener,'listening');
  const {port} = listener.address();
  await new Promise(resolve=>listener.close(resolve));
  const anvil = spawn(process.env.ANVIL || 'anvil',['--port',String(port),'--host','127.0.0.1',
    '--hardfork','osaka','--gas-limit','80000000','--silent'],{stdio:['ignore','ignore','inherit']});
  let lastId = 0;
  async function rpc(method,params) {
    const id = ++lastId;
    const response = await fetch('http://127.0.0.1:'+port,{method:'POST',headers:{'content-type':'application/json'},
      body:JSON.stringify({jsonrpc:'2.0',id,method,params})});
    const data = await response.json();
    if(data.error) throw Error(JSON.stringify(data.error)); return data.result;
  }
  try {
    let from;
    for(let i=0;i<100&&!from;i++) {
      try { [from]=await rpc('eth_accounts',[]); } catch { await wait(100); }
    }
    assert(from);
    async function mine(data,to) {
      const tx = await rpc('eth_sendTransaction',[{from,to,data,gas:'0x2faf080'}]);
      let r;
      do {r=await rpc('eth_getTransactionReceipt',[tx]);if(!r)await wait(50);} while(!r);
      assert.equal(r.status,'0x1');
      return r;
    }
    const abiCoder = AbiCoder.defaultAbiCoder();
    const word = address=>abiCoder.encode(['address'],[address]).slice(2);
    const helper=(await mine(artifact.helper.bytecode)).contractAddress;
    const verifier=(await mine(artifact.verifier.bytecode+word(helper))).contractAddress;
    const adapter=(await mine(artifact.adapter.bytecode+word(verifier))).contractAddress;
    const api = new Interface(artifact.adapter.abi);
    async function call(name,args) {
      const data=api.encodeFunctionData(name,args);
      const returned=await rpc('eth_call',[{from,to:adapter,data,gas:'0x2faf080'},'latest']);
      return api.decodeFunctionResult(name,returned)[0];
    }
    const fixtureData = api.encodeFunctionData('prepareKey',[fixture.pk]);
    const nonce = BigInt(await rpc('eth_getTransactionCount',[verifier,'latest']));
    assert.equal(await call('prepareKey',[fixture.pk]),sha256(fixture.pk));
    await mine(fixtureData,adapter);
    for(const [i,wantedHash] of fixture.halfSha256.entries()) {
      const ptr=getCreateAddress({from:verifier,nonce:nonce+BigInt(i)});
      const code = await rpc('eth_getCode',[ptr,'latest']);
      assert.equal(code.slice(0,4),'0x00');
      assert.equal(sha256('0x'+code.slice(4)),wantedHash,'expanded half '+i);
    }
    await mine(fixtureData,adapter);
    assert.equal(BigInt(await rpc('eth_getTransactionCount',[verifier,'latest'])),nonce+2n,'idempotent prepare');
    const keys=new Set();
    let raw=0,digest=0;
    for (const vector of corpus) {
      const [pk,message,context,signature]=[vector.pk,vector.message,vector.context,vector.signature].map(x=>'0x'+x);
      const handle=sha256(pk);
      if (!keys.has(pk)) {
        await mine(api.encodeFunctionData('prepareKey',[pk]),adapter);
        keys.add(pk);
      }
      if (vector.source==='nist-acvp') {
        assert.equal(await call('verifyRaw',[pk,message,context,signature]),vector.expected,vector.id);
        raw++;
      } else {
        assert.equal(await call('verifyPrepared',[handle,message,signature]),vector.expected,vector.id);
        assert.equal(await call('verifyPrepared',[handle,'0x'+'00'.repeat(32),signature]),false,'changed message');
        assert.equal(await call('verifyPrepared',['0x'+'ff'.repeat(32),message,signature]),false,'unknown handle');
        digest++;
      }
    }
    assert.equal(raw,15);assert.equal(digest,6);
    console.log(JSON.stringify({publicCases:21,rawNist:raw,captionist:digest,upstreamExpandedHalvesMatched:2,
      checkedWrongDigest:true,checkedUnknownHandle:true,repeatPrepareIdempotent:true}));
  } finally {anvil.kill();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
