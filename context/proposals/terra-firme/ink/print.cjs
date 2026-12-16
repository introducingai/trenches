const fs=require('fs'),sharp=require('sharp')
const [dir,out]=process.argv.slice(2)
;(async()=>{
let elements=[],names=['Lobo','Dr. Graft','Console','Vozinha'],places=['The Beacon','The Suture','The Gateway','The Printworks']
let label='<svg width="2632" height="1610" xmlns="http://www.w3.org/2000/svg"><g font-family="DejaVu Sans" fill="#f4e5ca"><text x="46" y="87" font-weight="bold" font-size="61">The four founders</text><text x="2583" y="82" text-anchor="end" font-size="26" fill="#edac71">THE TRENCHES   /   AFTER RAIN     +     STUDY 02</text>'
for(let [i,n] of [6,9,3132,43].entries()){
 let left=46+(i%2)*1286,top=125+Math.floor(i/2)*735
 for(let role of ['resident','trench']){
   let input=await sharp(dir+'/'+n+'-'+role+'.svg').resize(627).png().toBuffer()
   elements.push({input,left:left+(role==='trench'?627:0),top})
 }
 label+='<text x="'+left+'" y="'+(top+673)+'" font-size="33" font-weight="bold">'+names[i]+'    #'+String(n).padStart(4,0)+'</text><text x="'+(left+627)+'" y="'+(top+673)+'" font-size="30">'+places[i]+'</text>'
}
elements.push({input:Buffer.from(label+'</g></svg>'),left:0,top:0})
await sharp({create:{width:2632,height:1610,channels:3,background:'#101820'}}).composite(elements).png().toFile(out)
})()
