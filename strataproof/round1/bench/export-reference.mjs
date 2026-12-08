import {writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {roundOneSpec,fixtureFrames,rgbaFrames} from '../science/round-one.mjs';

const reference = {
  schema:'strata.motion.rgba/1',
  size:[roundOneSpec.width,roundOneSpec.height],
  frames:roundOneSpec.frameCount,
  fps:roundOneSpec.fps,
  format:'Concatenated RGBA8 pixels, left to right, top to bottom, frames in order. Base64 is transport only.',
  clips:[]
};
for(const clip of roundOneSpec.clips) {
  const palette = Buffer.from(clip.colors.join(''),'hex');
  const rgba = Buffer.from(rgbaFrames(fixtureFrames(clip.id),palette));
  const sha = createHash('sha256').update(rgba).digest('hex');
  if (sha !== clip.rgbaSha256) throw Error('Frame reference changed for '+clip.id);
  reference.clips.push({id:clip.id,rgbaSha256:sha,rgbaBase64:rgba.toString('base64')});
}
if (!process.argv[2]) throw Error('Usage: node bench/export-reference.mjs reference.json');
await writeFile(process.argv[2],JSON.stringify(reference)+'\n');
