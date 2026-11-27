/* Build the private rehearsal's contact sheet from the game's actual kit. */
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const sharp = require('sharp');
const root = path.resolve(__dirname, '..');
async function build(kitName,filename) {
  const game = path.join(root, 'cut-room');
  const web = path.join(root, 'field/web');
  const catalog = await import(pathToFileURL(path.join(game, 'lib/game/demo.ts')));
  const kit = catalog[kitName];
  const tile = 240, columns = 8, layers = [], materials = [];
  for (const item of kit.assets) {
    const source = path.join(game, 'public', item.assetUrl);
    const bytes = await sharp(source).resize(tile, tile, {fit:'fill'}).png().toBuffer();
    const index = materials.length;
    layers.push({input:bytes, left:index % columns * tile, top:Math.floor(index / columns) * tile});
    const {width, height} = await sharp(source).metadata();
    materials.push({id:item.id, name:item.name, category:item.category, url:item.assetUrl, index, aspect:+(width/height).toFixed(3)});
  }
  const height = Math.ceil(materials.length / columns) * tile;
  await sharp({create:{width:tile*columns,height,channels:4,background:'#00000000'}})
    .composite(layers).webp({quality:82,alphaQuality:95}).toFile(path.join(web,filename+'.webp'));
  const rows = materials.map(m => '  ' + JSON.stringify(m));
  await fs.writeFile(path.join(web,filename+'.mjs'), '// Generated from the original '+kit.name+' kit by agents/build-studio-kit.cjs.\n' +
    'export const tile = '+tile+', columns = '+columns+';\nexport const materials = [\n'+rows.join(',\n')+'\n];\n');
}
Promise.all([build('CHAIN_GOBLIN_KIT','studio-kit'),build('DEMO_KIT','office-kit')]).catch(error=>{console.error(error);process.exitCode=1;});
