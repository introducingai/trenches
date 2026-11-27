// Print a review sheet of all 48 new blocks in the deployed index order.
import {writeFileSync} from 'node:fs';
import {cuts,inks,papers} from '../../field/web/original-kit-v2.mjs';
const target=process.argv[2];
if(!target)throw Error('Pass the output SVG filename');
const columns=6,cellW=160,cellH=108,header=75;
const cards=cuts.slice(16).map((cut,i)=>{
  const x=(i%columns)*cellW,y=header+Math.floor(i/columns)*cellH;
  return '<g transform="translate('+x+' '+y+')"><path d="M8 1h144" stroke="#a79b80" stroke-width=".7"/><text x="10" y="17" font-size="10">'+String(i+17).padStart(2,'0')+'</text><g transform="translate(49 10) scale(1.02)" color="'+inks[1+Math.floor(i/8)%4]+'">'+cut.svg+'</g><text x="80" y="91" text-anchor="middle" font-size="12">'+cut.name+'</text></g>';
});
const h=header+8*cellH;
const svg='<svg xmlns="http://www.w3.org/2000/svg" width="'+(columns*cellW)+'" height="'+h+'" viewBox="0 0 960 '+h+'"><rect width="100%" height="100%" fill="'+papers[0]+'"/><g fill="'+inks[0]+'" font-family="monospace"><text x="12" y="35" font-size="26" font-weight="bold">The Trenches | Market plates</text><text x="12" y="58" font-size="13">Second impression  /  Original block numbers 17 through 64</text>'+cards.join('')+'</g></svg>';
writeFileSync(target,svg);
