const {createHash}=require('crypto')
module.exports=function history(n,{state,style}){
 const seed=createHash('sha256').update('trench-history/1/'+n).digest().readUInt32BE()
 const trace=state===0?(seed%5<2?'Ruins':'Uninhabited'):style===0?'Rockfall':['Overgrowth','Hoist','Minerals','Laundry','Quiet'][seed%5]
 return {trace,seed}
}
