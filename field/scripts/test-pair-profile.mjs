import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {catalogueParts,residentBirth,residentPlate,supply,trenchPlate} from '../web/pair-profile.mjs';
import {census} from '../web/pair-census.mjs';
import {composeScene,readMethod} from '../web/cut-room-tools.mjs';
import {prompts} from '../web/commission-briefs.mjs';

test('published frequencies, SVG uniqueness and bytecode limits match all 8,000 plates',()=>{
  for(const [kind,build] of [['trench',trenchPlate],['resident',residentPlate]]){
    const counts={},images=new Set();
    for(let id=1;id<=supply;id++){
      const plate=build(id),[prefix,svgStem]=catalogueParts(plate);
      const packetSize=128+[prefix,svgStem].reduce((n,x)=>n+32*Math.ceil(Buffer.byteLength(x)/32),0);
      assert.ok(packetSize<=24575,kind+' '+id);
      assert.equal(svgStem+'</svg>',plate.svg);
      images.add(createHash('sha256').update(plate.svg).digest('hex'));
      for(const {trait_type,value} of plate.attributes){
        const values=counts[trait_type]??={};values[value]=(values[value]??0)+1;
      }
    }
    assert.deepEqual(counts,census[kind]);assert.equal(images.size,supply);
  }
});
test('all four working habits can change what the same resident does at the same bench',()=>{
  const maker=residentBirth(2),role=maker.craft.name.toLowerCase();
  for(const method of ['exchange','graft','overprint','sequence']){
    let influenced=false;
    for(let round=1;round<=24&&!influenced;round++){
      const plan={fieldRound:round,prompt:prompts[round%prompts.length],decisionSeed:maker.id,seats:[{character:role,editionId:3}]};
      const base=readMethod(composeScene(role,{},plan));
      plan.seats[0].preferredMethod=method;
      const result=readMethod(composeScene(role,{},plan));influenced=base!==result&&result===method;
    }
    assert.ok(influenced,method);
  }
});
