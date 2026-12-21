const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto')
const events=require('./events.json')
const roles=['Trickster','Archivist','Fryer']
const works=Object.fromEntries(events.map(c=>[c.id,roles.map(role=>Object.fromEntries(
  ['pt','en'].map(l=>[l,require('./'+role+'.js')(c.id,l)])))]))
const digest=crypto.createHash('sha256').update(JSON.stringify(works)+'\n').digest('hex')
if(require.main===module)process.stdout.write(JSON.stringify(works)+'\n')
module.exports={events,works,digest,roles}

