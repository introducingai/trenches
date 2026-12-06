import {edition} from '../../field/web/edition.mjs';
import {buildRelief} from '../../field/web/relief-geometry.mjs';
import {galleryCamera} from '../../field/web/sculpture.mjs';
import {galleryPixels} from '../../field/web/relief-software.mjs';

// Build with Field's pinned esbuild: field/node_modules/.bin/esbuild storefront/scripts/relief-worker.mjs --bundle --format=esm --outfile=storefront/public/relief-worker.mjs
self.onmessage=({data:{id,width,height}})=>{
  try {
    const pixels=galleryPixels(buildRelief(edition(id)),galleryCamera(width,height));
    self.postMessage({pixels,width,height},[pixels.buffer]);
  } catch {
    self.postMessage({error:true});
  }
};
