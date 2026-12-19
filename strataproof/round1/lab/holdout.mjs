// Independent fixture used only after profile selection. It has its own palette, geometry,
// timing, parity texture and occluding objects. Once published this is an open replay case.
export function heldOutClip() {
  const width=29, height=21, frames=11, fps=9;
  const paletteRGB=Uint8Array.from([18,20,31, 54,77,125, 74,187,177, 226,232,199, 238,164,101, 185,75,112]);
  const indices=new Uint8Array(width*height*frames);
  for (let t=0;t<frames;t++) for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    let ink=(x+2*y)%11===0 ? 1 : 0;
    if (y>=5 && y<=15 && y%5===0 && x>=3 && x<=25) ink=2;
    if ((x===4 || x===23) && y>=3 && y<18) ink=3;
    if ((x-4-t)**2 + (y-9)**2<=13) ink=4;
    if (x>12 && Math.abs(x+y-(26+t%6))<2) ink=5;
    indices[(t*height+y)*width+x]=ink;
  }
  return {id:'unseen-pendulum',width,height,frames,fps,paletteRGB,indices};
}
