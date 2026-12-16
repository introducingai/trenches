const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),path=require('node:path')
const [tide,run,out,...ids]=process.argv.slice(2)
const hash=x=>crypto.createHash('sha256').update(x).digest('hex')
function read(name,sha){
 const s=fs.readFileSync(path.join(tide,name),'utf8')
 assert.equal(hash(s),sha)
 return s
}
const raw=read('render.cjs','1fda7dc90ad79c723bcb606e9385b4014a034987232e96b7a96e01abac4e8ba9').split('\n')
const lines=(a,b)=>raw.slice(a-1,b).join('\n')
// Reuse only the pinned surface brush. No section drawing code.
const brush=[lines(229,261),"let reveal=''",lines(372,463)].join('\n')
 .replace('const [x,y]=xy[i]','if(!xy[i])continue;const [x,y]=xy[i]')
 .replace("m.rooms.map", "m.slots.map(([a,b,radius])=>'<path fill=\"none\" stroke-width=\"'+(radius*2+w-2*r)+'\" d=\"M'+a+'L'+b+'\"/>').join('')+m.rooms.map")
const model=require('./model.cjs')
const excavate=Function('model',brush+'\nreturn excavate')(model)
const scenes=[read('6s.svg','6761f2632f619cd1e726c76fc0d9dc8f8b28dc6bac66a2052a7d510a4833c175'),read('9s.svg','58e0a433ad00ed3ac042e912e2f7e6c76ea85d1f153de8e083c24ab2dfbfad9b')]
function draw(b){const m=model(b),id=m.id
 const base=scenes[+m.g]
 let svg=base.slice(0,base.indexOf('<clipPath id="paving"'))+excavate(b,false,false)+base.slice(base.lastIndexOf('<defs>'))
 if(m.family<2)svg=svg.replace('<clipPath id="paving">','<path fill="#'+(m.g?'573044':'e2bf91')+'" d="M0 268H627V627H0Z"/><clipPath id="paving">')
 if(m.family>=2)svg=base.slice(0,base.indexOf('>')+1)+require('./shore.cjs')(m)+svg.slice(svg.indexOf('<clipPath id="paving"'))
 if(id===6||id===9)svg=base
 assert(!/undefined|NaN|Infinity|id="section"/.test(svg))
 return svg
}
if(require.main!==module)module.exports={draw,scenes,brush}
else {
fs.mkdirSync(out,{recursive:true})
for(const id of ids.map(Number)){
 const b=fs.readFileSync(path.join(run,'trenches',id+'.bin')),m=model(b)
 assert.equal(m.id,id)
 fs.writeFileSync(path.join(out,id+'.svg'),draw(b))
}
}
