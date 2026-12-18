process.chdir(__dirname)
const fs=require('fs'),assert=require('assert/strict'),hash=s=>require('crypto').createHash('sha256').update(s).digest('hex')
const people=require("./people.cjs")
fs.mkdirSync('proof34',{recursive:true})
const write=(f,s)=>fs.writeFileSync('proof34/'+f,s)
const fit=require('./press28/fit.cjs'),rows=people.rows
const src=fs.readFileSync('press32/empty.cjs','utf8')
const revised=src.replace('const X=turn+10+w*29+cut*21','const X=turn+10+w*29+cut*21+(!o.model.state&&!cut?51:0)')
.replace('rock([-9,230]',`if(!o.model.state&&cut===1){
 rock([-4,348],[X+29,293],[-6,508],[X+9,485],4)
 slope([-4,348],[X+29,293],[-6,379],[X+25,323])
 }
 rock([-9,230]`)
.replace('252+37*w','252+37*w+(!o.model.state?(cut===0?-47:cut===1?41:0):0)')
fs.writeFileSync('proof34/lab.cjs',revised)
fs.copyFileSync('press32/lab.cjs','proof34/full.cjs');fs.copyFileSync('history.cjs','proof34/history.cjs');const empty=require('./proof34/lab.cjs'),lab=require('./proof34/full.cjs'),table={}
for(const n of lab.draw24(2401)){
 const v=lab.variation(n),k=v.entrance+(v.blocked?' + blocked':' + clear')
 table[k]=(table[k]||0)+1
}
const draw=id=>fit(people.render(id),rows[id-1])
function fg(s){
 const t=s.split('<g id="neck">')[1]
 assert(t&&t.slice(t.lastIndexOf('<path')).includes('#bc8965'))
 return hash(t.slice(0,t.lastIndexOf('<path')))
}
const key=({trench,...r})=>JSON.stringify(r)
const visible=({family,trench,...r})=>JSON.stringify(r),seen=new Map()
const keys=new Map(),figs=new Map(),todo=[],log=[]
for(let id=1;id<=4000;id++){
 if([6,9,43,3132].includes(id))continue
 const r=rows[id-1],s=draw(id),k=key(r),f=fg(s)
 if(keys.has(k)||figs.has(f)||seen.has(visible(r)))todo.push([id,keys.get(k)||figs.get(f)||seen.get(visible(r)),keys.has(k)?'traits':figs.has(f)?'figure':'visible traits'])
 if(!seen.has(visible(r)))seen.set(visible(r),id)
 if(!keys.has(k))keys.set(k,id)
 if(!figs.has(f))figs.set(f,id)
}
const before=[keys.size,figs.size,seen.size]
for(const [id,first,why] of todo){
 const r=rows[id-1],original={...r},old=draw(id)
 const diff=Object.keys(r).filter(k=>r[k]!==rows[first-1][k])
 const choices=[...new Set(rows.filter(x=>x.craft===r.craft&&x.kin===r.kin).map(x=>x.collar))].sort()
 for(let i=0;i<100;i++){
 r.collar=choices[parseInt(hash('retry/'+id+'/'+i).slice(0,8),16)%choices.length]
 const s=draw(id),f=fg(s)
 if(keys.has(key(r))||figs.has(f)||seen.has(visible(r)))continue
 seen.set(visible(r),id)
 keys.set(key(r),id);figs.set(f,id)
 log.push({id,first,why,diff,from:original.collar,to:r.collar,counter:i})
 write('a'+id+'.svg',old);write('b'+id+'.svg',s);break
 }
}
assert.equal(log.length,todo.length)
const result={crafts:rows.reduce((a,r)=>(a[r.craft]=(a[r.craft]||0)+1,a),{}),table,before,after:[new Set(rows.filter((_,i)=>![6,9,43,3132].includes(i+1)).map(key)).size,new Set(rows.map((_,i)=>i+1).filter(i=>![6,9,43,3132].includes(i)).map(i=>fg(draw(i)))).size,new Set(rows.filter((_,i)=>![6,9,43,3132].includes(i+1)).map(visible)).size],log}
console.log(result);write('audit.json',JSON.stringify(result,null,2))
assert.deepEqual(result.after,[3996,3996,3996])
for(const line of fs.readFileSync('proof32/pairs.csv','utf8').trim().split('\n').slice(1)){
 const [i,id,kin,craft,coat,,n]=line.split(',')
 if(![1,2,5,7,11,13,41,91,16,36,44,72,89,3,43].includes(+i))continue
 const m=lab.variation(+n).state?lab:empty,t=m.plate(+n);assert.equal(hash(t),hash(m.plate(+n)));write(i+'.svg',t)
 let s=draw(+id)
 if(coat==='strapcoat'||coat==='patchwork'){
 const patch=coat==='strapcoat'?'#be7042':'#538b86'
 s=s.replace('<g id="trade">',`<path fill="${patch}" stroke="#19182a" stroke-width="3" d="M30 520Q60 486 132 471L154 492Q73 511 43 548Z"/><path stroke="#ffe6bb" stroke-width="2" stroke-dasharray="5 4" fill="none" d="M39 520Q67 492 129 478L141 488Q73 506 46 537Z"/><circle cx="125" cy="486" r="6" fill="#edbe77" stroke="#201923" stroke-width="2"/><g id="trade">`)
 }
 write('r'+i+'.svg',s)
 if(![1,2,5,7,11,13,41,91].includes(+i))continue
 const dark=['crest','cowl'].includes(kin)
 const bare=s.replace(/<g id="mask">.*?<\/g><g id="costume">/s,`<path fill="${dark?'#d39c85':'#a36146'}" d="M399 311q8 1 9 6l-7 -3ZM416 317q1 -6 6 -6l-3 4ZM380 349q11 2 21 -3l6 2 6 -2 10 4 -15 4Z"/><path fill="#291d2c" d="M378 349Q396 347 406 349L422 349Q416 352 403 351Z"/><g id="costume">`).replace('</svg>',(craft==='vandal'?'<path fill="#F24723" d="M38 566L147 489L133 512L49 564L67 546Z"/>':'')+'</svg>')
 assert(!bare.includes('id="mask"'));write('f'+i+'.svg',bare)
}
const ids=rows.map((r,i)=>i+1).filter(i=>![6,9,43,3132].includes(i))
let max=0
for(const id of ids){
 const s=draw(id)
 max=Math.max(max,Buffer.byteLength(s))
 write('figure'+id+'.svg',s.split('<g id="paper">')[0]+'<g id="neck">'+s.split('<g id="neck">')[1].slice(0,s.split('<g id="neck">')[1].lastIndexOf('<path'))+'</svg>')
}
console.log('max assembled bytes',max)
