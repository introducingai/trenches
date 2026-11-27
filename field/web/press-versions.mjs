import * as first from './original-game.mjs';
import * as second from './original-game-v2.mjs';
import {renderRecipe as printFirst} from './original-press.mjs';
import {renderRecipe as printSecond} from './original-press-v2.mjs';
export const {originalRound,originalBriefs,originalRoles,originalRules}=second;
function game(version){
  if(version===1 || version===undefined)return first;
  if(version===2)return second;
  throw Error('Unknown original press round version');
}
export const originalGameRound=(version,options)=>game(version).originalRound(options);
export function originalResult(round,picks){
  const schema=round.schema;
  const stored=schema===undefined?undefined:schema==='trenches/press-result/1'?1:schema==='trenches/press-result/2'?2:0;
  if(stored===0 || (stored!==undefined && round.version!==undefined && round.version!==stored))throw Error('Unknown or inconsistent press result schema');
  return game(round.version??stored).originalResult(round,picks);
}
export function renderRecipe(hex){
  if(typeof hex==='string' && hex.startsWith('0x01'))return printFirst(hex);
  if(typeof hex==='string' && hex.startsWith('0x02'))return printSecond(hex);
  throw Error('Unknown original press recipe version');
}
