import * as first from './original-game.mjs';
import * as second from './original-game-v2.mjs';
import * as third from './original-game-v3.mjs';
import * as fourth from './original-game-v4.mjs';
import {renderRecipe as printFirst} from './original-press.mjs';
import {renderRecipe as printSecond} from './original-press-v2.mjs';
export const {originalRound,openingRound,originalBriefs,originalRoles,originalRules}=fourth;
function game(version){
  if(version===1 || version===undefined)return first;
  if(version===2)return second;
  if(version===3)return third;
  if(version===4)return fourth;
  throw Error('Unknown original press round version');
}
export function originalGameRound(version,options){
  const round=game(version).originalRound(options);
  // Witnesses replay the JSON field record. A tiny negative grade rounds to -0
  // in JS and is encoded as 0 by both the database and the HTTP response.
  return version===4?JSON.parse(JSON.stringify(round)):round;
}
const resultSchemas = new Map([
  ['trenches/press-result/1', 1],
  ['trenches/press-result/2', 2],
  ['trenches/press-result/3', 3],
  ['trenches/press-result/4', 4]
]);
export function resultVersion(schema){
  const version=resultSchemas.get(schema);
  if(!version)throw Error('Unknown press result schema');
  return version;
}
export function originalResult(round,picks){
  const stored=round.schema===undefined ? undefined : resultVersion(round.schema);
  if(stored!==undefined && round.version!==undefined && round.version!==stored)
    throw Error('Inconsistent press result schema');
  return game(round.version??stored).originalResult(round,picks);
}
export function renderRecipe(hex){
  if(typeof hex==='string' && hex.startsWith('0x01'))return printFirst(hex);
  if(typeof hex==='string' && hex.startsWith('0x02'))return printSecond(hex);
  throw Error('Unknown original press recipe version');
}
