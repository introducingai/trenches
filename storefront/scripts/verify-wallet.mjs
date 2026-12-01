import assert from 'node:assert/strict';
import {walletChooser} from '../public/wallet.mjs';

class Element {
  children = [];
  controls = new Map();
  append(child) { this.children.push(child); }
  replaceChildren() { this.children = []; }
  setAttribute() {}
  querySelector(selector) {
    if (!this.controls.has(selector)) this.controls.set(selector, new Element());
    return this.controls.get(selector);
  }
  showModal() { this.open = true; }
  close() { this.open = false; }
  getBoundingClientRect() { return {left:100,top:100,right:300,bottom:300}; }
}
globalThis.document = {createElement: () => new Element(), body: new Element()};
globalThis.sessionStorage = new Map();
const win = new EventTarget();
let navigated;
win.location={assign:path=>{navigated=path}};
const calls = [];
const account = '0x' + '1'.repeat(40);
for (const name of ['Pelagus','Rabby']) {
  const provider = {request: async ({method}) => { calls.push([name,method]); return [account]; }};
  if (name === 'Pelagus') win.ethereum = provider;
  win.addEventListener('eip6963:requestProvider', () => {
    const event = new Event('eip6963:announceProvider');
    event.detail = {info:{name,uuid:name,rdns:name},provider};
    win.dispatchEvent(event);
  });
}
const trigger = new Element();
let connected;
walletChooser(win,trigger,address => { connected = address; });
trigger.onclick();
const dialog = document.body.children[0];
const buttons = dialog.querySelector('.wallet-options').children;
assert.deepEqual(buttons.map(b => b.textContent),['Pelagus','Rabby']);
assert.deepEqual(calls,[]);
const pointerAt = x => ({target:dialog,clientX:x,clientY:150,isPrimary:true,button:0,pointerId:1});
dialog.onpointerdown(pointerAt(150));
dialog.onpointerup(pointerAt(20));
dialog.onclick(pointerAt(20));
assert.equal(dialog.open,true,'dragging out of the chooser should keep it open');
dialog.onpointerdown(pointerAt(20));
dialog.onpointerup(pointerAt(20));
dialog.onclick(pointerAt(20));
assert.equal(dialog.open,false,'the backdrop should dismiss the chooser');
assert.deepEqual(calls,[],'dismissal must not request provider access');
trigger.onclick();
await dialog.querySelector('.wallet-options').children[1].onclick();
assert.deepEqual(calls,[['Rabby','eth_requestAccounts']]);
assert.equal(connected,account);
assert.equal(dialog.open,false);
trigger.onclick();
assert.equal(navigated,'./profile.html');
assert.equal(calls.length,1);
console.log('Multi-provider wallet regression passed');
