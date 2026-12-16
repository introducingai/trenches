const fs=require('fs'),path=require('path')
const {draw,scenes,brush}=require('./build.cjs')
const [, ,tide,run,out]=process.argv
const text=f=>fs.readFileSync(path.join(__dirname,f),'utf8')
const rows=JSON.parse(fs.readFileSync(path.join(run,'catalogue.json')))
const recipes=rows.map(x=>fs.readFileSync(path.join(run,'trenches',x.id+'.bin')).toString('base64'))
const code=[
 "function assert(v){if(!v)throw Error('Invalid recipe')};assert.equal=(a,b)=>assert(a===b)",
 text('model.cjs').split('module.exports=')[1],
 text('shore.cjs').split('module.exports=')[1],
 brush,
 'const scenes='+JSON.stringify(scenes)+',rows='+JSON.stringify(rows)+',recipes='+JSON.stringify(recipes),
 draw.toString().replace("require('./shore.cjs')",'shore'),
 `function render(id){
 const raw=atob(recipes[id-1]),b=Uint8Array.from(raw,c=>c.charCodeAt(0)),v=new DataView(b.buffer)
 b.readUInt16LE=i=>v.getUint16(i,true)
 b.readUInt32LE=i=>v.getUint32(i,true)
 b.readInt16LE=i=>v.getInt16(i,true)
 b.toString=()=>raw.slice(0,4)
 return draw(b)
 }`
].join(';\n')
fs.writeFileSync(out,text('viewer.html').replace('/*BUNDLE*/',()=>code))
