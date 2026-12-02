import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';
import {getAddress,hexlify} from 'ethers';
import {verifyTarget} from './audit-target.mjs';
import {deployArguments} from './specimen.mjs';
import {registry,registryCode} from './registry.mjs';

const addresses = process.argv.slice(2).map(a => getAddress(a.toLowerCase()));
if (addresses.length !== 3 || new Set(addresses).size !== 3) throw Error('Supply deployer, witness 1 and witness 2 public addresses');
const [deployer,...members] = addresses;
members.sort((a,b) => a.toLowerCase().localeCompare(b.toLowerCase()));
const artifacts = verifyTarget().artifacts;
const contracts = {};
for (const name of ['FieldWitnesses','RecipePressV2','StrataTextPair']) {
  const artifact = artifacts[name];
  if (artifact.evm.deployedBytecode.object.length / 2 > 24576) throw Error('Contract exceeds size limit');
  contracts[name] = {abi:artifact.abi,bytecode:'0x'+artifact.evm.bytecode.object};
}
const config = JSON.stringify({deployer,members,registry,registryCode,contracts,args:deployArguments().map(v=>hexlify(v))});
const pages = new Map([
  ['/', ['text/html','<!doctype html><meta charset=utf-8><title>Genesis testnet deployment</title><h1>Genesis testnet deployment</h1><p id="roles"></p><button disabled>Connect Rabby</button><pre id="log"></pre><script src="/ethers.js"></script><script type="module" src="/wallet.js"></script>']],
  ['/config',['application/json',config]],
  ['/ethers.js',['text/javascript',readFileSync(new URL('../node_modules/ethers/dist/ethers.umd.min.js',import.meta.url))]],
  ['/wallet.js',['text/javascript',readFileSync(new URL('./rabby-wallet.mjs',import.meta.url))]]
]);
createServer((req,res) => {
  const page = req.headers.host === '127.0.0.1:4177' && req.method === 'GET' && pages.get(req.url);
  if (!page) { res.writeHead(404).end(); return; }
  res.writeHead(200,{'Content-Type':page[0],'Cache-Control':'no-store','X-Frame-Options':'DENY','Content-Security-Policy':"default-src 'self'; frame-ancestors 'none'; base-uri 'none'"}).end(page[1]);
}).listen(4177,'127.0.0.1',()=>console.log('Open http://127.0.0.1:4177 in the browser with Rabby.'));
