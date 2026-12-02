import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readRegisteredPair} from '../scripts/portfolio-reader.mjs';
import {resolvePair} from '../../storefront/public/portfolio-policy.mjs';
const a=n=>'0x'+String(n).repeat(40);
const registration={trench:{address:a(1),chainId:46630,tokenId:1,transferable:true},resident:{address:a(2),chainId:46630,tokenId:1,transferable:false}};
function fixture({holder=a(4),chain=46630n,parent=a(1),custodian=a(3),binding=[46630n,a(1),1n],locked=true,controller=holder,reorg=false,code='0x01'}={}){
 const provider={getNetwork:async()=>({chainId:chain}),getBlock:async tag=>({number:42,hash:tag===42&&reorg?'0x'+'b'.repeat(64):'0x'+'a'.repeat(64)}),getCode:async(_,tag)=>{assert.equal(tag,42);return code;}};
 const values={[a(1)]:{ownerOf:holder,resident:a(2),desk:a(3)},[a(2)]:{ownerOf:custodian,trench:parent,locked},[a(3)]:{token:binding,owner:controller}};
 const makeContract=address=>Object.fromEntries(Object.entries(values[address]).map(([key,value])=>[key,async(...args)=>{assert.equal(args.at(-1).blockTag,42);return value;}]));
 return ()=>readRegisteredPair(provider,registration,makeContract);
}
test('same-block pair proof resolves ownership after sale',async()=>{
 const before=await fixture()();
 assert.equal(resolvePair(registration,before,a(4)).state,'confirmed');
 const after=await fixture({holder:a(5)})();
 assert.equal(resolvePair(registration,after,a(4)).state,'not-owned');
 assert.equal(resolvePair(registration,after,a(5)).state,'confirmed');
});
test('rejects wrong chain, parent, custodian, binding, lock, controller, missing code and reorg',async()=>{
 for(const options of [{chain:1n},{parent:a(6)},{custodian:a(6)},{binding:[46630n,a(1),2n]},{locked:false},{controller:a(6)},{code:'0x'},{reorg:true}])await assert.rejects(fixture(options));
});
