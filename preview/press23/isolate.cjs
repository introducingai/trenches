const fs=require('fs'),m=require('./lab.cjs')
for(let layout=0;layout<8;layout++){
 const t={layout,light:0,weather:0,architecture:0,geology:0,vegetation:0,fixture:0}
 for(const k of ['base',...Object.keys(t).slice(1)]){
 const s={...t}
 if(k!=='base')s[k]=1
 fs.writeFileSync('out/check-'+layout+'-'+k+'.svg',m.plate(m.encode(s)))
 }
}
