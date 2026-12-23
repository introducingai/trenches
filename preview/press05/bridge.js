function record(id){
 const {g,t}=pair(id),market=Market.getEdition(id),e=Field.edition(id,3)
 if(e.form!==market.family||market.family!==t.form||market.stone!==t.stone||e.pigment.name!==t.pigment||g.trench!==id)throw Error('Catalogue mismatch '+id)
 return {g,t,e,market}
}
function scene(id,caption,level){
 const asset=(type,x,y,w,svg)=>({id:type,type:'asset',name:type,assetUrl:'data:image/svg+xml;base64,'+btoa(svg),category:type==='Trench'?'backgrounds':'memes',x:x+w/2,y:y+w/2,width:w,height:w,rotation:0})
 return {version:1,width:1080,height:1080,background:'#161727',deepFryLevel:level,nodes:[asset('Trench',0,0,1080,land.render(id)),asset('Resident',32,630,415,people.render(id)),{id:'Caption',type:'text',text:caption,x:540,y:68,fontFamily:'Impact',fontSize:60,fill:'#fff2d4',strokeEnabled:true,rotation:0}]}
}
