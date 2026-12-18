 if(o.model.trace==='Minerals'&&seam){
 const hue=tint(o.vein,"d3ffe4",.26)
 for(let j=0;j<n;j++){
 const a=cols[j][2],b=cols[j+1][2]
 if(pick(1)<.29)continue
 for(let i=0;i<10;i++){
 const [x,y]=mix(a,b,pick(1)),w=2+pick(4),h=6+pick(33),u=x+pick(5)-2
 P(tint(hue,'131c29',.48),[x-w,y],[x+w,y+1],[u+w*.6,y+h*.78],[u,y+h])
 P(hue,[x-w,y],[x+1,y],[u,y+h],[u-w*.8,y+h*.62])
 L(tint(hue,'fff3c9',.7),.9,[x-w,y],[u-w*.8,y+h*.6])
 }
 }flush()
 }
