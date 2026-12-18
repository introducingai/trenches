const fs=require('fs'),assert=require('assert/strict')
let src=fs.readFileSync('press26/lab.cjs','utf8')
function patch(a,b){assert.equal(src.split(a).length,2);src=src.replace(a,()=>b)}
patch('return {cut:pick','return {style:((Math.imul(n,2654435761)>>>16)%4),cut:pick')
patch(' function flight(',fs.readFileSync('press28/structure.js','utf8')+' function flight(')
patch(' const n=Math.ceil(Math.hypot(a[0]-u[0]',` if((style===1||style===3)&&!span){stoneFlight(a,b,u,v);return}
 const n=Math.ceil(Math.hypot(a[0]-u[0]`)
patch(' if(access===1)', ' if(style===1&&F===1){route.splice(1,route.length-2)}else if(access===1)')
patch(' if(h)bridge([X-91',' if(style!==0)vault(335,194,32,43)\n if(h)bridge([X-91')
patch(' if(h)bridge([34',' if(style!==0)vault(x+3,y-49,33,48)\n if(h)bridge([34')
patch(' const Y=211+h*89',' if(style!==0)vault(195,201,27,39)\n const Y=211+h*89')
patch(' if(h)bridge([X-64',' if(style!==0)vault(391,160,29,42)\n if(h)bridge([X-64')
patch(' flight(a,b,p,q,p[1]-a[1]>50,i%2?1:2)',' flight(a,b,p,q,p[1]-a[1]>50,i%2?1:2)\n if(style===2&&i===route.length-2)shelter(a,b,p,q)')
fs.writeFileSync('press28/lab.cjs',src)
const m=require('./lab.cjs')
for(const row of fs.readFileSync('proof26/studies.csv','utf8').trim().split('\n').slice(1)){
 const [i,n]=row.split(',').map(Number)
 if(process.argv.length>2&&!process.argv.slice(2).includes(String(i)))continue
 const s=m.plate(n)
 assert(!/NaN|undefined|Infinity/.test(s))
 assert.equal(s,m.plate(n))
 fs.writeFileSync('proof28/'+i+'.svg',s)
 console.log(i,m.variation(n).style)
}
