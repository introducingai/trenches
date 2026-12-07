import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createCampaignHandler} from './runtime.mjs';

const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const engineHash = '4ffe086f32789e593ff6ba2c556fb6110299152672253f9fe04b24ad76ad540d';
export const campaign = 'strata.press.studio-pilot.2026-12-07.v1';

export async function buildFleetExpression(projectRoot) {
  // Reuse the existing solver/checker exactly while keeping Node-only filesystem
  // and CLI imports out of the Worker. The hash pins every copied definition.
  const path = resolve(projectRoot,'engine/batch-contest.mjs');
  const source = await readFile(path,'utf8');
  if (sha(source) !== engineHash) throw Error('Studio pilot engine differs from its pinned release');
  const start = source.indexOf('function indexTasks(');
  const end = source.indexOf('export function proposeBatch(');
  if (start < 0 || end <= start) throw Error('Missing portable batch engine block');
  const core = source.slice(start,end).replace(/^export /gm,'');
  const {commissionFor} = await import(pathToFileURL(path));
  const jobs = Array.from({length:7}, (_,index) => {
    const ordinal = index+1;
    const seed = sha(campaign+'/'+ordinal);
    // The legacy engine uses a special introductory problem for round 1.
    const problem = commissionFor({round:ordinal+3,seed});
    return {ordinal,problem,commissionHash:sha(JSON.stringify(problem))};
  });
  const config = {id:campaign,engineHash,job:'batch-scheduling',metric:'unsigned authorizations',startsAt:'2026-12-07T12:00:00.000Z',
    openingUtcHour:12,localOpening:'09:00 America/Sao_Paulo',jobs};
  config.rulesSha256 = sha(JSON.stringify(config));
  return `(()=>{\n${core}\nreturn (${createCampaignHandler.toString()})(${JSON.stringify(config)}, {searchPlans,checkPlan,certifyMinimum});\n})()`;
}
