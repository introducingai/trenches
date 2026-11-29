// Run from field/. Pass the Archipelago checkout's apps/web/src directory.
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { edition } from '../web/edition.mjs';
import { buildRelief } from '../web/relief-geometry.mjs';

const directory = process.argv[2];
if (!directory) throw new Error('Supply an Archipelago apps/web/src directory');
const columns = 64, rows = 48, step = 0.11;
function sample(e) {
  const { positions, colors } = buildRelief(e);
  const heights = new Float32Array(columns * rows).fill(-Infinity);
  const pixels = Buffer.alloc(columns * rows * 4);
  for (let i = 0; i < positions.length; i += 9) {
    const [ax,ay,az,bx,by,bz,cx,cy,cz] = positions.subarray(i, i+9);
    const det = (bz-cz)*(ax-cx)+(cx-bx)*(az-cz);
    if (Math.abs(det) < 1e-9) continue;
    const gridX = x => x/step + (columns-1)/2;
    const gridZ = z => z/step + (rows-1)/2;
    for (let z = Math.max(0,Math.ceil(gridZ(Math.min(az,bz,cz)))); z <= Math.min(rows-1,Math.floor(gridZ(Math.max(az,bz,cz)))); z++) {
      for (let x = Math.max(0,Math.ceil(gridX(Math.min(ax,bx,cx)))); x <= Math.min(columns-1,Math.floor(gridX(Math.max(ax,bx,cx)))); x++) {
        const dx = (x-(columns-1)/2)*step-cx, dz = (z-(rows-1)/2)*step-cz;
        const u = ((bz-cz)*dx+(cx-bx)*dz)/det, v = ((cz-az)*dx+(ax-cx)*dz)/det;
        if (Math.min(u,v,1-u-v) < -1e-7) continue;
        const y = u*ay+v*by+(1-u-v)*cy, index=z*columns+x;
        if (y <= heights[index]) continue;
        heights[index] = y;
        pixels[index*4] = Math.max(1,Math.min(255,Math.round((y+1)*64)+1));
        for (let k=0;k<3;k++) pixels[index*4+k+1] = Math.round(Math.min(1,Math.max(0,colors[i+k]))*255);
      }
    }
  }
  return {id:e.id, form:e.form, stone:e.stone, catalogue:e.catalogueVersion, rgba:pixels.toString('base64')};
}
const data = {columns, rows, step, editions:[3,3003,1].map(id=>sample(edition(id)))};
await writeFile(join(directory, 'trenchReliefs.json'), JSON.stringify(data)+'\n');
