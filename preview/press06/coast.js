function finishCoast(id){
 const svg=oldCoast(id)
 if(founders.has(id))return svg
 const r=rng(id,5667),{sky,place}=setting(id),rain=sky==='rain',sun=sky==='first light'
 const [top,mid,haze,sea,rock,shine,base]=sun?['733749','bd6057','ffb576','83455a','301f34','ffd89a','bd7961']:rain?['151c36','31405d','8e93a5','24314b','11172c','c9d2d2','554a56']:['07182d','133952','4a7a84','0a3644','091926','a5cfbe','3c5658']
 const f=(c,d)=>'<path fill="#'+c+'" d="'+d+'"/>'
 const l=(c,w,d)=>'<path stroke="#'+c+'" stroke-width="'+w+'" fill="none" d="'+d+'"/>'
 const box=(c,x,y,w,h)=>f(c,'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z')
 const lamp=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="#'+c+'"/>'
 const x0=195+r(300),horizon=155+r(27)
 let a=box(base,0,0,627,627)+box(top,0,0,627,horizon)
 for(let j=0;j<12;j++){
  const y=39+j*10
  a+=f(j<7?mid:haze,'M0 '+(y+r(13))+'l186 -8 82 5 162 -10 200 9V193H0Z')
 }
 if(!rain)a+=lamp(x0,80,21+r(25),'ffe5b5')
 for(let j=0;j<99;j++){
  let x=r(700)-72,y=r(129)
  a+=f(y<57?top:y<114?mid:haze,'M'+x+' '+y+'l17 -3 4 -4 23 1 7 -2 45 5 -42 2Z')
 }
 for(let j=0;j<3;j++){
  let d='M0 190',y=116+j*13
  for(let x=0;x<650;x+=15){y=Math.max(89+j*15,Math.min(horizon-2,y+r(23)-11));d+='L'+x+' '+y}
  a+=f([mid,sea,rock][j],d+'V200H0Z')
 }
 a+=box(sea,0,horizon,627,276-horizon)
 for(let j=0;j<420;j++){
  const x=r(627),y=horizon+r(268-horizon)
  a+=l(Math.abs(x-x0)<(y-horizon)*.58+9?shine:j%2?mid:rock,j%3?1:2,'M'+x+' '+y+'l'+(3+r(29))+' -1')
 }
 const lights=(x,y)=>'<use xlink:href="#ember" transform="translate('+x+' '+y+') scale(.77)"/>'+lamp(x,y,3,'ffdc92')
 if(place==='harbour'){
  for(let x=-6;x<645;x+=36){
   const y=95+r(72)
   a+=box(r(2)?rock:mid,x,y,36,190-y)+box(rock,x+24,y,12,190-y)+f(rock,'M'+x+' '+y+'l14 -10 23 10Z')
   for(let j=y+6;j<180;j+=14)for(let k=4;k<23;k+=10)a+=box(r(4)?haze:'ffda86',x+k,j,5,8)
   if(x%5===0)a+=lights(x,186)
  }
  a+=box(rock,0,186,627,7)
 }else if(place==='headland'){
  const x=r(2)?98:500
  a+=f(rock,'M'+(x-175)+' 228l35 -13 61 -58 105 -15 21 38 98 48Z')
  a+=f(shine,'M'+x+' 162l7 -97h24l8 97Z')+f(mid,'M'+(x+19)+' 65h12l8 97h-20Z')
  for(const y of [91,119])a+=box(rock,x+3,y,32,9)
  a+=box(rock,x,56,39,10)+box(rock,x+7,34,24,24)+f(rock,'M'+x+' 35l19 -15 19 15Z')+lights(x+19,46)
 }else{
  for(let j=0;j<15;j++){
   const x=r(620),y=197+r(58)
   a+=f(rock,'M'+x+' '+y+'l19 -12 9 3 14 -1 21 10Z')+l(shine,1,'M'+(x-12)+' '+(y+1)+'h72')
  }
  for(let j=0;j<3;j++){
   const x=30+r(520),y=173+r(37)
   a+=f(shine,'M'+x+' '+y+'l21 -37v36Z')+f(rock,'M'+(x-5)+' '+(y+1)+'h40l-7 6h-26Z')
  }
 }
 a+=box(base,0,257,627,370)
 for(let i=0;i<20;i++){
  let y=257+i*19
  a+=l(rock,.65,'M0 '+y+'H627')
  for(let x=i%2?0:-37;x<627;x+=74)a+=l(rock,.7,'M'+x+' '+y+'l24 19')
 }
 for(let x=0;x<646;x+=38){
  a+=l(rock,2,'M'+x+' 259v-20q19 15 38 0')+lamp(x,239,2,shine)
 }
 for(let x=26+r(44);x<628;x+=158+r(70)){
  a+=l(rock,4,'M'+x+' 257v-65q6 -19 23 -6')+f(rock,'M'+(x+10)+' 188l13 -8 12 8Z')+lights(x+23,190)
  a+='<use xlink:href="#gleam" transform="translate('+x+' 258) scale(.95 .47)"/>'
 }
 if(rain){
  let drops=''
  for(let i=0;i<440;i++)drops+='M'+r(640)+' '+r(248)+'l-4 12'
  a+=l(haze,.64,drops)
 }
 const start=svg.indexOf('<clipPath id="paving"')
 if(start<0)throw Error('Missing paving')
 return svg.slice(0,svg.indexOf('>')+1)+a+svg.slice(start)
}
people.render=finishFace
land.render=finishCoast
