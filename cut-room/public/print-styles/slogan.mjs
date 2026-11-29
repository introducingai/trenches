// Glyph coverage is part of the definition. Runtime font substitution is impossible.
import face from './vendor/open-sans-condensed-v1.mjs';
const cache = new Map();
function glyph(char) {
  const key=Object.hasOwn(face.glyphs,char)?char:'?';
  if(!cache.has(key)) {
    const [left,top,width,height,advance,str]=face.glyphs[key];
    cache.set(key,{left,top,width,height,advance,bits:Uint8Array.from(atob(str),c=>c.charCodeAt(0))});
  }
  return cache.get(key);
}
function wordsFor(text) {
  return text.normalize('NFC').toUpperCase().trim().split(/\s+/u).filter(Boolean);
}
function widthOf(word) {
  let width=0;
  for(const char of word)width+=glyph(char).advance;
  return width;
}
function layout(words, maxWidth) {
  const space=glyph(' ').advance, lines=[];
  let line='',width=0;
  for(const word of words){
    const advance=widthOf(word);
    if(line && width+space+advance>maxWidth){lines.push(line);line='';width=0;}
    if(line){line+=' ';width+=space;}
    line+=word;width+=advance;
  }
  if(line)lines.push(line);
  return lines;
}
function chooseLines(words,width,height,leading) {
  const widths=words.map(widthOf);
  const longest=Math.max(...widths),total=widths.reduce((a,b)=>a+b,0)+glyph(' ').advance*(words.length-1);
  // Compare candidate line measures in glyph space. Maximize type size without overflow.
  let best=null;
  for(let lineCount=1;lineCount<=words.length;lineCount++){
    const lines=layout(words,Math.max(longest,Math.ceil(total/lineCount)));
    const measure=Math.max(...lines.map(widthOf));
    const scale=Math.floor(Math.min(width/Math.max(1,measure),height/(leading*lines.length))*65536);
    if(!best||scale>best.scale)best={scale,lines};
  }
  return best;
}
export function drawSlogan(dst, imageWidth, imageHeight, text, bounds, ink, leading=58, baseline=44) {
  const words=wordsFor(text);
  if(!words.length || bounds.w<1 || bounds.h<1)return;
  const {scale,lines}=chooseLines(words,bounds.w,bounds.h,leading);
  if(scale<=0)return;
  const px=n=>Math.floor((n*scale+32768)/65536);
  let top=bounds.y+Math.floor((bounds.h-px(leading*lines.length))/2);
  for(const line of lines) {
    let advance=0;
    for(const char of line){
      const g=glyph(char), x0=bounds.x+px(advance+g.left),y0=top+px(baseline+g.top);
      const w=px(advance+g.left+g.width)-px(advance+g.left),h=px(baseline+g.top+g.height)-px(baseline+g.top);
      for(let dy=0;dy<h;dy++){
        const y=y0+dy; if(y<0 || y>=imageHeight || y<bounds.y || y>=bounds.y+bounds.h)continue;
        const sy=Math.floor(dy*g.height/h);
        for(let dx=0;dx<w;dx++){
          const x=x0+dx; if(x<0 || x>=imageWidth || x<bounds.x || x>=bounds.x+bounds.w)continue;
          const index=sy*g.width+Math.floor(dx*g.width/w);
          const a=(g.bits[index>>1] >> (index%2?0:4))&15;
          if(!a)continue;
          const i=4*(y*imageWidth+x);
          for(let c=0;c<3;c++)dst[i+c]=Math.floor((ink[c]*a+dst[i+c]*(15-a)+7)/15);
        }
      }
      advance+=g.advance;
    }
    top+=px(leading);
  }
}
