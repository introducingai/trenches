const {createHash}=require('crypto')
module.exports=function history(n,v){
 const {state,style}=v
 const {trace:old,seed}=require('../press32/history.cjs')(n,v)
 const entrance=!state?'abandoned':!style?'closed':'open'
 const blocked=!!state&&createHash('sha256').update('debris/test/'+n).digest()[0]<48
 const trace=blocked?'Rockfall':old==='Rockfall'?['Quiet','Overgrowth','Minerals'][seed%3]:old
 return {entrance,blocked,trace,seed}
}
