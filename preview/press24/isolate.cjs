const m=require('./lab.cjs'),fs=require('fs')
for(let i=0;i<8;i++){
 const {t,s}=m.read24(m.examples[i*2])
 for(const k of Object.keys(s)){
 const n=m.code24(t,{...s,[k]:1})
 fs.writeFileSync('plates/i'+i+k+'.svg',m.plate(n))
 }
}
