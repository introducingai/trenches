const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const read=f=>fs.readFileSync(f,'utf8')
let src=read('press30/lab.cjs')
function patch(a,b){assert.equal(src.split(a).length,2,a);src=src.replace(a,()=>b)}
patch(' function P(color,...pts){',' let project=null;function P(color,...pts){if(project)pts=pts.map(project);')
patch(' const lampX=X+',` const angle=(F===2?-.31:.27)*(1+cut*.14)
 const plane=([a,b])=>[X+(a-X)*.91,b+(a-X)*angle]
 project=plane
 const lampX=X+`)
patch(' light[0]=lampX;light[1]=Y-51',' ;[light[0],light[1]]=plane([lampX,Y-51])')
patch(' if(style===3){\n for(let j=0;j<12',read('press31/alcove.js')+' if(style===3){\n for(let j=0;j<12')
patch(' const door=X+', ' project=null;flush()\n'+read('press31/tide.js')+' const door=X+')
patch('const entry=[[door-21,Y+22],[door+21,Y+22]]','const entry=[[door-21,Y+22],[door+21,Y+22]].map(plane)')
fs.writeFileSync('press31/lab.cjs',src)
src=read('press30/empty.cjs')
patch(' // Empty cuts',read('press31/remains.js')+' // Empty cuts')
fs.writeFileSync('press31/empty.cjs',src)
const full=require('./lab.cjs'),empty=require('./empty.cjs')
for(const row of read('proof30/pairs.csv').trim().split('\n').slice(1)){
 const [i,,,,,,code,,rh,th]=row.trim().split(',')
 if(process.argv.length>2&&!process.argv.slice(2).includes(i))continue
 const n=+code,v=full.variation(n),m=v.state===0?empty:full
 const svg=m.plate(n)
 assert(!/NaN|undefined|Infinity/.test(svg));assert.equal(hash(svg),hash(m.plate(n)))
 if(!v.state&&!v.bank)assert.equal(hash(svg),th)
 else assert.notEqual(hash(svg),th)
 fs.writeFileSync('proof31/'+i+'.svg',svg)
 assert.equal(hash(read('proof30/r'+i+'.svg')),rh)
 for(const ext of ['svg','webp'])fs.copyFileSync('proof30/r'+i+'.'+ext,'proof31/r'+i+'.'+ext)
 console.log(i,!v.state?v.bank?'Remnants':'Uninhabited':v.state===1?'Flooded':!v.style?'Sealed':'Side-chamber')
}
