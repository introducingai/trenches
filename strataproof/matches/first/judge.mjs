import {readFile} from 'node:fs/promises';
import {decodeStill} from './entries/reader.mjs';
const [path,source,width,height]=process.argv.slice(2);
const decoded=await decodeStill(await readFile(path));
if(decoded.width!==Number(width)||decoded.height!==Number(height)||!Buffer.from(decoded.rgb).equals(await readFile(source)))throw Error('SSP1 pixel or dimension mismatch');
