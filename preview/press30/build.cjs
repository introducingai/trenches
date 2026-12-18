const fs=require('fs'),assert=require('assert/strict')
let src=fs.readFileSync('press28/lab.cjs','utf8')
function replace(a,b,s){const i=src.indexOf(a),j=src.indexOf(b,i);assert(i>0&&j>i);src=src.slice(0,i)+s+src.slice(j)}
replace(' B(\'36222a\',x-28',' for(let X of [x-48','')
replace(' for(let i=1;i<route.length;i++){',' if(F!==2){',fs.readFileSync('press30/walls.js','utf8'))
src=src.replace(/^ *(if\(h\))?bridge\(.*$/gm,'').replace(/^ *if\(style!==0\)vault.*$/gm,'')
src=src.replace('const light=(model.state===0||model.state===3?0:1)*bell(x,y,model.light[0],model.light[1]+13,47,58)',`const lx=model.light[0],ly=model.light[1]
 const light=model.state===0||model.style===0?0:1.52*bell(x,y,lx,ly+4,22,19)+.58*bell(x,y,lx,ly+27,51,52)+.85*bell(x,y,lx,ly+59,29,11)`)
 .replace('B=B*gain+light*18','B=B*gain+light*14+shade*7')
fs.writeFileSync('press30/lab.cjs',src)
replace(' for(let X of [x-48',' }else if(F===2){','')
replace(' // Landing and first flight',' if(F!==2){',` for(let j=0;j<45;j++)stone(60+r(300),305+r(191),2+r(12),2+Math.floor(r(3)))
 flush()
 }
 // Empty cuts keep only the rock, water and vegetation.
`)
replace(' L(pole,4,[x,y]', ' if(t.weather===2)for','')
src=src.replace('if(coast)for','if(false)for').replace('if(condition!==0)cabin','if(false)cabin').replace(/ else for\(let k=0;k<8;k\+\+\)\{const X=243.*$/m,'').replace(/rope\(\[.*$/gm,'')
fs.writeFileSync('press30/empty.cjs',src)
const fresh=require('./lab.cjs'),empty=require('./empty.cjs')
for(const row of fs.readFileSync('proof28/pairs.csv','utf8').trim().split('\n').slice(1)){
 const fields=row.trim().split(','),i=fields[0],n=+fields[6]
 if(process.argv.length>2&&!process.argv.slice(2).includes(i))continue
 const m=fresh.variation(n).state===0?empty:fresh
 const s=m.plate(n)
 assert(!/NaN|undefined|Infinity/.test(s))
 assert.equal(s,m.plate(n))
 fs.writeFileSync('proof30/'+i+'.svg',s)
 const r=fs.readFileSync('proof28/r'+i+'.svg')
 assert.equal(require('crypto').createHash('sha256').update(r).digest('hex'),fields[8])
 for(const ext of ['svg','webp'])fs.copyFileSync('proof28/r'+i+'.'+ext,'proof30/r'+i+'.'+ext)
 console.log(i,m===empty?4:m.variation(n).style)
}
