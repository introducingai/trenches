// A synthetic calibration card, with gradients, fine outlines and a transparent margin.
export function calibrationCard() {
  const width=96,height=80,data=new Uint8ClampedArray(width*height*4);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++){
    const i=(y*width+x)*4;
    const distance=(x-47)*(x-47)+(y-38)*(y-38);
    data[i]=(x*9+y*3)%256;
    data[i+1]=distance<500?34:Math.floor(y*255/height);
    data[i+2]=distance>520&&distance<640?10:Math.floor(x*255/width);
    data[i+3]=x<2||y<3||x>93?0:distance>700&&distance<740?100:255;
  }
  return {width,height,data};
}
