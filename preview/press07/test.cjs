const fs=require('fs'),assert=require('assert')
const [d,u]=fs.readFileSync('Press-07.html','utf8').split('<script>').slice(1).map(s=>s.split('</script>')[0])
Function(u)
assert(u.includes("let id=3132,mode='compare'"))
assert(u.includes("+'")||u.includes('previousBust(id)'))
const {people,previousBust}=Function(d+';return {people,previousBust}')()
for(let i=1;i<=4000;i++){
 const p=people.render(i)
 assert((p!==previousBust(i))===[43,3132].includes(i))
 if([43,3132].includes(i)){
 assert(p===people.render(i)&&Buffer.byteLength(p)<24576)
 assert.equal(p.match(/#F24723/g).length,1)
 console.log(i,Buffer.byteLength(p))
 }
}
