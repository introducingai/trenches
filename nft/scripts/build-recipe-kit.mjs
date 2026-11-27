// Rebuild the Solidity stamp table after editing the shared artwork, then run the parity test.
import fs from 'node:fs';
import {papers,inks,cuts,startSvg,ticks} from '../../field/web/original-kit.mjs';
const quote=s=>JSON.stringify(s);
function table(name,values,base=0) {
  return '    function '+name+'(uint256 n) internal pure returns(string memory) {\n'+values.map((s,i)=>'        if(n=='+(i+base)+') return '+quote(s)+';').join('\n')+'\n        revert UnknownInkOrCut();\n    }\n';
}
const body='// SPDX-License-Identifier: Apache-2.0\npragma solidity 0.8.30;\n\n// Generated from field/web/original-kit.mjs by scripts/build-recipe-kit.mjs.\nlibrary OriginalCuts {\n    error UnknownInkOrCut();\n    string internal constant SHEET='+quote(startSvg)+';\n    string internal constant TICKS='+quote(ticks)+';\n'+table('paper',papers)+table('ink',inks)+table('cut',cuts.map(c=>c.svg),1)+'}\n';
const target=new URL('../contracts/OriginalCuts.sol',import.meta.url);
if(process.argv.includes('--check')){
  if(fs.readFileSync(target,'utf8')!==body)throw Error('Rebuild the Solidity original cut table.');
}else fs.writeFileSync(target,body);
