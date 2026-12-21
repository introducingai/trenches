'use strict'
const make=require('./General.js')
const general=Object.fromEntries(require('./events.json').map(({id})=>[
  id, {pt:make(id,'pt'), en:make(id,'en')}
]))
if(require.main===module)process.stdout.write(JSON.stringify(general)+'\n')
module.exports=general
