// Freeze test materials from the real two-draft runner; output paths carry no names.
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const {execFileSync} = require('node:child_process');
const {createHash} = require('node:crypto');
const sharp = require('sharp');

const field = path.resolve(__dirname, '../field');
const roles = ['Billposter', 'Captionist', 'Splicer', 'Vandal'];
const roomBrief = 'Leave a place at the table for a missing regular.';
const makerBrief = 'Give a rumor somewhere to sleep.';
const rule = 'Make the chart the villain.';

async function saveImage(input, width) {
  const data = await sharp(input).resize({width}).webp({quality: 88, effort: 5}).toBuffer();
  const digest = createHash('sha256').update(data).digest('hex').slice(0, 20);
  const file = 'study-' + digest + '.webp';
  await fs.writeFile(path.join(field, 'web', file), data);
  return '/' + file;
}

async function runPress(dir, editionId, prompt, captions, makers) {
  await fs.mkdir(dir);
  const recipe = Object.fromEntries(makers.map(role => [role.toLowerCase(), ['', ...captions, '', prompt]]));
  const seats = makers.map(role => ({
    character: role.toLowerCase(), editionId,
    parent: {assetUrl: '/assets/memes/meme-trollface.png'}
  }));
  const commission = {
    catalogueVersion: 1,
    prompt, seats, decisionSeed: 19, fieldRound: 3, studioKit: 'goblin',
    history: {}, inherited: {motif: 'chair'}
  };
  const recipeFile = path.join(dir, 'recipe.json');
  await Promise.all([
    fs.writeFile(recipeFile, JSON.stringify(recipe)),
    fs.writeFile(path.join(dir, 'commission.json'), JSON.stringify(commission)),
    fs.writeFile(path.join(dir, 'midpoint.json'), JSON.stringify({rule}))
  ]);
  const args = [path.join(__dirname, 'compose.cjs'), dir, recipeFile];
  execFileSync(process.execPath, args, {stdio: 'inherit'});
  execFileSync(process.execPath, [...args, '--revise'], {stdio: 'inherit'});
  return Promise.all(makers.map(async role => ({
    role, print: await saveImage(path.join(dir, role.toLowerCase() + '.png'), 756)
  })));
}

async function main() {
  const {archivedEdition, planSvg} = await import('../field/web/edition.mjs');
  const scratch = await fs.mkdtemp(path.join(os.tmpdir(), 'print-study-'));
  try {
    const rooms = [];
    for (const id of [3, 3003]) {
      const model = archivedEdition(id);
      const [result] = await runPress(path.join(scratch, 'room-' + id), id, roomBrief, ['HOLD', 'THIS SEAT'], ['Billposter']);
      rooms.push({form: model.form, plan: await saveImage(Buffer.from(planSvg(model)), 540), print: result.print});
    }
    const makers = await runPress(path.join(scratch, 'makers'), 3, makerBrief, ['ROOM', 'TO LET.'], roles);
    const manifest = {roomBrief, makerBrief, rule, rooms, makers};
    await fs.writeFile(path.join(field, 'server/study-materials.mjs'),
      '// Frozen by agents/build-print-study.cjs. This answer key stays in the server bundle.\n' +
      'export const materials = ' + JSON.stringify(manifest, null, 2) + ';\n');
    console.log('Froze two plans and six revised prints for the blind study.');
  } finally {
    await fs.rm(scratch, {recursive: true, force: true});
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
