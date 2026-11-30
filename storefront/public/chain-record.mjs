import {canaries} from './market-data.mjs';

const reader = 'https://the-trenches-field-rehearsal.z3c4.chatgpt.site/api/ecosystem/canary/';
const explorer = 'https://robinhoodchain.blockscout.com';
const contracts = {
  trench:'0x48da102f2be749e409f3666a2e2e2d0710b9d82c',
  resident:'0xe8e7f47fc9e775e7bddff24f57b17aa951f16e95'
};

function element(tag, text) {
  const node=document.createElement(tag);
  if (text) node.textContent=text;
  return node;
}
function explorerLink(label,path) {
  const a=element('a',label);
  a.href=explorer+path;a.target='_blank';a.rel='noopener noreferrer';
  return a;
}
class ChainRecord extends HTMLElement {
  connectedCallback(){
    if(this.firstElementChild)return;
    const kind=this.dataset.kind;
    if(!Object.hasOwn(contracts,kind))return;
    const wrap=element('div');
    wrap.className='chain-record-body';
    const button=element('button','Read '+(kind==='trench'?'Trench':'Resident')+' from chain');
    button.type='button';
    const status=element('p');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
    const details=element('div');
    button.addEventListener('click',async()=>{
      status.textContent='Reading Robinhood Chain…';button.disabled=true;
      try{
        const res=await fetch(reader+kind,{credentials:'omit',signal:AbortSignal.timeout(22000)});
        if(!res.ok)throw Error();
        const r=await res.json();
        if(r.chainId!==4663 || r.contract!==contracts[kind] || r.tokenId!=='1' || !/^0x[0-9a-f]{40}$/.test(r.owner) ||
           !/^\d+$/.test(r.block) || typeof r.locked!=='boolean' || !/^data:image\/svg\+xml;base64,/.test(r.image))throw Error();
        const img=element('img');img.src=r.image;img.alt='Current '+kind+' #1 artwork from tokenURI';
        img.style.cssText='display:block;width:100%;max-width:32rem;height:auto;margin:.8rem 0';
        const ownership=element('p');ownership.append('Holder ',explorerLink(r.owner.slice(0,6)+'…'+r.owner.slice(-4),'/address/'+r.owner));
        const proof=element('p');proof.append(explorerLink('Block '+BigInt(r.block).toLocaleString('en-US'),'/block/'+r.block),' · '+(r.locked?'Wallet-bound':'Transferable'));
        details.replaceChildren(img,ownership,proof);
        status.textContent='Current contract artwork and ownership';button.textContent='Refresh chain record';
      }catch{
        const saved=canaries.find(record=>record.kind===kind);
        const img=element('img');
        img.src=saved.imageUrl;img.alt='Archived '+kind+' artwork at block '+saved.imageBlock;
        img.style.cssText='display:block;width:100%;max-width:32rem;height:auto;margin:.8rem 0';
        const proof=element('p');
        proof.append(explorerLink('Recorded block '+saved.imageBlock.toLocaleString('en-US'),'/block/'+saved.imageBlock),
          ' · ',explorerLink('Open the contract record','/token/'+contracts[kind]+'/instance/1'));
        status.textContent='Live read unavailable. Showing the verified artwork from the first mark.';
        details.replaceChildren(img,proof);button.textContent='Retry live read';
      }finally{button.disabled=false}
    });
    wrap.append(button,status,details);this.append(wrap);
  }
}
customElements.define('strata-chain-record',ChainRecord);
