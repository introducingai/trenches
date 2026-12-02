import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {syncOwnership} from '../server/ownership-sync.mjs';
import {genesisRecord} from '../server/genesis-record.mjs';
import {genesisDeployments} from '../../storefront/public/deployment-registry.mjs';
const [d]=genesisDeployments;
const base='https://the-trenches-field-rehearsal.z3c4.chatgpt.site/api/ecosystem';
const endpoint=base+'/ownership/refresh';
const rpcUrl='https://rpc.testnet.chain.robinhood.com';
async function json(url,options={}){
  const res=await fetch(url,{...options,redirect:'error',signal:AbortSignal.timeout(25000)});
  if(!res.ok)throw Error(new URL(url).hostname+' HTTP '+res.status);
  return res.json();
}
async function rpc(method,params){
  const data=await json(rpcUrl,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({jsonrpc:'2.0',id:1,method,params})});
  if(data.error)throw Error(method+' '+data.error.message);
  return data.result;
}
const {revision,checkpoint}=await json(endpoint);
const data={revision};
try {
  data.index=await syncOwnership({chainId:d.chainId,address:d.trench,deploymentBlock:d.deploymentBlock},rpc,{previous:checkpoint,chunkSize:2000,maxBlocks:20000,maxLogs:2000});
} catch(error){if(error.code!=='CHECKPOINT_REORG')throw error;data.reorg=true;}
if(!data.reorg){
  const proof=await genesisRecord(new Request(base+'/genesis'),{STRATA_GENESIS_RPC_URL:rpcUrl,STRATA_GENESIS_TRENCH:d.trench,STRATA_GENESIS_RESIDENT:d.resident});
  assert.equal(proof.status,200,'paired custody');
  data.proof=await proof.json();
  const jwks=await json('https://token.actions.githubusercontent.com/.well-known/jwks');
  data.keys=jwks.keys.filter(k=>k.kty==='RSA').map(({kid,kty,n,e})=>({kid,kty,n,e}));
}
const body=JSON.stringify(data);
const audience='trenches-field-genesis-index:'+createHash('sha256').update(body).digest('hex');
const tokenUrl=new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
tokenUrl.searchParams.set('audience',audience);
const {value}=await json(tokenUrl,{headers:{Authorization:'bearer '+process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}});
console.log(await json(endpoint,{method:'POST',headers:{'x-strata-identity':'Bearer '+value,'content-type':'application/json'},body}));
if(!data.reorg){
  const asset=data.index.assets.find(a=>a.tokenId==='1');
  if(asset){
    const result=await json(base+'/ownership?collection=genesis&holder='+asset.owner);
    assert.equal(result.state,'candidate-only');
    assert.ok(result.assets.some(a=>a.tokenId==='1'&&a.owner===asset.owner));
    console.log('Discovery verified at',result.block);
  }
  const served=await json(base+'/genesis');
  assert.equal(served.blockHash,data.proof.blockHash);
  console.log('Custody verified at',served.block);
}
