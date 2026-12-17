const fs=require('fs'),read=p=>fs.readFileSync(__dirname+'/'+p,'utf8')
const base=read('../press23/lab.cjs')
function part(a,b){
 const i=base.indexOf(a),j=base.indexOf(b,i+1)
 if(i<0||j<=i)throw Error(a)
 return base.slice(i,j)
}
const art=part('const recipes=',' if(study){\n const dim=')+read('lighting.js')+
part(' if(t){\n const mist=', ' if(!study){\n if(!rain){')+
part(' // Rock strata',' // Hand-built review')+
part(' function oval(',' function path(')+read('scene.js')+
part(' // One anchor','// Preview codes').replace(/const \[x,y\]=\[\[62.*?layout\]/,'const [x,y]=[67,174]')
const data=part('// Preview codes','function plate(code)')+read('structure.js')
fs.writeFileSync(__dirname+'/lab.cjs',art.replace('a[1]-b[1])/11','a[1]-b[1])/(o.model.fracture?8:17)').replace('const x=rain?445:54,y=rain?73:83','const x=54,y=80')+data+'\nmodule.exports={axes,plate,encode,decode,valid,examples,struct,plan,code24,read24,draw24}\n')
