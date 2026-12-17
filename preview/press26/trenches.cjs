const m=require('./lab.cjs'),fs=require('fs'),assert=require('assert/strict'),crypto=require('crypto')
const rows=JSON.parse(fs.readFileSync('proof25/rows.json'))
for(const row of rows){
 const v=m.variation(row.code)
 Object.assign(row,{profile:v.cut,access:['Straight','Offset','Switchback + ladder'][v.access],condition:['Abandoned','Flooded','Occupied','Fresh dig'][v.state],roof:v.state===0?'Ruins':['Gable','Chimney','Antenna'][v.roof],view:['Wide','Mid','Close'][v.crop]+(v.bank?' reverse':'')})
}
fs.writeFileSync('proof26/rows.json',JSON.stringify(rows))
for(const row of rows){
 if(process.argv.length>2&&!process.argv.slice(2).includes(String(row.study)))continue
 const svg=m.plate(row.code)
 assert(!/NaN|undefined|Infinity/.test(svg))
 const p='proof26/'+row.study+'.svg'
 if(process.env.CHECK)assert(fs.readFileSync(p,'utf8')===svg)
 else fs.writeFileSync(p,svg)
}
