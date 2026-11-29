// Build immutable texture masters from the original game kit. Only run from Node.
import {createHash} from 'node:crypto';
import {readFile, writeFile, readdir, mkdir} from 'node:fs/promises';
import {dirname, join, relative, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {deflateSync,inflateSync} from 'node:zlib';
import sharp from 'sharp';

const target=fileURLToPath(new URL('.',import.meta.url));
const publicDir=dirname(target.replace(/[\\/]$/,''));
const kit=join(target,'scene-kit-v1');
const manifestPath=join(target,'scene-textures-v1.json');
const refresh=process.argv.includes('--freeze');
const hash=value=>createHash('sha256').update(value).digest('hex');
if(sharp.versions.sharp!=='0.34.5')throw Error('The v1 kit preparation requires sharp 0.34.5.');
sharp.simd(false);
const records=refresh?{}:JSON.parse(await readFile(manifestPath,'utf8'));
async function scan(dir) {
  const entries=await readdir(dir,{withFileTypes:true});
  const paths=[];
  for(const entry of entries.sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0)){
    const child=join(dir,entry.name);
    if(entry.isDirectory())paths.push(...await scan(child));
    else if(/\.(?:png|webp|jpe?g|svg)$/i.test(entry.name))paths.push(child);
  }
  return paths;
}
const svgPackPath=join(target,'scene-svg-v1.bin');
const svgPack=refresh?null:await readFile(svgPackPath);
const svgSlices=[];
const seen=new Set();
let svgOffset=0,total=0;
for(const path of await scan(join(publicDir,'assets'))) {
  const url='/'+relative(publicDir,path).split('\\').join('/');
  const input=await readFile(path);
  const sourceSha256=hash(input);
  if(!refresh && !records[url])continue; // A newly uploaded image requires a versioned asset registration.
  if(!refresh && records[url].sourceSha256!==sourceSha256)throw Error('Changed v1 game asset: '+url);
  seen.add(url);
  const isSvg=extname(path)==='.svg';
  const record=records[url];
  const output=join(kit,url+'.rgba');
  let packed;
  if(!refresh && isSvg){
    // Embedded SVG <text> depends on fontconfig. Preserve its witnessed pixels across build hosts.
    packed=svgPack.subarray(record.svgOffset,record.svgOffset+record.svgLength);
  }else{
    if(!refresh){
      try {
        const existing=await readFile(output);
        if(hash(inflateSync(existing))===record.pixelsSha256)packed=existing;
      } catch { /* Restore missing or damaged generated files. */ }
    }
    if(!packed){
      const raster=sharp(input,{density:isSvg?192:72,limitInputPixels:40000000}).rotate()
        .resize(1080,1080,{fit:'inside',withoutEnlargement:true}).toColourspace('srgb').ensureAlpha().raw();
      const {data,info}=await raster.toBuffer({resolveWithObject:true});
      const header=Buffer.alloc(4);
      header.writeUInt16BE(info.width);header.writeUInt16BE(info.height,2);
      const plain=Buffer.concat([header,data]);
      packed=deflateSync(plain,{level:9});
      if(refresh)records[url]={sourceSha256,pixelsSha256:hash(plain)};
    }
  }
  if(hash(inflateSync(packed))!==records[url].pixelsSha256)throw Error('V1 texture differs from frozen master: '+url);
  if(refresh && isSvg){
    Object.assign(records[url],{svgOffset,svgLength:packed.length});
    svgSlices.push(packed);svgOffset+=packed.length;
  }
  await mkdir(dirname(output),{recursive:true});
  await writeFile(output,packed); total+=packed.length;
}
for(const url of Object.keys(records))if(!seen.has(url))throw Error('Missing original v1 game asset: '+url);
if(refresh){
  await writeFile(manifestPath,JSON.stringify(records,null,2)+'\n');
  await writeFile(svgPackPath,Buffer.concat(svgSlices));
}
console.log('Prepared '+Object.keys(records).length+' v1 game textures ('+total+' bytes).');
