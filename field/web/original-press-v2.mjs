import {papers,inks,cuts,startSvg,ticks} from './original-kit-v2.mjs';

export const kitVersion='trenches/relief-press/2';
const byte=(value,label)=>{
  if(!Number.isInteger(value)||value<0||value>255)throw Error('Invalid '+label);
  return value;
};

function pageBounds(layer) {
  return [layer.x,layer.y,layer.width,layer.kind==='text'?layer.size+3:layer.height];
}
const overlap=([x,y,w,h],[a,b,c,d])=>x<a+c && a<x+w && y<b+d && b<y+h;
function validate({paper,layers}) {
  if(!Number.isInteger(paper)||paper<0||paper>=papers.length||!Array.isArray(layers)||!layers.length||layers.length>12)throw Error('Invalid paper or layer count');
  let words=0,stamps=0;
  for(const [index,l] of layers.entries()){
    if(l.kind!=='text'&&l.kind!=='cut')throw Error('Unknown print layer');
    for(const key of ['ink','x','y','width'])byte(l[key],key);
    if(l.ink>=inks.length||l.width===0)throw Error('Unknown ink or width');
    if(l.kind==='text'){
      byte(l.size,'type size');
      if(l.size<7||l.size>32||typeof l.text!=='string'||!l.text.trim()||l.text.length>40)throw Error('Invalid lettering');
      if(!/^[ -~]+$/.test(l.text)||/[<>&]/.test(l.text))throw Error('Unsupported lettering');
      if(l.width*5<2*l.size*l.text.length)throw Error('Lettering too narrow to read');
      words++;
    }else{
      byte(l.asset,'block');byte(l.height,'height');
      if(l.asset<1||l.asset>cuts.length||!l.height||typeof l.flip!=='boolean')throw Error('Unknown or empty block');
      if(l.crop!==undefined&&l.crop!=='left'&&l.crop!=='right')throw Error('Unknown block crop');
      stamps++;
    }
    const box=pageBounds(l);
    if(l.x+l.width>240||l.y+box[3]>240)throw Error('Layer outside the paper');
    for(let j=0;j<index;j++){
      if((l.kind==='text'||layers[j].kind==='text')&&overlap(box,pageBounds(layers[j])))throw Error('Obstructed lettering');
    }
  }
  if(!words||!stamps)throw Error('A print needs a block and lettering');
  return {paper,layers};
}

export function encodeRecipe(print){
  const {paper,layers}=validate(print);
  const values=[2,paper,layers.length];
  for(const l of layers){
    if(l.kind==='text') values.push(3,l.size,l.ink,l.x,l.y,l.width,l.text.length,...Array.from(l.text,c=>c.charCodeAt(0)));
    else {
      const tag=l.crop==='left'?4:l.crop==='right'?6:1;
      values.push(tag+Number(l.flip),l.asset,l.ink,l.x,l.y,l.width,l.height);
    }
  }
  return '0x'+values.map(n=>n.toString(16).padStart(2,'0')).join('');
}
export function decodeRecipe(hex){
  if(typeof hex!=='string'||!/^0x(?:[0-9a-fA-F]{2}){3,567}$/.test(hex))throw Error('Malformed recipe bytes');
  const raw=Uint8Array.from(hex.slice(2).match(/../g),x=>parseInt(x,16));
  const [version,paper,count]=raw;
  if(version!==2||count<1||count>12)throw Error('Unsupported print header');
  const layers=[];let p=3;
  for(let i=0;i<count;i++){
    if(p+7>raw.length)throw Error('Truncated layer');
    const [tag,arg,ink,x,y,width,last]=raw.subarray(p,p+7);p+=7;
    if(tag===3){
      if(last>40||p+last>raw.length)throw Error('Truncated lettering');
      layers.push({kind:'text',size:arg,ink,x,y,width,text:String.fromCharCode(...raw.subarray(p,p+last))});p+=last;
    }else{
      if(![1,2,4,5,6,7].includes(tag))throw Error('Unknown layer tag');
      const cut={kind:'cut',asset:arg,ink,x,y,width,height:last,flip:[2,5,7].includes(tag)};
      if(tag>=4)cut.crop=tag>=6?'right':'left';
      layers.push(cut);
    }
  }
  if(p!==raw.length)throw Error('Trailing recipe bytes');
  return validate({paper,layers});
}
export function renderRecipe(recipeHex){
  const {paper,layers}=decodeRecipe(recipeHex);
  let out=startSvg+'<rect width="240" height="240" fill="'+papers[paper]+'"/>'+ticks;
  for(const l of layers){
    if(l.kind==='text'){
      out+='<text x="'+l.x+'" y="'+(l.y+l.size)+'" fill="'+inks[l.ink]+'" font-family="monospace" font-weight="bold" font-size="'+l.size+'" textLength="'+l.width+'" lengthAdjust="spacingAndGlyphs">'+l.text+'</text>';
    }else{
      // Use ordinary SVG transforms so the block also lands correctly in SVG-to-PDF viewers.
      const scale=l.crop?' scale(.03125 .015625)':' scale(.015625)';
      const offset=l.crop==='right'?' translate(-32 0)':'';
      const clip=l.crop?' clip-path="url(#'+(l.crop==='left'?'pl':'pr')+')"':'';
      out+='<g transform="translate('+l.x+' '+l.y+') scale('+l.width+' '+l.height+')'+scale+offset+'"><g'+clip+'><g color="'+inks[l.ink]+'"'+(l.flip?' transform="translate(64 0) scale(-1 1)"':'')+'>'+cuts[l.asset-1].svg+'</g></g></g>';
    }
  }
  return out+'</svg>';
}

// Controlled human-study twin: remove only the guide plate; all other layer bytes and inks survive.
export function renderStudyPrint(hex,{guides=true}={}) {
  if(guides)return renderRecipe(hex);
  const page=decodeRecipe(hex);
  const layers=page.layers.filter(l=>l.kind!=='cut'||l.asset<13||l.asset>16);
  return renderRecipe(encodeRecipe({...page,layers}));
}
