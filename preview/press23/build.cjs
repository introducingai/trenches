const fs=require('fs'),path=require('path')
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
let src=read('../press22/press.cjs').split('module.exports')[0]
function change(from,to){
 if(src.split(from).length!==2)throw Error('Baseline mismatch '+from)
 src=src.replace(from,()=>to)
}
change(' let state=o.seed',` const t=o.traits
 let seed=o.seed^89137
 const paint=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0,seed/4294967296*n)
 let state=o.seed`)
change('  const v=n=>Math.max',` if(t){
 const mist=t.weather===1?.53*clamp(1-y/238):t.weather===2?.18*clamp(1-y/357):0
 const [a,b,c]=[[1.04,.99,.94],[1,1.03,1.02],[1.02,.89,.92],[.57,.62,.83]][t.light]
 const hot=R>166&&H>82&&B<H*.67&&R>H*1.15
 const retain=hot?.63:0
 const m=t.light===3?84:211
 R=R*(a+(1-a)*retain)+(m-R)*mist
 H=H*(b+(1-b)*retain)+(m-H)*mist
 B=B*c+(m+7-B)*mist+(t.weather===2?9:0)
 }
  const v=n=>Math.max`)
change('if(night){for(let j=24','if(!t&&night){for(let j=24')
change(' function hill(',read('horizon.js')+' function hill(')
change(' let grain=',read('surface.js')+' let grain=')
for(const [ink,slot] of [['df7542',5],['af492e',4],['d96438',5],['ffdda5',6]]){
 change("P('"+ink+"',","P(t?c["+slot+"]:'"+ink+"',")
}
change("const hue=vein&&j===2?", "const hue=t?(vein&&j===2?o.vein:tint(c[0],c[5],f)):vein&&j===2?")
change("tint('914534','ffb476',r(.85))","tint(t?c[4]:'914534',t?c[7]:'ffb476',r(.85))")
change("hook?'b78967':c[6]", "hook&&!t?'b78967':c[6]")
change("const dark=night||hook","const dark=t?t.light>=2:night||hook")
change('for(let j=0;j<670;j++)','if(!t)for(let j=0;j<670;j++)')
fs.writeFileSync(path.join(__dirname,'lab.cjs'),src+read('traits.cjs')+'\nmodule.exports={recipes,render,plate,balanced,axes,encode,decode,draw,catalogue,examples,limit}\n')
