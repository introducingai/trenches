const fs=require('fs'),assert=require('assert/strict')
let src=fs.readFileSync('press28/lab.cjs','utf8')
function replace(a,b,s){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i);src=src.slice(0,i)+s+src.slice(j)}
replace(' B(\'36222a\',x-28',' for(let X of [x-48','')
replace(' for(let i=1;i<route.length;i++){',' if(F!==2){',fs.readFileSync('press29/walls.js','utf8'))
src=src.replace(/^ *(if\(h\))?bridge\(.*$/gm,'').replace(/^ *if\(style!==0\)vault.*$/gm,'')
fs.writeFileSync('press29/lab.cjs',src)
const fresh=require('./lab.cjs'),old=require('../press28/lab.cjs')
for(const row of fs.readFileSync('proof28/pairs.csv','utf8').trim().split('\n').slice(1)){
 const fields=row.trim().split(','),i=fields[0],n=+fields[6]
 if(process.argv.length>2&&!process.argv.slice(2).includes(i))continue
 const m=[938000, 503054, 768238, 630629, 826954, 134876, 458947, 380898, 505321, 898625, 55710, 338324, 414833, 770485, 180910, 178551, 60431, 926539, 711805, 720352, 759710, 715436, 669094, 76902, 416991, 34827, 854259, 392502, 158176, 947424].includes(n)?old:fresh
 const s=m.plate(n)
 assert(!/NaN|undefined|Infinity/.test(s))
 assert.equal(s,m.plate(n))
 fs.writeFileSync('proof29/'+i+'.svg',s)
 const r=fs.readFileSync('proof28/r'+i+'.svg')
 assert.equal(require('crypto').createHash('sha256').update(r).digest('hex'),fields[8])
 for(const ext of ['svg','webp'])fs.copyFileSync('proof28/r'+i+'.'+ext,'proof29/r'+i+'.'+ext)
 console.log(i,m===old?4:m.variation(n).style)
}
