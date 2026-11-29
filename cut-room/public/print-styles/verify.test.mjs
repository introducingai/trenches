import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {inflateSync} from 'node:zlib';
import {applyStyle,styleIds,encodePng,normalizeStyle} from './index.mjs';
import {calibrationCard} from './proof.mjs';

const vectors=JSON.parse(readFileSync(new URL('vectors-v1.json',import.meta.url),'utf8'));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const input=calibrationCard();
for(const vector of vectors.vectors) {
  test(vector.id+' '+vector.scope+' matches published RGBA and PNG fingerprints',()=>{
    const style={id:vector.id,version:1,seed:vectors.seed,params:{}};
    const rendered=applyStyle(input,style,{scope:vector.scope,text:vectors.text});
    assert.equal(hash(rendered.data),vector.rgbaSha256);
    assert.equal(hash(encodePng(rendered)),vector.pngSha256);
    assert.equal(hash(input.data),vectors.inputRgbaSha256);
    assert.notEqual(hash(applyStyle(input,{...style,seed:12345},{scope:vector.scope,text:vectors.text}).data),vector.rgbaSha256);
  });
}
test('strict recipe domains, including unsigned seed and bounded controls',()=>{
  function normal(seed,params={}) {return normalizeStyle({id:'spot-ink',version:1,seed,params});}
  assert.equal(normal(0xffffffff,{inks:1,offset:0}).params.offset,0);
  for(const seed of [-1,0x100000000,'1',1.5])assert.throws(()=>normal(seed));
  for(const params of [{offset:9},{inks:0},{offset:'3'},{custom:true},null])assert.throws(()=>normal(1,params));
  assert.throws(()=>normalizeStyle({id:'toString',version:1,seed:0,params:{}}));
  assert.throws(()=>normalizeStyle({id:'slogan-block',version:1,seed:0,params:{text:'A'.repeat(161)}}));
  assert.deepEqual(styleIds.length,6);
});
test('PNG samples inflate independently using the Node zlib implementation',()=>{
  const png=Buffer.from(encodePng(input));
  assert.equal(png.subarray(12,16).toString(),'IHDR');
  assert.equal(png.readUInt32BE(16),input.width);
  assert.equal(png.readUInt32BE(20),input.height);
  assert.equal(png.subarray(37,41).toString(),'IDAT');
  const raw=inflateSync(png.subarray(41,41+png.readUInt32BE(33)));
  const data=new Uint8Array(input.data.length),stride=input.width*4;
  for(let y=0;y<input.height;y++){
    assert.equal(raw[y*(stride+1)],1);
    for(let col=0;col<stride;col++){
      const i=y*stride+col;
      data[i]=raw[y*(stride+1)+1+col]+(col<4?0:data[i-4]);
    }
  }
  assert.equal(hash(data),vectors.inputRgbaSha256);
});
test('slogan text changes glyphs and stays inside the layer rectangle',()=>{
  const style={id:'slogan-block',version:1,seed:8,params:{column:100}};
  const a=applyStyle(input,style,{scope:'layer',text:'AÇÃO'});
  const b=applyStyle(input,style,{scope:'layer',text:'ACAO'});
  assert.notEqual(hash(a.data),hash(b.data));
  for(let i=0;i<2;i++)for(let y=0;y<a.height;y++)assert.equal(a.data[(y*a.width+i)*4+3],0);
});
test('each versioned definition pins its executable press and encoder dependencies', async()=>{
  const {styleDefinitions}=await import('./recipe.mjs');
  for(const def of Object.values(styleDefinitions)){
    const base=new URL('definitions/'+def.id+'-v1.mjs',import.meta.url);
    for(const [path,expected] of Object.entries(def.replay.modules)){
      assert.equal(hash(readFileSync(new URL(path,base))),expected,def.id+' '+path);
    }
  }
});
