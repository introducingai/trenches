// The v1 interpreter reconstructs an archived round from its data snapshot.
import runtime from './theme-runtime-v1.json' with {type:'json'};
import { makeThemeRegistry, fingerprint } from './theme-registry.mjs';
import { buildThemeRound, judgeThemeRound } from './theme-game.mjs';

const receiptSchema='trenches/theme-trial/1';
const engine='trenches/theme-engine/1';
export const runtimeSha256=fingerprint(runtime);
export function themeRef(record){return record.version===1?record.id:record.id+'@'+record.version;}
export function themeRuleOptions(bundle,seed){
  if(bundle.theme.interaction?.halfway!=='visitor-choice')return undefined;
  const rules=bundle.theme.rules,n=rules.length;
  if(n<2)throw Error('An interactive halfway needs two rules.');
  const first=seed%n,step=1+(Math.floor(seed/n)%(n-1));
  return [rules[first],rules[(first+step)%n]].map(({id,text})=>({id,text}));
}
export function describeThemeRecord(record) {
  const {id,version,title,description,author,editor,origin}=record;
  return {id,ref:themeRef(record),version,title,author,...(description?{description}:{}),...(editor?{editor}:{}),...(origin?{origin}:{})};
}

export function restoreThemeBundle(snapshot,bundleHash) {
  if(snapshot?.schema!=='trenches/theme-bundle/1'||fingerprint(snapshot.pins)!==bundleHash)
    throw Error('Archived component fingerprint mismatch.');
  const states=Object.fromEntries(snapshot.objects.map(o=>[o.kind+'/'+o.id+'@'+o.version,'retired']));
  return makeThemeRegistry({objects:snapshot.objects,states}).replay(snapshot.pins);
}

export function themeRecord(row,bundle,round,picks) {
  const ballot=judgeThemeRound(bundle,round,picks);
  const theme={...describeThemeRecord(bundle.theme),stage:row.stage};
  const brief=bundle.theme.briefs.find(b=>b.id===round.briefId);
  if(!brief)throw Error('Recorded brief is unavailable.');
  const entries=round.entries.map(e=>{
    const scene=brief.scenes.find(s=>s.id===e.sceneId);
    const loadout=bundle.loadouts.find(l=>themeRef(l)===e.loadoutId);
    if(!scene||!loadout)throw Error('The entry is missing a registered author or loadout.');
    return {...e,credits:{theme:theme.author,scene:scene.author??theme.author,loadout:loadout.author}};
  });
  const inputs=JSON.parse(row.inputs),offers=themeRuleOptions(bundle,inputs.seed);
  if(offers&&(!offers.some(o=>o.id===round.ruleId)||inputs.ruleId!==round.ruleId))
    throw Error('The halfway instruction was not selected from this commission’s offers.');
  return {schema:receiptSchema,engine,runtimeSha256,id:row.id,trialRound:row.seq,theme,
    inputs,...(offers?{halfwayChoice:{mode:'visitor-choice',offers,chosen:round.ruleId}}:{}),bundleSha256:row.bundleHash,pins:bundle.pins,
    briefId:round.briefId,brief:round.brief,ruleId:round.ruleId,rule:round.rule,entries,...ballot};
}
export async function sealThemeRecord(record) {
  const bytes=new TextEncoder().encode(JSON.stringify(record));
  const digest=await crypto.subtle.digest('SHA-256',bytes);
  return {record,receiptSha256:'0x'+Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')};
}

export async function verifyThemeReceipt(saved,snapshot) {
  const r=saved?.record;
  if(r?.schema!==receiptSchema||r.engine!==engine||r.runtimeSha256!==runtimeSha256||saved.receiptSha256!==(await sealThemeRecord(r)).receiptSha256)
    throw Error('The stored theme receipt failed its seal.');
  const bundle=restoreThemeBundle(snapshot,r.bundleSha256);
  const guest=r.votes.filter(v=>v.seat==='guest');
  if(guest.length!==1)throw Error('The stored theme receipt has no unique visitor ballot.');
  const row={id:r.id,seq:r.trialRound,stage:r.theme.stage,bundleHash:r.bundleSha256,inputs:JSON.stringify(r.inputs)};
  const reconstructed=themeRecord(row,bundle,buildThemeRound(bundle,r.inputs,'revised'),guest[0].picks);
  if(JSON.stringify(reconstructed)!==JSON.stringify(r))throw Error('The stored print, credit or verdict does not replay.');
  return true;
}

