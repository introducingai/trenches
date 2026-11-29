import spot from './definitions/spot-ink-v1.mjs';
import line from './definitions/line-pull-v1.mjs';
import spray from './definitions/stencil-spray-v1.mjs';
import stitch from './definitions/stitch-v1.mjs';
import slogan from './definitions/slogan-block-v1.mjs';
import fry from './definitions/deep-fry-v1.mjs';

export const styleDefinitions=Object.freeze(Object.fromEntries([spot,line,spray,stitch,slogan,fry].map(def=>[def.id,def])));
export const styleIds=Object.freeze(Object.keys(styleDefinitions));
const plainObject=v=>typeof v==='object'&&v!==null&&!Array.isArray(v)&&(Object.getPrototypeOf(v)===Object.prototype||Object.getPrototypeOf(v)===null);
export function normalizeStyle(style) {
  if(!plainObject(style)||typeof style.id!=='string'||!Object.hasOwn(styleDefinitions,style.id)||style.version!==1||
    !Number.isInteger(style.seed)||style.seed<0||style.seed>0xffffffff)
    throw new RangeError('Unsupported print style, version or seed.');
  if(Object.keys(style).some(k=>!['id','version','seed','params'].includes(k)))throw new RangeError('Unknown style field.');
  const def=styleDefinitions[style.id],input=style.params===undefined?{}:style.params;
  if(!plainObject(input))throw new TypeError('Style params must be an object.');
  const params={};
  for(const key of Object.keys(input)){
    if(!Object.hasOwn(def.integers,key)&&!Object.hasOwn(def.enums??{},key)&&!(key==='text'&&def.text))
      throw new RangeError('Unknown style parameter: '+key);
  }
  for(const [key,[defaultValue,min,max]] of Object.entries(def.integers)){
    const value=Object.hasOwn(input,key)?input[key]:defaultValue;
    if(!Number.isInteger(value)||value<min||value>max)throw new RangeError('Invalid '+key+' setting.');
    params[key]=value;
  }
  for(const [key,options] of Object.entries(def.enums??{})){
    const value=Object.hasOwn(input,key)?input[key]:options[0];
    if(!options.includes(value))throw new RangeError('Invalid '+key+' option.');
    params[key]=value;
  }
  if(def.text && Object.hasOwn(input,'text')){
    if(typeof input.text!=='string'||input.text.length>def.text.max)throw new RangeError('Invalid slogan.');
    params.text=input.text;
  }
  return {id:def.id,version:def.version,seed:style.seed,params};
}
