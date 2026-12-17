 const model=o.model
 const dusk=t.light>=2
 const haze=bell(x,y,195,65,270,53)
 const light=bell(x,y,model.light[0],model.light[1]+13,47,58)
 const shade=clamp((y-175)/235)
 const hot=R>H*1.12&&H>B*1.21&&H>106
 const gain=1-(hot?.09:.26)*shade
 R=R*gain+light*(dusk?120:60)+(229-R)*haze*.18
 H=H*gain+light*(dusk?76:39)+(201-H)*haze*.18
 B=B*gain+light*18+shade*6+(184-B)*haze*.18
