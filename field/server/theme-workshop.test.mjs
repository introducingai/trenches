import test from 'node:test';
import assert from 'node:assert/strict';
import {starterProposal,readProposal,proofProposal} from '../web/theme-proposal.mjs';
import {decodeRecipe} from '../web/original-press-v2.mjs';

test('every workshop example is a portable proposal producing four distinct room proofs',()=>{
  for(const kind of ['theme','template','tool','loadout','juror','kit']){
    const records=starterProposal(kind);
    const {objects,bundle}=readProposal(JSON.stringify(records));
    const {round,ballot}=proofProposal(bundle);
    const again=proofProposal(readProposal(JSON.stringify(objects)).bundle);
    assert.deepEqual({round,ballot},again);
    assert.equal(new Set(round.entries.map(e=>e.family)).size,4);
    const added=records[0];
    assert.ok(bundle.pins.some(p=>p.kind===kind&&p.id===added.id));
    if(kind==='template')assert.ok(round.entries.every(e=>e.templateId==='tide-ledger'));
    if(kind==='tool')assert.ok(round.entries.some(e=>e.halfway.alternatives.some(a=>a.id==='cancel-countersign')));
    if(kind==='loadout')assert.ok(round.entries.some(e=>e.loadoutId==='ferry-porter'));
  }
});
test('editing a scene changes its proof and fingerprint; bad JSON does not become a proof',()=>{
  const [theme]=starterProposal('theme');
  const {bundle}=readProposal(JSON.stringify(theme));
  theme.briefs[0].scenes[0].setup='THE PIER COBBLED A RECEIPT';
  const edited=readProposal(JSON.stringify(theme));
  assert.notDeepEqual(edited.bundle.pins,bundle.pins);
  const {round}=proofProposal(edited.bundle);
  assert.ok(round.entries.some(e=>decodeRecipe(e.draft).layers.some(l=>l.text==='THE PIER COBBLED A RECEIPT')));
  assert.throws(()=>readProposal('[]'));assert.throws(()=>readProposal('{'));
  assert.throws(()=>readProposal(JSON.stringify([...starterProposal('theme'),starterProposal('juror')[0]])),/not referenced/);
});
